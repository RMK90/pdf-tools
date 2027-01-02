import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { readerPdf } from '../fixtures/reader.ts';
import { open as openLines, pressLine, WIDE } from './line-ui.ts';
import { fixtureFile, useTool, type pdfFile } from './frame.ts';
import { openEditor, WORK, type Organiser } from './organise-ui.ts';
import { press } from './pages-ui.ts';
import { linesPdf } from '../fixtures/letters-invoices.ts';

/**
 * Everything that the editor can do, and the way to it with the mouse, with a finger and with the keyboard alone.
 * The list follows docs/tools/edit-pdf*.md. A new function gets its line here (docs/tools/edit-pdf.md, "A new tool").
 *
 * A way is what is pressed one after the other. The last one is what the function is done with: it has to be in
 * view, and nothing may lie over it. That it works is the matter of the other files.
 */
const PHONE = { width: 390, height: 844 };

interface Way {
  /** What people get to. */
  readonly to: string;
  readonly wide: readonly string[];
  /** The same as on a wide window, if it is left out. */
  readonly phone?: readonly string[];
  /** With a real finger, and not only on a narrow window. */
  readonly touch?: readonly string[];
  /** Nobody draws with keys. Another way does the same. */
  readonly isForHands?: boolean;
}
interface Place {
  readonly name: string;
  readonly file: () => ReturnType<typeof pdfFile>;
  /** Brings the editor to where the ways begin, every time. */
  readonly before?: ((ui: Organiser, page: Page, by: Hand) => Promise<void>) | undefined;
  readonly ways: readonly Way[];
}
/** What does the pressing. */
type Hand = (target: Locator) => Promise<void>;

const more = (id: string) => ['[data-tool=more]', `[data-more=${id}]`];
const tool = (id: string) => `.part-tool[data-tool=${id}], [data-item=${id}]`;
const choice = (value: string) => `label:has(input[value="${value}"])`;
const settings = (what: string) => `.tool-settings ${what}`;
/** On the bar of a chosen thing. What has no room there is behind its "More". */
const bar = (id: string) => `.part-floating-bar [data-action=${id}]`;
const save = (what: string): Way['wide'] => ['[data-split=more]', what];
const saveOnPhone = (what: string): Way['wide'] => ['[data-action=save-sheet]', what];
const inSave = (to: string, what: string): Way => ({
  to,
  wide: save(what),
  phone: saveOnPhone(what),
});
const marks = () => fixtureFile('marks');

/** Puts one of them in the middle of what is in view, and leaves it chosen. */
const placed =
  (kind: string, text?: string, key?: string): Place['before'] =>
  async (ui, page) => {
    const scroller = ui.frame.locator('.stage-scroller');
    // After a click in the frame, Tab does not come back into it in WebKit without a window.
    if (key === undefined) await useTool(ui.frame, kind);
    else await scroller.press(key);
    await scroller.press('Enter');
    if (text !== undefined) {
      await page.keyboard.type(text);
      await page.keyboard.press('Escape');
    }
    await expect(ui.frame.locator('.part-floating-bar')).toBeVisible();
  };
const withTool =
  (kind: string): Place['before'] =>
  async (ui) => {
    await useTool(ui.frame, kind);
  };

