import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, type Engine } from '@pdf-tools/pdf-core/node';
import { frameTools, tools } from '@pdf-tools/tools';
import { initialPages, type FinishInput, type OptionValues, type WorkInput } from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test } from 'vitest';
import { HIDDEN, hiddenCases, manyHiddenPdf } from '../../../../fixtures/hidden.ts';
import { fixture } from '../../../../fixtures/index.ts';
import { linePages, linesPdf } from '../../../../fixtures/letters-invoices.ts';
import { marksPdf, markWords } from '../../../../fixtures/marks.ts';
import type { Task } from '../workspace.ts';
import { finishing } from './finish.ts';
import { orRefusal } from './lines.ts';
import { saveEdited } from './save.ts';

let fonts: Awaited<ReturnType<typeof nodeFonts>>;
beforeAll(async () => {
  fonts = await nodeFonts();
});

/** What "inspect" ticks by itself. */
const ticked: OptionValues = Object.fromEntries(
  (frameTools(tools, ['en']).find(({ id }) => id === 'inspect')?.fields ?? []).map((field) => [
    field.name,
    field.default,
  ]),
);
function never(): never {
  throw new Error('There is no such tool');
}

const nothing: FinishInput = {
  ...{ size: 'same', email: 'mb25', megabytes: 15, hidden: false, keep: [] },
};
const source = async (file: Blob) => bytesSource(new Uint8Array(await file.arrayBuffer()));

interface Given {
  readonly password?: string | undefined;
  readonly finish?: Partial<FinishInput>;
  readonly input?: Omit<WorkInput, 'finish'>;
  /** What an engine with a fault would do instead. */
  readonly instead?: (engine: RemoteEngine) => Partial<RemoteEngine>;
}

async function saved(
  bytes: Uint8Array<ArrayBuffer>,
  { password, finish = {}, input = {}, instead }: Given,
) {
  const inNode = nodeEngine();
  const own = {
    ...inNode,
    lookAgain: async (...[files, like]: Parameters<RemoteEngine['lookAgain']>) =>
      (inNode as unknown as Engine).lookAgain(
        await Promise.all(
          files.map(async ({ file, promised }) => ({ source: await source(file), promised })),
        ),
        like,
      ),
  } as unknown as RemoteEngine;
  const engine = { ...own, ...instead?.(own) };
  await engine.useFonts(fonts);
  const file = new File([bytes.slice()], 'report.pdf');
  const id = await engine.open(file, password);
  const shapes = (await engine.pageSizes(id)).map(([width, height]) => ({ width, height }));
  const task: Task = {
    ...{ ids: [id], files: [file], names: ['report.pdf'], sizes: [bytes.length], options: {} },
    pages: initialPages(shapes),
    input: { ...input, finish: { ...nothing, ...finish } },
  };
  const shares: number[] = [];
  const output = await orRefusal(
    saveEdited(engine, task, (share) => shares.push(share), finishing(ticked)),
  );
  expect(shares).toEqual(shares.toSorted((a, b) => a - b));
  return 'blob' in output
    ? { output, made: new Uint8Array(await output.blob.arrayBuffer()) }
    : { output };
}

function seen(bytes: Uint8Array | undefined, password?: string) {
  if (bytes === undefined) throw new Error('There is no file');
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const needsPassword = pdf.needsPassword();
  const opens = !needsPassword || pdf.authenticatePassword(password ?? '') > 0;
  return {
    needsPassword,
    opens,
    texts: !opens
      ? []
      : Array.from({ length: pdf.countPages() }, (_, page) =>
          pdf.loadPage(page).toStructuredText('').asText(),
        ),
    /** What each mark on the pages says. */
    notes: !opens
      ? []
      : Array.from({ length: pdf.countPages() }, (_, page) =>
          (pdf.loadPage(page) as mupdf.PDFPage).getAnnotations(),
        )
          .flat()
          .map((one) => one.getContents()),
    /** All that the file holds, unpacked and without its password. */
    raw: () => pdf.saveToBuffer('decompress,encrypt=none').asString(),
  };
}

const PASSWORD = 'a new one, "quoted"';
const typed = (page: number): WorkInput => ({
  stamps: {
    contents: [
      {
        ...{ type: 'text', text: 'Typed', size: 12, color: [0, 0, 0] },
        ...{ direction: 'auto', align: 'start', maxWidth: 300 },
      },
    ],
    places: [{ content: 0, page, at: [300, 400], anchor: [0, 0], isContent: true }],
  },
});

