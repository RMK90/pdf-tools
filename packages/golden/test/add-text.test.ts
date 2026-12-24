import { nodeEngine, nodeFonts } from '../src/node.ts';
import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { writtenLines } from '../../../fixtures/written-text.ts';
import { goldenCases, typedTexts } from '../src/cases.ts';

const cases = goldenCases.filter(({ name }) => name.startsWith('add-text-'));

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
    const typed = typedTexts.flatMap(({ text }) => text.split('\n'));
    const { operation } = item;
    const pages = new Set(operation.type === 'stamp' ? operation.places.map((p) => p.page) : []);
    for (const page of pages) {
      expect(writtenLines(open().loadPage(page)).slice(-typed.length)).toEqual(typed);
    }
  },
);

test('a file that needed a password needs the same one', async () => {
  const item = cases.find(({ name }) => name === 'add-text-encrypted-aes-256');
  if (item === undefined) throw new Error('The case is missing');
  const { document } = await saved(item);
  expect(document.needsPassword()).toBe(true);
  expect(document.authenticatePassword('wrong')).toBe(0);
});