const PLACES: readonly Place[] = [
  {
    name: 'the file',
    file: marks,
    ways: [
      { to: 'the home page', wide: ['[data-action=home]'], phone: ['[data-action=close]'] },
      { to: 'another name', wide: ['.file-name', '[data-item=rename]'] },
      {
        to: 'the field for the name',
        wide: ['.file-name', '[data-item=rename]', ':is(.part-sheet, .part-drop) input'],
      },
      {
        to: 'the button for the name',
        wide: ['.file-name', '[data-item=rename]', ':is(.part-sheet, .part-drop) .part-button'],
      },
      { to: 'another file', wide: ['.file-name', '[data-item=other]'] },
      { to: 'closing the file', wide: ['.file-name', '[data-item=close]'] },
      { to: 'help', wide: ['[data-help]'], phone: more('help') },
    ],
  },
  {
    name: 'the save',
    file: marks,
    before: async (ui, page) => {
      await placed('note', 'Hello', 'n')?.(ui, page, press);
      await page.keyboard.press('Escape');
    },
    ways: [
      { to: 'undo', wide: ['[data-history=undo]'] },
      { to: 'redo', wide: ['[data-history=undo]', '[data-history=redo]'] },
      { to: 'saving at once', wide: ['[data-split=main]'], phone: ['[data-action=save-sheet]'] },
      inSave('saving with these choices', '[data-action=start]'),
      inSave('a password', '[data-option=password]'),
      inSave('the size as it is', choice('same')),
      inSave('a smaller file', choice('smaller')),
      inSave('a size for an email', choice('email')),
      inSave('no hidden data', '[data-option=hidden]'),
      {
        to: 'keeping comments without hidden data',
        wide: save('[data-option=hidden]').concat('[data-option=notes]'),
        phone: saveOnPhone('[data-option=hidden]').concat('[data-option=notes]'),
      },
    ],
  },
  {
    name: 'reading',
    file: () => ({
      ...{ name: 'book.pdf', mimeType: 'application/pdf' },
      buffer: Buffer.from(readerPdf()),
    }),
    ways: [
      {
        to: 'the next page',
        wide: ['[data-page=later]'],
        phone: ['[data-page=chip]', '.page-go [data-page=field]'],
      },
      {
        to: 'a page by its number',
        wide: ['.app-middle [data-page=field]'],
        phone: ['[data-page=chip]', '[data-action=go]'],
      },
      {
        to: 'search',
        wide: ['[data-reader=search]', '[type=search]'],
        phone: [...more('search'), '[type=search]'],
      },
      {
        to: 'closing the search',
        wide: ['[data-reader=search]', '[data-panel=search] [data-reader=close]'],
        phone: [...more('search'), '[data-panel=search] [data-reader=close]'],
      },
      {
        to: 'the contents',
        wide: ['[data-panel=side] [data-tab=contents]', '.side-contents button'],
        phone: [...more('contents'), '[data-panel=contents] .reader-contents button'],
      },
      {
        to: 'comments',
        wide: ['[data-reader=comments]', '.comments-panel [data-close]'],
        phone: [...more('comments'), '.comments-panel [data-close]'],
      },
      { to: 'a link of the page', wide: ['.stage .page-link'] },
    ],
  },
  {
    name: 'the panels beside the page',
    file: marks,
    ways: [
      // On a phone the grid of all pages is for that, and the chip with the number.
      { to: 'another page', wide: ['[data-panel=side] .tile[data-position="1"]'], phone: [] },
      { to: 'folding them away', wide: ['[data-action=fold]'], phone: [] },
      { to: 'having them back', wide: ['[data-action=fold]', '[data-action=panel]'], phone: [] },
      {
        to: 'a comment in the narrow list',
        wide: ['[data-panel=side] [data-tab=comments]', '[data-panel=side] [data-comment]'],
        phone: [],
      },
      {
        to: 'a comment with its answers',
        wide: ['[data-reader=comments]', '.comments-panel [data-comment]'],
        phone: [...more('comments'), '.comments-panel [data-comment]'],
      },
    ],
  },
  {
    name: 'zoom',
    file: marks,
    ways: ['fit-width', 'fit-page', '100', '400'].map((id) => ({
      to: `zoom: ${id}`,
      wide: ['[data-zoom=menu]', `[role=menu] [data-item="${id}"]`],
      // Two fingers, or two taps on a column: see "edit-pdf-reader.spec.ts".
      phone: [],
    })),
  },
  {
    name: 'the tools',
    file: marks,
    ways: [
      { to: 'text', wide: [tool('text')] },
      { to: 'changing a line', wide: [tool('line')], phone: more('line') },
      { to: 'a signature', wide: [tool('sign')] },
      { to: 'marking', wide: [tool('highlight')] },
      { to: 'drawing', wide: [tool('draw')], phone: [tool('highlight'), settings(choice('pen'))] },
      ...['shape', 'note', 'stamp', 'image', 'qr'].map((id) => ({
        to: id,
        wide: [tool(id)],
        phone: more(id),
      })),
      { to: 'the pages', wide: ['[data-action=organise]'] },
    ],
  },
  {
    name: 'text',
    file: marks,
    before: withTool('text'),
    ways: [
      ...['tick', 'cross', 'dot', 'date'].map((kind) => ({
        to: kind,
        // Five of them do not fit into a strip, where they are one button.
        wide: [settings(choice(kind))],
        phone: [settings('[data-pick=kind]'), `[role=menu] [data-item=${kind}]`],
      })),
      { to: 'its size', wide: [settings('input[inputmode]')] },
      {
        to: 'its colour',
        wide: [settings(choice('blue'))],
        // On a phone the strip has one dot for everything that has no room in it.
        phone: [settings('[data-pick=look]'), `.look-sheet ${choice('blue')}`],
      },
      { to: 'bold', wide: [settings('button[aria-keyshortcuts*="Control+B"]')] },
    ],
  },
  {
    name: 'a text that stands there',
    file: marks,
    before: placed('text', 'Hello'),
    ways: ['edit', 'bold', 'paper', 'duplicate', 'delete'].map((id) => ({
      to: id,
      wide: [bar(id)],
    })),
  },
  {
    name: 'a signature',
    file: marks,
    before: withTool('sign'),
    ways: [
      { to: 'drawing it', wide: ['.sign-pad'], isForHands: true },
      { to: 'its colour', wide: [`.sign-panel ${choice('blue')}`] },
      { to: 'typing it', wide: [choice('type'), '.sign-panel .part-field input'] },
      { to: 'an image of it', wide: [choice('image'), '.sign-panel input[type=file]'] },
    ],
  },
  {
    name: 'a name as a signature',
    file: marks,
    before: async (ui, page) => {
      await withTool('sign')?.(ui, page, press);
      await press(ui.frame.locator(choice('type')));
      await ui.frame.locator('.sign-panel .part-field input').fill('Ann');
    },
    ways: [{ to: 'placing it', wide: ['[data-action=add-name]'] }],
  },
  {
    name: 'a signature that stands there',
    file: marks,
    before: async (ui, page) => {
      await withTool('sign')?.(ui, page, press);
      await press(ui.frame.locator(choice('type')));
      await ui.frame.locator('.sign-panel .part-field input').fill('Ann');
      await press(ui.frame.locator('[data-action=add-name]'));
      await expect(ui.frame.locator('.part-floating-bar')).toBeVisible();
    },
    ways: ['duplicate', 'save', 'everyPage', 'delete'].map((id) => ({ to: id, wide: [bar(id)] })),
  },
  {
    name: 'marking',
    file: marks,
    before: withTool('highlight'),
    ways: [
      ...['highlight', 'underline', 'strike'].map((kind) => ({
        to: kind,
        wide: [settings(choice(kind))],
      })),
      { to: 'its colour', wide: [settings(choice('green'))] },
    ],
  },
  {
    name: 'shapes',
    file: marks,
    before: withTool('shape'),
    ways: [
      ...['line', 'arrow', 'box', 'oval'].map((kind) => ({
        to: kind,
        wide: [settings(choice(kind))],
      })),
      {
        to: 'a colour',
        wide: [settings(choice('blue'))],
        phone: [settings('[data-pick=look]'), `.look-sheet ${choice('red')}`],
      },
      {
        to: 'how thick',
        wide: [settings('[data-pick=thickness]'), '[role=menu] [data-item=thick]'],
        phone: [settings('[data-pick=look]'), `.look-sheet ${choice('thick')}`],
      },
      {
        to: 'a fill',
        wide: [
          settings(choice('box')),
          settings('[data-pick=fill]'),
          '[role=menu] [data-item=yellow]',
        ],
        phone: [
          settings(choice('box')),
          settings('[data-pick=look]'),
          `.look-sheet ${choice('yellow')}`,
        ],
      },
    ],
  },
  {
    name: 'a stamp',
    file: marks,
    before: withTool('stamp'),
    ways: [
      ...['Approved', 'Paid', 'Draft', 'Date'].map((name) => ({
        to: name,
        wide: [`[data-stamp=${name}]`],
      })),
      { to: 'an image of it', wide: ['[data-sheet=stamp] input[type=file]'] },
    ],
  },
  {
    name: 'an image',
    file: marks,
    before: withTool('image'),
    ways: [{ to: 'choosing it', wide: ['[data-sheet=image] input[type=file]'] }],
  },
  {
    name: 'a QR code',
    file: marks,
    before: withTool('qr'),
    ways: [{ to: 'its address', wide: ['[data-sheet=code] input'] }],
  },
  {
    name: 'a QR code with its address',
    file: marks,
    before: async (ui, page) => {
      await withTool('qr')?.(ui, page, press);
      await ui.frame.locator('[data-sheet=code] input').fill('example.com');
    },
    ways: [{ to: 'placing it', wide: ['[data-action=add-code]'] }],
  },
  {
    name: 'a note',
    file: marks,
    before: placed('note', 'Hello'),
    ways: ['edit', 'duplicate', 'delete'].map((id) => ({ to: id, wide: [bar(id)] })),
  },
  {
    name: 'the pages',
    file: marks,
    before: async (ui, _, by) => {
      await by(ui.act('organise'));
      await by(ui.tile(1));
    },
    ways: [
      ...['rotate', 'duplicate', 'extract', 'crop', 'delete'].map((name) => ({
        to: name,
        wide: [`[data-organise] [data-action=${name}]`],
      })),
      { to: 'how many are chosen', wide: ['[data-action=choose]', '[data-action=all]'] },
      { to: 'choosing none', wide: ['[data-action=choose]', '[data-action=none]'] },
      { to: 'going back', wide: ['[data-organise] [data-action=done]'] },
      ...['blank', 'files'].map((id) => ({
        to: `adding: ${id}`,
        wide: ['[data-action=add]', `[role=menu] [data-item=${id}]`],
        phone: ['[data-action=add-at-end]', `:is([role=menu], [role=dialog]) [data-item=${id}]`],
      })),
    ],
  },
  {
    name: 'cropping',
    file: marks,
    before: async (ui, page, by) => {
      await by(ui.act('organise'));
      await by(ui.tile(1));
      await by(ui.act('crop'));
      // The other choices are off while there is nothing to take away or to repeat.
      await expect(ui.frame.locator('[data-box]')).toBeFocused();
      await page.keyboard.press('Shift+ArrowUp');
    },
    ways: ['crop-all', 'crop-none', 'crop-done'].map((name) => ({
      to: name,
      wide: [`[data-action=${name}]`],
    })),
  },
  {
    name: 'a form',
    file: () => fixtureFile('form-pages'),
    ways: [
      { to: 'the next field', wide: ['.part-banner [data-banner=action]'] },
      { to: 'closing the banner', wide: ['.part-banner [data-close]'] },
      inSave('answers for good', '[data-option=permanent]'),
    ],
  },
  {
    name: 'a line of the file',
    file: () => ({
      ...{ name: 'letters.pdf', mimeType: 'application/pdf' },
      buffer: Buffer.from(linesPdf()),
    }),
    before: withTool('line'),
    // A finger taps the words, and the line is found by the place.
    ways: [{ to: 'a line', wide: ['.stage .line'], touch: ['.stage [data-word]'] }],
  },
];

