import path from 'node:path';
import { look } from './look.mjs';
import { files } from './paths.mjs';

/**
 * Do two PDFs of the same file break lines and pages at the same places?
 * Usage: node scripts/spikes/office/compare.mjs <folder> <folder> [file ...], folders of "out"
 * A PDF that Word made can stand in a folder of its own, for example "word".
 */
const squeeze = (line) => line.normalize('NFKC').replace(/\s+/g, '');
const [a, b, ...names] = process.argv.slice(2);
for (const name of names.length > 0
  ? names
  : ['two-pages.docx', 'arabic.docx', 'hundred-pages.docx']) {
  const [one, two] = [a, b].map((folder) =>
    look(path.join(files, 'out', folder, `${name}.pdf`)).pages.map(({ lines }) =>
      lines.map(squeeze).filter(Boolean),
    ),
  );
  const count = Math.max(one.length, two.length);
  let begin = 0;
  for (let i = 0; i < count; i++) {
    // Without header and footer, which are on every page: the longest line apart from them decides.
    const body = (page) =>
      (page ?? []).filter((line) => !/^(Headerofthereport|Page\d+)$/.test(line));
    if (body(one[i])[0] !== undefined && body(one[i])[0] === body(two[i])[0]) begin += 1;
  }
  const linesOf = (pages) => pages.flat();
  const left = new Map();
  for (const line of linesOf(two)) left.set(line, (left.get(line) ?? 0) + 1);
  let same = 0;
  for (const line of linesOf(one)) {
    const there = left.get(line) ?? 0;
    if (there === 0) continue;
    left.set(line, there - 1);
    same += 1;
  }
  const text = [one, two].map((pages) =>
    [
      ...linesOf(pages)
        .filter((line) => !/^(Headerofthereport|Page\d+)$/.test(line))
        .join(''),
    ]
      .sort()
      .join(''),
  );
  console.log(
    `${name}: pages ${one.length} and ${two.length}; pages that begin alike ${begin}; lines alike ${same} of ${linesOf(one).length} (${linesOf(two).length}); same letters: ${text[0] === text[1]}`,
  );
}
