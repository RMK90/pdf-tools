import { fork } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import { DPI } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';
import { recognisedProblems } from '../../../packages/reading/src/index.ts';
import { kept } from './kept.mjs';
import { chosen, main, openPage, references } from './pages.mjs';
import { photo, poorScan } from './pictures.mjs';
import { scorePage, tidy } from './score.ts';

/**
 * What the tool frame reads (docs/tools/recognition.md), on the pages of the study and on numbers whose text
 * and place are known. The first reading of every page is compared with what the second one of its numbers
 * makes of it. Needs the private folders of the main checkout, so it never runs in CI.
 *
 *   node scripts/spikes/ocr/reader.mjs [study|numbers] [--kept=<folder>] [--faults] [--pages]
 *
 * With a folder, what the engine said is kept there, and a second run after a change of the rules takes less
 * than a minute.
 */
const PROCESSES = 4;
const languages = { ara: 'ar', eng: 'en', spa: 'es' };

/**
 * Numbers in documents that have their own text. The rules were made on the "seen" pages alone; the others
 * begin after them. Of each, so many pages that hold at least eight numbers.
 */
const numbered = [
  {
    name: 'WHO constitution',
    file: /onstitution.*ar|ar.*onstitution/,
    isRepaired: true,
    seen: [0, 1, 3, 4, 9, 12, 13, 14, 15, 16],
  },
  {
    name: 'WHO A76/4',
    file: /A76-4-ar/,
    isRepaired: true,
    seen: [
      0, 1, 2, 3, 4, 5, 7, 9, 11, 14, 17, 19, 23, 28, 29, 30, 31, 33, 35, 37, 39, 41, 42, 45, 47,
      49, 52, 54, 57, 61,
    ],
    from: 62,
  },
  { name: 'FAO ca9692ar', file: /ca9692ar/, seen: [20, 25, 30, 41, 55], from: 60 },
  { name: 'FAO cb4474ar', file: /cb4474ar/, seen: [20, 25, 30, 41, 55], from: 60 },
];
const FRESH = 12;

const folder = process.argv.find((one) => one.startsWith('--kept='))?.slice(7);
const args = process.argv.slice(2).filter((one) => !one.startsWith('--'));
const wanted = args[0] ?? 'all';
if (process.send === undefined) await gather();
else await work(...args.slice(1).map(Number));

async function gather() {
  const rows = [];
  await Promise.all(
    Array.from({ length: PROCESSES }, (_, part) => {
      const child = fork(import.meta.filename, [
        wanted,
        String(part),
        ...process.argv.filter((one) => one.startsWith('--')),
      ]);
      child.on('message', (row) => rows.push(row));
      return new Promise((resolve, reject) => {
        child.on('exit', (code) =>
          code === 0 ? resolve() : reject(new Error(`Part ${part} failed`)),
        );
      });
    }),
  );
  const problems = rows.flatMap(({ problems }) => problems);
  console.log(
    `${rows.length} pages, problems with the contract: ${problems.length}`,
    problems.slice(0, 5),
  );
  const share = (part, all) => (all === 0 ? '-' : ((100 * part) / all).toFixed(1));
  const table = (kind, columns) => {
    const groups = Map.groupBy(
      rows.filter((row) => row.kind === kind),
      ({ group }) => group,
    );
    const of = (list, key) => list.reduce((sum, row) => sum + (row[key] ?? 0), 0);
    if (groups.size > 0)
      console.table(
        Object.fromEntries(
          [...groups].sort().map(([group, list]) => [group, columns((key) => of(list, key), list)]),
        ),
      );
  };
  table('study', (sum, { length }) => ({
    pages: length,
    'letters wrong %': share(sum('letterErrors'), sum('letters')),
    'words missing %': share(sum('wordsMissing'), sum('words')),
    'numbers missing %, once': share(sum('missingOnce'), sum('numbers')),
    'numbers missing %, twice': share(sum('numbersMissing'), sum('numbers')),
    'pages named as poor': sum('isPoor'),
  }));
  table('numbers', (sum, { length }) => ({
    pages: length,
    numbers: sum('numbers'),
    'right, read once': sum('once'),
    'right, read twice': sum('twice'),
    'wrong, read twice': sum('wrong'),
    'became right': sum('better'),
    'became wrong': sum('worse'),
  }));
  if (process.argv.includes('--pages'))
    for (const row of rows.filter(({ kind }) => kind === 'study'))
      console.log(row.id, row.group, `${row.wordsMissing}/${row.words}`, row.letterErrors);
  for (const fault of rows.flatMap(({ faults = [] }) => faults)) console.log(fault);
}

