import { chromium, firefox } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { SANDBOXES, site } from './site.mjs';

/**
 * What comes out on paper? Each case really prints, into a PDF file in the folder given, and that file
 * is read again. Only "Save as PDF" is used, never a printer. A minute, and
 * Chrome shows a window beside the screen.
 * Usage: node scripts/spikes/printing/paper.mjs <folder> [chrome,firefox]
 */
const [folder, only] = process.argv.slice(2);
const sheet = `
  @page { margin: 0 }
  html, body { margin: 0 }
  section { font: 40px sans-serif }
  @media print { button { display: none } section { block-size: 100vh; break-after: page } }`;
// The page of the site, when it is printed, shows nothing but the frame, as large as "pages" sheets.
const shellOnly = (pages) => `
  @page { margin: 0 }
  @media print {
    html, body { margin: 0 }
    h1, p { display: none }
    iframe { display: block; border: 0; inline-size: 100vw; block-size: ${String(pages * 100)}vh }
  }`;
// In a frame "100vh" is the height of the frame, so its sheets share it.
const shared = (pages) => `
  html, body { margin: 0 }
  section { font: 40px sans-serif }
  @media print { button { display: none } section { block-size: calc(100vh / ${String(pages)}) } }`;

const CASES = {
  'the frame prints, allow-modals': { token: 'modals', who: 'frame', toolStyle: sheet },
  'the frame prints, as today': { token: 'ours', who: 'frame', toolStyle: sheet },
  'the page prints, as today': { token: 'ours', who: 'page', toolStyle: '' },
  'the page prints one sheet of the frame': {
    token: 'ours',
    who: 'page',
    toolStyle: `${shared(1)} @media print { section + section { display: none } }`,
    shellStyle: shellOnly(1),
  },
  'the page prints three sheets of the frame': {
    token: 'ours',
    who: 'page',
    toolStyle: shared(3),
    shellStyle: shellOnly(3),
  },
  'the page prints 300 sheets of the frame': {
    token: 'ours',
    who: 'page',
    count: 300,
    toolStyle: shared(300),
    shellStyle: shellOnly(300),
  },
};

const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));

/** The first PDF that appears in a folder, once it is written. */
async function printedIn(out) {
  for (let tries = 0; tries < 30; tries++) {
    await wait(250);
    const file = readdirSync(out).find((each) => each.endsWith('.pdf'));
    if (file === undefined) continue;
    await wait(700);
    return readFileSync(path.join(out, file));
  }
  return undefined;
}

/** Chrome with its own print window, which presses its button itself and saves into a folder. */
async function chromeFrame(address, out) {
  const profile = mkdtempSync(path.join(folder, 'chrome-'));
  mkdirSync(path.join(profile, 'Default'));
  const destination = { id: 'Save as PDF', origin: 'local', account: '' };
  const appState = JSON.stringify({
    version: 2,
    recentDestinations: [destination],
    selectedDestinationId: destination.id,
  });
  writeFileSync(
    path.join(profile, 'Default', 'Preferences'),
    JSON.stringify({
      printing: { print_preview_sticky_settings: { appState } },
      savefile: { default_directory: out },
    }),
  );
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome',
    headless: false,
    viewport: null,
    args: ['--kiosk-printing', '--window-position=-2400,0', '--window-size=1000,800'],
  });
  const page = await context.newPage();
  await page.goto(address);
  page
    .frames()[1]
    .evaluate(() => print())
    .catch(() => undefined);
  const printed = await printedIn(out);
  await Promise.race([context.close(), wait(5000)]);
  return printed;
}

/** What Ctrl+P on the page of the site gives. Its print window does not press its button itself. */
async function chromePage(address) {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  await page.goto(address);
  const printed = await page.pdf({ preferCSSPageSize: true });
  await browser.close();
  return printed;
}