/** Presses with a mouse, or taps where there are fingers. */
const byPointer: Hand = press;

/** Goes there with Tab and the arrows, as they work in bars, menus and choices, and presses Enter or Space. */
const byKeys =
  (page: Page): Hand =>
  async (target) => {
    await goByKeys(page, target);
    const isChoice = await target.evaluate((element) =>
      element.matches('label, [type=checkbox], [role=option]'),
    );
    await page.keyboard.press(isChoice ? 'Space' : 'Enter');
  };
async function goByKeys(page: Page, target: Locator): Promise<void> {
  await expect(target).toBeVisible();
  const where = () =>
    target.evaluate((element) => {
      const own = element instanceof HTMLLabelElement ? (element.control ?? element) : element;
      const { activeElement: active } = document;
      if (active === own) return 'there';
      const groups =
        '[role=toolbar], [role=menu], [role=radiogroup], [role=tablist], [role=listbox], fieldset';
      const group = own.closest(groups);
      // Colours in a bar are a group of their own, in which the arrows choose, and in a field they count.
      const isInBar = group?.getAttribute('role') === 'toolbar';
      if (isInBar && active?.closest(groups) === group)
        return active instanceof HTMLButtonElement ? 'in its bar' : 'away';
      const isBeside =
        (group !== null && active?.closest(groups) === group) ||
        (own instanceof HTMLInputElement &&
          own.type === 'radio' &&
          active instanceof HTMLInputElement &&
          active.name === own.name);
      return isBeside ? 'beside' : 'away';
    });
  const active = () =>
    target.evaluate(() =>
      Array.from(document.querySelectorAll('*')).indexOf(document.activeElement ?? document.body),
    );
  let arrow = 'ArrowDown';
  for (let step = 0; step < 150; step++) {
    const now = await where();
    if (now === 'there') return;
    const before = await active();
    if (now === 'in its bar') {
      await page.keyboard.press('ArrowRight');
      continue;
    }
    await page.keyboard.press(now === 'beside' ? arrow : 'Tab');
    if (now === 'away' || (await active()) !== before) continue;
    await page.keyboard.press('ArrowRight');
    if ((await active()) !== before) continue;
    // At the last choice of a group Safari stays, where the others go on with the first.
    const hasTriedBoth = arrow === 'ArrowUp';
    arrow = hasTriedBoth ? 'ArrowDown' : 'ArrowUp';
    if (hasTriedBoth) await page.keyboard.press('Tab');
  }
  throw new Error(`The keyboard does not get to ${String(target)}`);
}

