import { chromium, firefox, webkit } from '@playwright/test';
import { OURS, SANDBOXES, site } from './site.mjs';

/**
 * What does each sandbox let the frame of a tool do? Nothing is printed: the events that go before a
 * print show whether the browser began one. About a minute.
 * Usage: node scripts/spikes/printing/flags.mjs [chromium,chrome,firefox,webkit]
 */
const BROWSERS = {
  chromium: [chromium, { channel: 'chromium' }],
  chrome: [chromium, { channel: 'chrome' }],
  firefox: [firefox, {}],
  webkit: [webkit, {}],
};
const names = process.argv[2]?.split(',') ?? Object.keys(BROWSERS);

const within = (work, time = 4000) =>
  Promise.race([
    work.catch((error) => `error: ${String(error.message).split('\n')[0].slice(0, 120)}`),
    new Promise((resolve) => setTimeout(resolve, time, 'no answer')),
  ]);

/** Runs in the frame, from a click on its button, as a person would start it. */
async function onClick(frame, work) {
  await frame.evaluate((source) => {
    globalThis.answer = new Promise((resolve) => {
      document.querySelector('button').addEventListener(
        'click',
        async () => {
          try {
            resolve(await globalThis.work());
          } catch (error) {
            resolve(`${error.name}: ${error.message}`.slice(0, 120));
          }
        },
        { once: true },
      );
    });
    globalThis.work = undefined;
    return source;
  }, '');
  await frame.evaluate(work);
  // Not waited for: a question on the screen can hold the click until it is answered.
  frame.click('button').catch(() => undefined);
  return within(frame.evaluate(() => globalThis.answer));
}

const printing = () =>
  (globalThis.work = async () => {
    const seen = [];
    addEventListener('beforeprint', () => seen.push('beforeprint'));
    addEventListener('afterprint', () => seen.push('afterprint'));
    print();
    await new Promise((resolve) => setTimeout(resolve, 700));
    return seen.join(' ') || 'nothing';
  });

const WORK = {
  alert: () => (globalThis.work = () => alert('hello') ?? 'came back'),
  confirm: () => (globalThis.work = () => `gave ${String(confirm('sure?'))}`),
  prompt: () => (globalThis.work = () => `gave ${String(prompt('word?'))}`),
  dialogElement: () =>
    (globalThis.work = () => {
      const dialog = document.body.appendChild(document.createElement('dialog'));
      dialog.showModal();
      const isOpen = dialog.matches(':modal');
      dialog.remove();
      return isOpen ? 'opens' : 'does not open';
    }),
  savePicker: () =>
    (globalThis.work = async () =>
      'showSaveFilePicker' in globalThis
        ? (await globalThis.showSaveFilePicker(), 'opens')
        : 'the browser has none'),
  popup: () =>
    (globalThis.work = async () => {
      const opened = open('/inner?word-of-the-document', '_blank');
      return opened === null ? 'nothing' : 'a window';
    }),
};

/** In a browser of its own: a print that has begun can hold up everything after it. */
async function printAlone(launch, token) {
  const made = await site(SANDBOXES[token]);
  const browser = await launch();
  const page = await browser.newPage();
  await page.goto(made.shell);
  const answer = await onClick(page.frames()[1], printing);
  await within(browser.close());
  made.close();
  return answer;
}

async function look(browser, launch, token) {
  const made = await site(SANDBOXES[token]);
  const row = { print: await printAlone(launch, token) };
  for (const [name, work] of Object.entries(WORK)) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const dialogs = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.type());
      await dialog.accept(dialog.type() === 'prompt' ? 'typed' : undefined);
    });
    await page.goto(made.shell);
    const frame = page.frames()[1];
    const popup = context.waitForEvent('page', { timeout: 4000 }).catch(() => undefined);
    const answer = await onClick(frame, work);
    row[name] = dialogs.length > 0 ? `${dialogs.join()} shown, ${answer}` : answer;
    if (name === 'popup' && answer === 'a window') {
      const opened = await popup;
      if (opened !== undefined) {
        await opened.waitForLoadState();
        // Does the window have the sandbox of the frame?
        row.popupPrints = await within(
          opened.evaluate(printing).then(() => opened.evaluate(() => globalThis.work())),
        );
        row.popupAddress = new URL(opened.url()).search;
      }
    }
    await within(context.close());
  }

  // The file field, which needs no flag.
  const page = await browser.newPage();
  await page.goto(made.shell);
  const frame = page.frames()[1];
  await frame.evaluate(() => {
    const field = document.body.appendChild(document.createElement('input'));
    field.type = 'file';
  });
  const chooser = page.waitForEvent('filechooser', { timeout: 4000 }).then(
    () => 'opens',
    () => 'does not open',
  );
  await frame.click('input');
  row.fileField = await within(chooser);
  await page.close();

  // Leaving the page after something was done in the frame.
  const left = await browser.newPage();
  const asked = [];
  left.on('dialog', async (dialog) => {
    asked.push(dialog.type());
    await dialog.accept();
  });
  const said = [];
  left.on('console', (message) => said.push(message.text()));
  await left.goto(made.shell);
  const inner = left.frames()[1];
  await inner.evaluate(() => {
    addEventListener('beforeunload', (event) => {
      console.log('heard');
      event.preventDefault();
      event.returnValue = 'stay';
    });
  });
  await inner.click('button');
  await within(left.goto(`${made.shell}/other`), 8000);
  row.leaving = `${said.includes('heard') ? 'event' : 'no event'}, ${asked.join() || 'no question'}`;
  await left.close();
  made.close();
  return row;
}

/** A frame inside of the frame, each with flags of its own. Our policy would forbid the inner one. */
async function nested(launch, outer, inner) {
  const browser = await launch();
  const made = await site(outer, { nests: true });
  const page = await browser.newPage();
  await page.goto(made.shell);
  const frame = page.frames()[1];
  await frame.evaluate(async (tokens) => {
    const added = document.createElement('iframe');
    added.setAttribute('sandbox', tokens);
    added.src = '/inner';
    await new Promise((resolve) => {
      added.addEventListener('load', resolve);
      document.body.append(added);
    });
  }, inner);
  const child = page.frames()[2];
  const answer = await onClick(child, printing);
  await within(browser.close());
  made.close();
  return answer;
}

for (const name of names) {
  const [type, options] = BROWSERS[name];
  const launch = () => type.launch(options);
  const browser = await launch();
  console.log(`\n# ${name} ${browser.version()}`);
  for (const token of Object.keys(SANDBOXES)) {
    console.log(token, JSON.stringify(await look(browser, launch, token), null, 1));
  }
  const modals = `${OURS} allow-modals`;
  console.log(`inner frame alone has allow-modals, print(): ${await nested(launch, OURS, modals)}`);
  console.log(`both have it, print(): ${await nested(launch, modals, modals)}`);
  console.log(`outer frame alone has it, print(): ${await nested(launch, modals, OURS)}`);
  await browser.close();
}