async function work(part) {
  const engines = new Map();
  const engineFor = async (language) => {
    if (!engines.has(language)) {
      const engine = await nodeTesseract([language]);
      const file = path.join(folder ?? '.', `reader-${wanted}-${part}-${language}.json`);
      engines.set(language, folder ? kept(engine, file) : { engine, save: () => undefined });
    }
    return engines.get(language).engine;
  };
  /** Both from one first reading, which takes most of the time. */
  const readBoth = async (page, language) => {
    const engine = await engineFor(language);
    const first = [];
    const read = (...values) => first.push(engine.read(...values)) && first.at(-1);
    const twice = readPage(
      {
        canReadNumbers: engine.canReadNumbers,
        hasOneLanguage: engine.hasOneLanguage,
        read,
        readNumber: (...values) => engine.readNumber(...values),
        readWords: (...values) => engine.readWords(...values),
      },
      page,
      language,
    );
    const again = first.values();
    const once = readPage(
      { canReadNumbers: false, read: () => again.next().value, readNumber: () => undefined },
      page,
      language,
    );
    const problems = [once, twice].flatMap((one) =>
      recognisedProblems({ languages: [language], pages: [one] }),
    );
    return { once, twice, problems };
  };
  const textOf = ({ lines }) =>
    lines.map(({ words }) => words.map(({ text }) => text).join(' ')).join('\n');

  if (wanted !== 'numbers')
    for (const { page, id, state } of chosen([`--dpi=${DPI}`]).filter(
      (_, at) => at % PROCESSES === part,
    )) {
      const size = sizeOf(openPage(page));
      const { once, twice, problems } = await readBoth(
        { page: 0, size, drawn: drawn(openPage(page), state) },
        languages[page.lang],
      );
      const { lines } = JSON.parse(readFileSync(path.join(references, `${page.key}.json`), 'utf8'));
      const [before, after] = [once, twice].map((one) => scorePage(lines, textOf(one)));
      process.send({
        kind: 'study',
        group: `${page.set} ${state}`,
        id,
        problems,
        ...after,
        missingOnce: before.numbersMissing,
        isPoor: Number(twice.unread > 0.25),
      });
    }

  if (wanted !== 'study') {
    let at = 0;
    for (const { name, file, isRepaired, seen, from } of numbered) {
      const document = await opened(file, isRepaired);
      const words = wordsOf(document, () => undefined);
      const numbersOn = (page) => (words[page] ?? []).filter(({ text }) => /[0-9٠-٩]/.test(text));
      const fresh =
        from === undefined
          ? []
          : words
              .map((_, page) => page)
              .filter((page) => page >= from && numbersOn(page).length >= 8)
              .slice(0, FRESH);
      for (const [group, pages] of [
        ['seen', seen],
        ['fresh', fresh],
      ])
        for (const page of pages) {
          if (at++ % PROCESSES !== part) continue;
          const loaded = document.loadPage(page);
          const size = sizeOf(loaded);
          const { once, twice, problems } = await readBoth(
            { page, size, drawn: drawn(loaded, 'clean') },
            'ar',
          );
          for (const [digits, are] of [
            ['0-9', /[0-9]/],
            ['٠-٩', /[٠-٩]/],
          ]) {
            const row = {
              kind: 'numbers',
              group: `${digits}, ${group}, ${name}`,
              problems: digits === '0-9' ? problems : [],
              numbers: 0,
              once: 0,
              twice: 0,
              better: 0,
              worse: 0,
              wrong: 0,
              faults: [],
            };
            for (const { text, box } of numbersOn(page).filter(({ text }) => are.test(text))) {
              const place = [
                box.x * size[0],
                box.y * size[1],
                (box.x + box.width) * size[0],
                (box.y + box.height) * size[1],
              ];
              const [first, second] = [once, twice].map((one) => textAt(one, place));
              const [a, b] = [first, second].map((one) => one === key(text));
              row.numbers++;
              row.once += a;
              row.twice += b;
              // Another number stands there, which is worse than none.
              row.wrong += !b && /\d/.test(second);
              if (!b && process.argv.includes('--faults'))
                row.faults.push(`${name} ${page + 1}: ${key(text)} => ${second} (${first})`);
              row.better += !a && b;
              row.worse += a && !b;
            }
            if (row.numbers > 0) process.send(row);
          }
        }
    }
  }
  for (const { save } of engines.values()) save();
}