/** Firefox by itself, spoken to in its own protocol: Playwright cannot print in it. */
async function firefoxAny(address, _out, who) {
  const profile = mkdtempSync(path.join(folder, 'firefox-'));
  writeFileSync(path.join(profile, 'user.js'), 'user_pref("print.always_print_silent", true);\n');
  const port = 9877;
  const program = spawn(
    firefox.executablePath(),
    ['-headless', '-no-remote', '-profile', profile, '--remote-debugging-port', String(port)],
    { stdio: 'ignore' },
  );
  let socket;
  for (let tries = 0; tries < 60 && socket === undefined; tries++) {
    await wait(250);
    const next = new WebSocket(`ws://127.0.0.1:${String(port)}/session`);
    socket = await new Promise((resolve) => {
      next.onopen = () => resolve(next);
      next.onerror = () => resolve(undefined);
    });
  }
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
  };
  const send = async (method, params) => {
    const id = waiting.size + 1;
    const answer = new Promise((resolve) => waiting.set(id, resolve));
    socket.send(JSON.stringify({ id, method, params }));
    const { error, message, result } = await answer;
    if (error !== undefined) throw new Error(`${error}: ${message}`);
    return result;
  };
  await send('session.new', { capabilities: {} });
  const context = (await send('browsingContext.getTree', {})).contexts[0].context;
  await send('browsingContext.navigate', { context, url: address, wait: 'complete' });
  let printed;
  if (who === 'page') {
    const { data } = await send('browsingContext.print', { context, margin: NO_MARGIN });
    printed = Buffer.from(data, 'base64');
  } else {
    const [frame] = (await send('browsingContext.getTree', { root: context })).contexts[0].children;
    // It writes no file without its window, so only the events tell that it printed.
    const { result } = await send('script.evaluate', {
      expression: `(() => {
        const seen = [];
        for (const name of ['beforeprint', 'afterprint']) addEventListener(name, () => seen.push(name));
        print();
        return seen.join(', ');
      })()`,
      target: { context: frame.context },
      awaitPromise: false,
      userActivation: true,
    });
    printed = result.value && `  no file, but the events ${result.value}`;
  }
  program.kill();
  await wait(1000);
  return printed;
}
const NO_MARGIN = { top: 0, bottom: 0, left: 0, right: 0 };

function read(bytes) {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  const pages = [];
  for (let at = 0; at < document.countPages(); at++) {
    const page = document.loadPage(at);
    const text = page.toStructuredText().asText().replace(/\s+/g, ' ').trim();
    const [, , wide, high] = page.getBounds();
    pages.push(`  ${text || '(empty)'} [${wide.toFixed(0)} x ${high.toFixed(0)}]`);
  }
  const wrong = pages.findIndex((line, at) => !line.includes(` FRAMESHEET${String(at + 1)} [`));
  const empty = pages.filter((line) => line.includes('(empty)')).length;
  const right = pages.filter((line, at) => line.includes(` FRAMESHEET${String(at + 1)} [`)).length;
  return pages.length > 5
    ? `  ${String(pages.length)} sheets, ${wrong < 0 ? 'each with its own word alone' : `wrong from sheet ${String(wrong + 1)}: ${pages[wrong] ?? ''}; right ${String(right)}, empty ${String(empty)}, the last one ${pages.at(-1) ?? ''}`}`
    : pages.join('\n');
}

const PRINT = {
  chrome: (address, out, who) =>
    who === 'frame' ? chromeFrame(address, out) : chromePage(address),
  firefox: firefoxAny,
};
for (const name of only?.split(',') ?? Object.keys(PRINT)) {
  for (const [title, { token, who, ...styles }] of Object.entries(CASES)) {
    const made = await site(SANDBOXES[token], styles);
    const printed = await PRINT[name](made.shell, mkdtempSync(path.join(folder, 'out-')), who);
    const shown = typeof printed === 'string' ? printed : printed && read(printed);
    console.log(`\n${name}: ${title}\n${shown || '  nothing printed'}`);
    made.close();
  }
}
process.exit(0);
