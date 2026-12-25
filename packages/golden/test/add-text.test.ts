import { nodeEngine, nodeFonts } from '../src/node.ts';
import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { writtenLines } from '../../../fixtures/written-text.ts';
import { goldenCases } from '../src/cases.ts';

const cases = goldenCases.filter(
  ({ name }) => name.startsWith('add-text-') || name.endsWith('-bold-plain'),
);

async function saved({ operation, inputs }: (typeof cases)[number]) {
  if (operation.type !== 'stamp') throw new Error('Adding text is a stamp');
  const engine = nodeEngine();
  await engine.useFonts(await nodeFonts());
  const [input] = inputs();
  const before = await engine.open(new Blob([input?.bytes ?? '']), input?.password);
  const after = await engine.stamp(before, operation.contents, operation.places);
  const blob = await engine.save(after, { protectLike: before });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  const open = () => {
    if (input?.password !== undefined) document.authenticatePassword(input.password);
    return document;
  };
  return { document, open };
}

test.each(cases.map((item) => [item.name, item] as const))(
  '%s: the file gives back what was typed, in the order it was typed',
  async (_name, item) => {
    const { open } = await saved(item);
    const { operation } = item;
    if (operation.type !== 'stamp') throw new Error('Adding text is a stamp');
    const typed = operation.contents.flatMap((content) =>
      content.type === 'text' ? content.text.split('\n') : [],
    );
    const pages = new Set(operation.places.map(({ page }) => page));
    for (const page of pages) {
      expect(writtenLines(open().loadPage(page)).slice(-typed.length)).toEqual(typed);
    }
  },
);

test('each font is in the file once, bold ones for the bold boxes', async () => {
  const item = cases.find(({ name }) => name === 'add-text-bold-plain');
  if (item === undefined) throw new Error('The case is missing');
  const { document } = await saved(item);
  const pdf = document.asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const names: string[] = [];
  for (let number = 1; number < pdf.countObjects(); number++) {
    const object = pdf.newIndirect(number);
    const name = object.get('FontDescriptor').isNull() ? '' : object.get('BaseFont').asName();
    if (/^[A-Z]{6}\+(Vazirmatn|NotoSans)/.test(name)) names.push(name.slice(7));
  }
  expect(names.sort()).toEqual([
    'NotoSans-Bold',
    'NotoSans-Regular',
    'Vazirmatn-Bold',
    'Vazirmatn-Regular',
  ]);

  const fonts = new Map<string, Set<string>>();
  document
    .loadPage(0)
    .toStructuredText('')
    .walk({
      onChar: (letter, _origin, font) => {
        const seen = fonts.get(font.getName()) ?? new Set();
        fonts.set(font.getName(), seen.add(letter));
      },
    });
  // Only the bold boxes hold these.
  const inBold = [...fonts].filter(([name]) => name.includes('Bold')).map(([, letters]) => letters);
  expect(inBold.some((letters) => letters.has('P'))).toBe(true);
  const regular = [...fonts].filter(([name]) => name.includes('Regular'));
  expect(regular.some(([, letters]) => letters.has('P'))).toBe(false);
});

test('a file that needed a password needs the same one', async () => {
  const item = cases.find(({ name }) => name === 'add-text-encrypted-aes-256');
  if (item === undefined) throw new Error('The case is missing');
  const { document } = await saved(item);
  expect(document.needsPassword()).toBe(true);
  expect(document.authenticatePassword('wrong')).toBe(0);
});