function sizeOf(page) {
  const [left, top, right, bottom] = page.getBounds();
  return [right - left, bottom - top];
}
function key(text) {
  return tidy(text).replaceAll(' ', '');
}

/** The words that lie mostly over a place. These pages are straight, so their boxes are too. */
function textAt({ lines }, [left, top, right, bottom]) {
  const isThere = ({ box: [l, t, r, b] }) => {
    const [wide, high] = [
      Math.min(r, right) - Math.max(l, left),
      Math.min(b, bottom) - Math.max(t, top),
    ];
    const smaller = Math.min((r - l) * (b - t), (right - left) * (bottom - top));
    return wide > 0 && high > 0 && (wide * high) / smaller > 0.5;
  };
  return key(lines.flatMap(({ words }) => words.filter(isThere).map(({ text }) => text)).join(' '));
}

/** A public file, with the Arabic letters repaired where the file has them wrong. */
async function opened(name, isRepaired = false) {
  const folder = path.join(main, 'public-files');
  const file = readdirSync(folder).find((one) => name.test(one));
  const bytes = new Uint8Array(readFileSync(path.join(folder, file)));
  if (isRepaired) {
    const engine = createMupdfEngine();
    const result = engine.repairArabic(engine.open(bytesSource(bytes)));
    if (result.file === undefined) throw new Error(`${file} was not repaired: ${result.outcome}`);
    return mupdf.Document.openDocument(await result.file.arrayBuffer(), 'application/pdf');
  }
  return mupdf.Document.openDocument(bytes, 'application/pdf');
}

/** As the study draws it: clean, or grey, made worse and packed as a JPG. */
function drawn(page, state) {
  const isClean = state === 'clean';
  const space = isClean ? mupdf.ColorSpace.DeviceRGB : mupdf.ColorSpace.DeviceGray;
  let pixmap = page.toPixmap(mupdf.Matrix.scale(DPI / 72, DPI / 72), space, false);
  const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
  if (!isClean) {
    const stride = pixmap.getStride();
    const pixels = pixmap.getPixels();
    const data = new Float32Array(width * height);
    for (let y = 0; y < height; y++)
      data.set(pixels.subarray(y * stride, y * stride + width), y * width);
    const worse = (state === 'bad' ? poorScan : photo)({ width, height, data }, DPI).data;
    for (let y = 0; y < height; y++)
      pixels.set(worse.subarray(y * width, (y + 1) * width), y * stride);
    pixmap = new mupdf.Image(pixmap.asJPEG(50, false))
      .toPixmap()
      .convertToColorSpace(mupdf.ColorSpace.DeviceRGB, false);
  }
  const [stride, from] = [pixmap.getStride(), pixmap.getPixels()];
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let colour = 0; colour < 3; colour++)
        pixels[(y * width + x) * 4 + colour] = from[y * stride + x * 3 + colour];
  pixmap.destroy();
  return { width, height, pixels };
}
