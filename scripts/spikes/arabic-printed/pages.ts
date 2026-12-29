import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, firefox } from '@playwright/test';
import { paragraphs } from './text.ts';

/**
 * Makes the files of docs/studies/arabic-printed.md: one page of Arabic in three fonts, printed by Chromium
 * and by Firefox, and exported from LibreOffice.
 *
 *   npm install --ignore-scripts --omit=optional        in this folder, for the fonts
 *   SOFFICE=<soffice.com> node scripts/spikes/arabic-printed/pages.ts <folder for the files>
 *
 * Without SOFFICE the files of LibreOffice are left out. Nothing is installed: the pages name the fonts
 * with "@font-face", and the documents of LibreOffice hold them.
 */
const packages = path.join(import.meta.dirname, 'node_modules');
/** A port for the remote control of Firefox. */
const PORT = 4580;

const fonts = [
  { id: 'amiri', family: 'Amiri', file: 'amiri/400Regular/Amiri_400Regular.ttf' },
  { id: 'cairo', family: 'Cairo', file: 'cairo/400Regular/Cairo_400Regular.ttf' },
  {
    id: 'noto-naskh-arabic',
    family: 'Noto Naskh Arabic',
    file: 'noto-naskh-arabic/400Regular/NotoNaskhArabic_400Regular.ttf',
  },
] as const;
type Font = (typeof fonts)[number];
const fileOf = (font: Font) => path.join(packages, '@expo-google-fonts', font.file);

/** "whole": the font as one file. "parts": as Google Fonts serves it, Arabic and Latin in files of their own. */
function pageOf(font: Font, kind: 'whole' | 'parts'): string {
  const parts = pathToFileURL(path.join(packages, '@fontsource', font.id, '400.css')).href;
  const face =
    kind === 'parts'
      ? `<link rel="stylesheet" href="${parts}">`
      : `<style>@font-face { font-family: '${font.family}'; src: url('${pathToFileURL(fileOf(font)).href}'); }</style>`;
  const text = paragraphs.map((one) => `<p>${one}</p>`).join('\n');
  return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>Arabic</title>${face}
<style>body { font: 16px/1.8 '${font.family}'; }</style>
${text}</html>`;
}

/** A document of LibreOffice that holds its font. */
function documentOf(font: Font): string {
  const own = readFileSync(fileOf(font)).toString('base64');
  const text = paragraphs.map((one) => `<text:p text:style-name="P">${one}</text:p>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.text">
<office:font-face-decls><style:font-face style:name="F" svg:font-family="'${font.family}'"><svg:font-face-src><svg:font-face-uri><svg:font-face-format svg:string="truetype"/><office:binary-data>${own}</office:binary-data></svg:font-face-uri></svg:font-face-src></style:font-face></office:font-face-decls>
<office:automatic-styles><style:style style:name="P" style:family="paragraph"><style:paragraph-properties fo:text-align="start" style:writing-mode="rl-tb" fo:margin-bottom="0.3cm"/><style:text-properties style:font-name="F" style:font-name-complex="F" fo:font-size="12pt" style:font-size-complex="12pt" style:language-complex="ar" style:country-complex="SA"/></style:style></office:automatic-styles>
<office:body><office:text>${text}</office:text></office:body></office:document>`;
}

/** Firefox has no command for this and Playwright prints with Chromium alone, so it is asked by WebDriver BiDi. */
async function inFirefox(
  pages: readonly { readonly from: string; readonly to: string }[],
  profile: string,
) {
  mkdirSync(profile, { recursive: true });
  const browser = spawn(
    firefox.executablePath(),
    ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', String(PORT)],
    { stdio: 'ignore' },
  );
  try {
    const socket = await connected(`ws://127.0.0.1:${String(PORT)}/session`);
    let last = 0;
    const ask = (method: string, params: object) =>
      new Promise<Record<string, unknown>>((resolve, reject) => {
        const id = ++last;
        const hear = ({ data }: MessageEvent) => {
          const answer = JSON.parse(String(data)) as {
            id?: number;
            result?: Record<string, unknown>;
            message?: string;
          };
          if (answer.id !== id) return;
          socket.removeEventListener('message', hear);
          if (answer.result === undefined) reject(new Error(answer.message));
          else resolve(answer.result);
        };
        socket.addEventListener('message', hear);
        socket.send(JSON.stringify({ id, method, params }));
      });
    await ask('session.new', { capabilities: {} });
    // The window that is there. Making another one takes this build of Firefox longer than anything else.
    const { contexts } = await ask('browsingContext.getTree', {});
    const context = (contexts as { readonly context: string }[])[0]?.context;
    for (const { from, to } of pages) {
      await ask('browsingContext.navigate', {
        context,
        url: pathToFileURL(from).href,
        wait: 'complete',
      });
      await ask('script.evaluate', {
        expression: 'document.fonts.ready.then(() => 1)',
        target: { context },
        awaitPromise: true,
      });
      const { data } = await ask('browsingContext.print', { context });
      writeFileSync(to, Buffer.from(String(data), 'base64'));
    }
    await ask('browser.close', {}).catch(() => undefined);
    socket.close();
  } finally {
    browser.kill();
  }
}

async function connected(address: string): Promise<WebSocket> {
  for (let left = 60; left > 0; left--) {
    const socket = new WebSocket(address);
    const isOpen = await new Promise<boolean>((resolve) => {
      socket.onopen = () => {
        resolve(true);
      };
      socket.onerror = () => {
        resolve(false);
      };
    });
    if (isOpen) return socket;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Firefox does not answer');
}

const [given = ''] = process.argv.slice(2);
if (given === '') throw new Error('Name a folder for the files');
const folder = path.resolve(given);
mkdirSync(folder, { recursive: true });

const pages: { readonly from: string; readonly name: string }[] = [];
for (const font of fonts)
  for (const kind of ['whole', 'parts'] as const) {
    const name = `${font.id}${kind === 'parts' ? '-parts' : ''}`;
    const from = path.join(folder, `${name}.html`);
    writeFileSync(from, pageOf(font, kind));
    pages.push({ from, name });
  }
for (const { from, name } of pages)
  execFileSync(
    chromium.executablePath(),
    [
      '--headless',
      '--no-pdf-header-footer',
      `--user-data-dir=${path.join(folder, 'chromium')}`,
      `--print-to-pdf=${path.join(folder, `chromium-${name}.pdf`)}`,
      pathToFileURL(from).href,
    ],
    { stdio: 'ignore' },
  );
await inFirefox(
  pages.map(({ from, name }) => ({ from, to: path.join(folder, `firefox-${name}.pdf`) })),
  path.join(folder, 'firefox'),
);

const { SOFFICE } = process.env;
if (SOFFICE !== undefined)
  for (const font of fonts) {
    const from = path.join(folder, `libreoffice-${font.id}.fodt`);
    writeFileSync(from, documentOf(font));
    execFileSync(
      SOFFICE,
      [
        `-env:UserInstallation=${pathToFileURL(path.join(folder, 'libreoffice')).href}`,
        ...['--headless', '--convert-to', 'pdf', '--outdir', folder, from],
      ],
      { stdio: 'ignore' },
    );
  }