describe('a password', () => {
  test('is set on a file that nothing else was changed in', async () => {
    const bytes = fixture('plain').make();
    const { output, made } = await saved(bytes, { input: { newPassword: PASSWORD } });
    expect(output).toMatchObject({
      name: 'report-edited.pdf',
      report: { type: 'finish', outcome: 'done', isLocked: true },
    });
    expect(output).not.toHaveProperty('report.size');
    expect(output).not.toHaveProperty('report.hidden');
    expect(seen(made)).toMatchObject({ needsPassword: true, opens: false });
    expect(seen(made, PASSWORD).texts).toEqual(seen(bytes).texts);
  });
  test('takes the place of the one that the file had', async () => {
    const { make, password } = fixture('encrypted-aes-256');
    const { made } = await saved(make(), { password, input: { newPassword: PASSWORD } });
    expect(seen(made, password).opens).toBe(false);
    expect(seen(made, PASSWORD).opens).toBe(true);
  });
  test('of the file stays when none is set, whatever else is done', async () => {
    const { make, password } = fixture('encrypted-aes-256');
    for (const finish of [{ size: 'smaller' }, { hidden: true }] as const) {
      const { output, made } = await saved(make(), { password, finish });
      expect(output).toMatchObject({ report: { isLocked: false } });
      expect(seen(made)).toMatchObject({ needsPassword: true, opens: false });
      expect(seen(made, password).opens).toBe(true);
    }
  });
});

describe('a smaller file', () => {
  const bytes = fixture('images').make();
  test('is made, and says its size before and after', async () => {
    const { output, made } = await saved(bytes, { finish: { size: 'smaller' } });
    const after = made?.length ?? 0;
    expect(after).toBeLessThan(bytes.length);
    expect(output).toMatchObject({ report: { size: { before: bytes.length, after } } });
  });
  test('that cannot be had says so', async () => {
    const packed = fixture('optimised').make();
    const { output, made } = await saved(packed, {
      finish: { size: 'smaller' },
      input: { newPassword: PASSWORD },
    });
    expect(made?.length).toBeGreaterThanOrEqual(packed.length);
    expect(output).toMatchObject({
      report: { isLocked: true, size: { before: packed.length, after: made?.length } },
    });
  });
  test('fits in one email, with its password', async () => {
    const megabytes = (bytes.length * 0.6 * 1.37) / 1e6;
    const finish = { size: 'email', email: 'other', megabytes } as const;
    const { output, made } = await saved(bytes, { finish, input: { newPassword: PASSWORD } });
    const room = Math.floor((megabytes * 1e6) / 1.37);
    expect(made?.length).toBeLessThanOrEqual(room);
    expect(output).toMatchObject({
      report: { isLocked: true, size: { email: { limit: megabytes * 1e6, room, fits: true } } },
    });
    expect(seen(made, PASSWORD).opens).toBe(true);
  });
  test('that cannot fit in one email is the smallest there is, and says so', async () => {
    const finish = { size: 'email', email: 'other', megabytes: 0.001 } as const;
    const { output, made } = await saved(bytes, { finish });
    expect(made?.length).toBeLessThan(bytes.length);
    expect(output).toMatchObject({ report: { size: { email: { fits: false } } } });
  });
});

describe('without hidden data', () => {
  test('a file has none of it, and the report says what went and what stays', async () => {
    const { output, made } = await saved(manyHiddenPdf(), { finish: { hidden: true } });
    expect(output).toMatchObject({
      report: {
        hidden: {
          removed: { comments: 1 },
          stays: [
            { thing: 'web-links', count: 1 },
            { thing: 'faint-text', count: 1 },
          ],
        },
      },
    });
    expect(seen(made).raw()).not.toContain('Ask about the price first');
  });
  test('what a person wants to keep is still there', async () => {
    const { output, made } = await saved(manyHiddenPdf(), {
      finish: { hidden: true, keep: ['comments'] },
    });
    expect(output).toMatchObject({
      report: {
        hidden: { stays: expect.arrayContaining([{ thing: 'comments', count: 1 }]) as unknown },
      },
    });
    expect(seen(made).raw()).toContain('Ask about the price first');
  });
  test('a file that had none says that nothing was found', async () => {
    const { make } = fixture('plain');
    const { output } = await saved(make(), { finish: { hidden: true } });
    expect(output).toMatchObject({ report: { hidden: { stays: [] } } });
  });
  test('nothing of it comes back when the file is made smaller and locked', async () => {
    // Links and answers stay, as in the tool that looks for hidden data.
    const stays = ['web-link', 'filled-field'];
    for (const { name, make } of hiddenCases.filter((one) => !stays.includes(one.name))) {
      const { output, made } = await saved(make(), {
        finish: { hidden: true, size: 'smaller' },
        input: { ...typed(0), newPassword: PASSWORD },
      });
      expect(output, name).toMatchObject({ report: { isLocked: true, hidden: {} } });
      const { raw, texts } = seen(made, PASSWORD);
      expect(raw(), name).not.toContain(HIDDEN);
      expect(texts.join(), name).toContain('Typed');
    }
  });
  test('there is no file when a later step brings some of it back', async () => {
    const bytes = manyHiddenPdf();
    const work = saved(bytes, {
      finish: { hidden: true, size: 'smaller' },
      instead: () => ({
        compress: () => Promise.resolve({ file: new Blob([bytes.slice()]), unchanged: false }),
      }),
    });
    await expect(work).rejects.toMatchObject({ code: 'still-there' });
  });
  test('there is no file when it cannot be taken out, only the reason', async () => {
    const reason = {
      outcome: 'refused',
      reason: 'changed',
      page: 1,
      kinds: ['hidden-text'],
    } as const;
    const { output } = await saved(manyHiddenPdf(), {
      finish: { hidden: true },
      instead: () => ({ cleanCopy: () => Promise.resolve(reason) }),
    });
    expect(output).toEqual({ report: { type: 'finish', ...reason } });
  });
});

