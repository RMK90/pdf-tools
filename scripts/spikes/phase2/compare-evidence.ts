import { PdfBuilder } from '../../../fixtures/builder.ts';
import { documents, type Block, type TestDocument } from '../../competitor/documents.ts';
import { drawDocument } from '../../competitor/draw.ts';
import { openPdf } from './open.ts';
import { compare } from './compare.ts';

const show = (name: string, a: Uint8Array, b: Uint8Array) => {
  const found = compare(openPdf(a), openPdf(b)).filter(
    ({ removed, added, picture }) => removed.length + added.length > 0 || picture > 0,
  );
  console.log(`\n${name}: ${found.length === 0 ? 'no difference' : ''}`);
  for (const { a: i, b: j, removed, added, picture } of found)
    console.log(
      `  page ${String(i ?? '-')} -> ${String(j ?? '-')}  removed ${JSON.stringify(removed.slice(0, 12))} added ${JSON.stringify(added.slice(0, 12))} picture ${(picture * 100).toFixed(2)}%`,
    );
};
const lines = (page: number, change = '') =>
  Array.from(
    { length: 20 },
    (_, at) =>
      `Page ${String(page)} line ${String(at)} of topic${String(page * 7 + at)} text${page === 3 && at === 5 ? change : ''}`,
  );
const book = (pages: readonly number[], { change = '', content = '' } = {}) => {
  const pdf = new PdfBuilder();
  for (const page of pages)
    pdf.addPage({ text: lines(page, change), content: page === 4 ? content : '' });
  return pdf.build();
};
const plain = book([1, 2, 3, 4, 5]);
show('The same file', plain, plain);
show('One word changed on page 3', plain, book([1, 2, 3, 4, 5], { change: ' changed' }));
show('A page put in', plain, book([1, 2, 9, 3, 4, 5]));
show('A page taken out', plain, book([1, 2, 4, 5]));
show('Two pages swapped', plain, book([1, 2, 4, 3, 5]));
show(
  'Only a drawing added',
  plain,
  book([1, 2, 3, 4, 5], { content: '1 0 0 rg 300 300 60 30 re f' }),
);
const contract = documents.find(({ about }) => about.startsWith('Contract'));
if (contract === undefined) throw new Error('No contract');
const edited = (from: string, to: string): TestDocument => ({
  ...contract,
  blocks: contract.blocks.map((block): Block =>
    block.type === 'text' ? { ...block, text: block.text.replace(from, to) } : block,
  ),
});
show('Arabic: a sum changed', drawDocument(contract), drawDocument(edited('350', '390')));
show(
  'Arabic: words added, so the lines break elsewhere',
  drawDocument(contract),
  drawDocument(edited('الشقة رقم 12', 'الشقة المفروشة بالكامل رقم 12')),
);
show(
  'The same text saved by another program',
  drawDocument(contract),
  new Uint8Array(
    openPdf(drawDocument(contract))
      .saveToBuffer('compress,garbage,sanitize')
      .asUint8Array()
      .slice(),
  ),
);