/** In view, and the topmost there: a press would go to it. */
const canPress = async (frame: Frame, target: Locator) => {
  const hasTouch = await frame.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (hasTouch) await target.tap({ trial: true, timeout: 5000 });
  else await target.click({ trial: true, timeout: 5000 });
};

/** What has no room on the bar of a thing stands behind its last button. */
async function unfolded(frame: Frame, step: string, hand: Hand): Promise<Locator> {
  const target = frame.locator(step).filter({ visible: true }).first();
  const id = /^\.part-floating-bar \[data-action=(\w+)\]$/.exec(step)?.[1];
  if (id === undefined) return target;
  await expect(frame.locator('.part-floating-bar')).toBeVisible();
  if ((await target.count()) > 0) return target;
  await hand(frame.locator('.part-floating-bar [data-fold-more] button'));
  return frame.locator(`[role=menu] [data-item=${id}]`);
}

const HANDS = [
  { name: 'mouse', size: WIDE, isPhone: false },
  { name: 'keyboard', size: WIDE, isPhone: false },
  { name: 'finger', size: PHONE, isPhone: true },
] as const;

for (const { name: hand, size, isPhone } of HANDS)
  for (const { name, file, before, ways } of PLACES)
    test(`${hand}: everything of ${name} is in reach @cross`, async ({ page }, { project }) => {
      test.skip(project.name === 'mobile' && !isPhone, 'a phone has neither');
      test.setTimeout(120_000);
      await page.setViewportSize(size);
      const missing: string[] = [];
      let ui: Organiser | undefined;
      for (const way of ways) {
        const onPhone = (project.name === 'mobile' ? way.touch : undefined) ?? way.phone;
        const steps = isPhone ? (onPhone ?? way.wide) : way.wide;
        if (steps.length === 0 || (way.isForHands === true && hand === 'keyboard')) continue;
        // Every way begins at the same place, whatever the one before has opened.
        ui = await openEditor(page, 'en', file());
        const press = hand === 'keyboard' ? byKeys(page) : byPointer;
        try {
          await before?.(ui, page, press);
          for (const [at, step] of steps.entries()) {
            const target = await unfolded(ui.frame, step, press);
            if (at < steps.length - 1) await press(target);
            else if (hand === 'keyboard') await goByKeys(page, target);
            else await canPress(ui.frame, target);
          }
        } catch (error) {
          const why = /.*(intercepts|not visible|outside of|not enabled).*/.exec(
            String(error),
          )?.[0];
          missing.push(`${way.to}: ${String(error).split('\n')[0] ?? ''} ${why?.trim() ?? ''}`);
        }
      }
      expect(missing).toEqual([]);
    });

for (const { name: hand, size, isPhone } of HANDS)
  test(`${hand}: the answer of a changed line and its two ends are in reach @cross`, async ({
    page,
  }, { project }) => {
    test.skip(project.name === 'mobile' && !isPhone, 'a phone has neither');
    await page.setViewportSize(size);
    const { frame, ui } = await openLines(page, 'en');
    await pressLine(ui, '27 Mill Road');
    const field = frame.locator('.line-field input');
    await expect(field).toBeVisible(WORK);
    if (hand !== 'keyboard') {
      for (const target of [field, ui.done, ui.keep]) await canPress(frame, target);
      return;
    }
    // Both ends have a key in the field itself, which stays the one stop of the line.
    for (const key of ['Enter', 'Escape']) {
      await expect(field).toBeFocused();
      await page.keyboard.press(key);
      await expect(field).toHaveCount(0);
      await pressLine(ui, '27 Mill Road');
    }
  });