describe('with changed lines', () => {
  const bytes = linesPdf();
  async function change(from: string, text: string): Promise<WorkInput> {
    const engine = nodeEngine();
    const id = await engine.open(new Blob([bytes.slice()]));
    const { lines } = await engine.textLines(id, linePages.letter);
    const line = lines.find((one) => one.text === from)?.line ?? never();
    return { lines: [{ page: linePages.letter, line, text }] };
  }
  const all = { hidden: true, size: 'smaller' } as const;

  test('everything together is in one file, and the report says all of it', async () => {
    const lines = await change('27 Mill Road', '84 Mill Road');
    const { output, made } = await saved(bytes, {
      finish: all,
      input: { ...lines, ...typed(0), newPassword: PASSWORD },
    });
    expect(output).toMatchObject({
      report: {
        ...{ type: 'finish', isLocked: true, size: {}, hidden: {} },
        work: { type: 'lines', outcome: 'done' },
      },
    });
    const [text] = seen(made, PASSWORD).texts;
    expect(text).toContain('84 Mill Road');
    expect(text).not.toContain('27 Mill Road');
    expect(text).toContain('Typed');
  });
  test('there is no file when a later step brings the old line back', async () => {
    const { output } = await saved(bytes, {
      finish: { size: 'smaller' },
      input: await change('27 Mill Road', '84 Mill Road'),
      instead: () => ({
        compress: () => Promise.resolve({ file: new Blob([bytes.slice()]), unchanged: false }),
      }),
    });
    expect(output).toEqual({ report: { type: 'lines', outcome: 'refused' } });
  });
});

describe('marks of the file', () => {
  const highlight = async () => {
    const engine = nodeEngine();
    const marks = await engine.marksOn(await engine.open(new Blob([marksPdf().slice()])), 0);
    const found = marks.find(({ kind }) => kind === 'highlight');
    if (found === undefined) throw new Error('No highlight');
    return { page: 0, id: found.id, isRemoved: true } as const;
  };
  const finish = { size: 'smaller', hidden: true, keep: ['comments'] } as const;
  const crops = [{ page: 0, share: { x: 0, y: 0, width: 1, height: 0.9 } }];

  test('one that was removed is gone from the finished file, and the others stay', async () => {
    const input = { fileMarks: [await highlight()], crops };
    const { made } = await saved(marksPdf(), {
      finish,
      input: { ...input, newPassword: PASSWORD },
    });
    expect(seen(marksPdf()).notes).toContain(markWords.highlight);
    const { opens, notes } = seen(made, PASSWORD);
    expect(opens).toBe(true);
    expect(notes).not.toContain(markWords.highlight);
    expect(notes).toContain(markWords.note);
  });

  test('there is no file when a later step brings it back', async () => {
    const input = { fileMarks: [await highlight()] };
    const back = new Blob([marksPdf().slice()]);
    await expect(
      saved(marksPdf(), {
        ...{ finish: { size: 'smaller' }, input },
        instead: () => ({
          compress: () => Promise.resolve({ file: back, unchanged: false, preview: undefined }),
        }),
      }),
    ).rejects.toMatchObject({ code: 'still-there' });
  });
});

test('pages that are saved alone are finished too', async () => {
  const { output, made } = await saved(linesPdf(), {
    finish: { size: 'smaller' },
    input: { only: [1], newPassword: PASSWORD },
  });
  expect(output).toMatchObject({ name: 'report-page-2.pdf', report: { isLocked: true } });
  expect(seen(made, PASSWORD).texts).toHaveLength(1);
});

test('without any of it, a file is saved as before', async () => {
  const { output } = await saved(fixture('plain').make(), { input: typed(0) });
  expect(output).not.toHaveProperty('report');
});
