import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { chromium } from '@playwright/test';
import type { Block, Run, Section } from './blocks.ts';
import { arabic, english } from './content.ts';
import { spikeFiles } from './files.ts';

/**
 * Makes the two files with known text by printing a page from Chromium, each with and without tags.
 * The font is one that the repository has, so that the files are alike on every computer.
 * Usage: node scripts/spikes/word/made.ts
 */
const fonts = createRequire(new URL('../../../packages/pdf-core/package.json', import.meta.url));
const fontFace = async (weight: 400 | 700) => {
  const name = weight === 400 ? '400Regular/Vazirmatn_400Regular' : '700Bold/Vazirmatn_700Bold';
  const file = await readFile(fonts.resolve(`@expo-google-fonts/vazirmatn/${name}.ttf`));
  return `@font-face { font-family: V; font-weight: ${String(weight)}; src: url(data:font/ttf;base64,${file.toString('base64')}) }`;
};

const STYLE = `
  @page { size: A4; margin: 25mm }
  body { font: 11pt/1.7 V; margin: 0 }
  h1 { font-size: 20pt; margin: 0 0 10pt; color: #1f4e79 }
  h2 { font-size: 14pt; margin: 12pt 0 6pt }
  p { margin: 0 0 8pt }
  table { border-collapse: collapse; width: 100% }
  td { border: 1px solid #000; padding: 3pt 6pt }
  .two { columns: 2; column-gap: 12mm; break-before: page }`;

const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const runHtml = ({ text, isBold }: Run) => (isBold ? `<b>${escaped(text)}</b>` : escaped(text));

function blockHtml(block: Block): string {
  if (block.kind === 'table') {
    const row = (cells: readonly string[]) =>
      `<tr>${cells.map((cell) => `<td>${escaped(cell)}</td>`).join('')}</tr>`;
    return `<table>${block.rows.map(row).join('')}</table>`;
  }
  const text = block.runs.map(runHtml).join('');
  if (block.kind === 'heading') return `<h${String(block.level)}>${text}</h${String(block.level)}>`;
  if (block.kind === 'paragraph') return `<p>${text}</p>`;
  return `<${block.label === '•' ? 'ul' : 'ol'}><li>${text}</li>`;
}

/** Items of one list stand in one list element. */
const joinLists = (html: string) =>
  html.replace(
    /<(ul|ol)>(?:(?!<(?:p|h\d|table)>).)*/gs,
    (list, name: string) => `<${name}>${list.replaceAll(`<${name}>`, '')}</${name}>`,
  );

const sectionHtml = ({ columns, blocks }: Section) =>
  `<section class="${columns === 2 ? 'two' : ''}">${joinLists(blocks.map(blockHtml).join(''))}</section>`;

const faces = (await Promise.all([fontFace(400), fontFace(700)])).join('');
const folder = path.join(spikeFiles, 'made');
await mkdir(folder, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [name, dir, sections] of [
    ['ar', 'rtl', arabic],
    ['en', 'ltr', english],
  ] as const) {
    await page.setContent(
      `<!doctype html><html lang="${name}" dir="${dir}"><style>${faces}${STYLE}</style>${sections.map(sectionHtml).join('')}</html>`,
    );
    await page.evaluate('document.fonts.ready');
    for (const tagged of [true, false]) {
      const bytes = await page.pdf({ preferCSSPageSize: true, tagged });
      await writeFile(path.join(folder, `made-${name}${tagged ? '-tagged' : ''}.pdf`), bytes);
    }
  }
} finally {
  await browser.close();
}
