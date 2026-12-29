import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';
import * as mupdf from 'mupdf';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker, OEM } from 'tesseract.js';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';
import { asSeen } from './layer.ts';
import { madeText } from './made.mjs';
import { pages, pictures, results, spike } from './pages.mjs';
import { scorePage, tidy } from './score.ts';

/**
 * The text layer: unseen text over the picture of a page, written in several ways with MuPDF, and what
 * readers of PDF files make of it. The words and their places are those that the engine found, so the
 * question is only whether they come out again. Beside it, the PDF that Tesseract writes itself.
 *
 *   node scripts/spikes/ocr/layers.mjs [--page=made2,WHA76,...]   "line" is one known line
 */
const DPI = 200;
const keys = process.argv
  .find((one) => one.startsWith('--page='))
  ?.slice(7)
  .split(',') ?? ['made2', 'WHA76', 'ca9692ar', 'M-618', 'csf'];
const folder = path.join(spike, 'layers');
mkdirSync(folder, { recursive: true });

/** A font of one empty sign, half as wide as it is high, which stands for every letter there is. */
function emptyFont() {
  const table = (...numbers) => {
    const bytes = Buffer.alloc(numbers.length * 2);
    numbers.forEach((number, at) => bytes.writeUInt16BE(number & 0xffff, at * 2));
    return bytes;
  };
  const tables = {
    cmap: table(0, 1, 3, 1, 0, 12, 4, 24, 0, 2, 0, 0, 0, 0xffff, 0, 0xffff, 1, 0),
    glyf: Buffer.alloc(4),
    head: table(
      1,
      0,
      1,
      0,
      0,
      0,
      0x5f0f,
      0x3cf5,
      0,
      1000,
      ...Array(8).fill(0),
      0,
      0,
      500,
      1000,
      0,
      8,
      2,
      0,
      0,
    ),
    hhea: table(1, 0, 1000, 0, 0, 500, 0, 0, 500, 1, 0, 0, 0, 0, 0, 0, 0, 1),
    hmtx: table(500, 0),
    loca: table(0, 0),
    maxp: table(1, 0, 1, ...Array(13).fill(0)),
  };
  const names = Object.keys(tables);
  const head = Buffer.alloc(12 + names.length * 16);
  head.writeUInt32BE(0x00010000, 0);
  head.writeUInt16BE(names.length, 4);
  let offset = head.length;
  const bodies = names.map((name, at) => {
    const body = tables[name];
    const padded = Buffer.concat([body, Buffer.alloc((4 - (body.length % 4)) % 4)]);
    head.write(name, 12 + at * 16, 'latin1');
    head.writeUInt32BE(offset, 12 + at * 16 + 8);
    head.writeUInt32BE(body.length, 12 + at * 16 + 12);
    offset += padded.length;
    return padded;
  });
  return Buffer.concat([head, ...bodies]);
}

const hex = (text) =>
  Array.from({ length: text.length }, (_, at) =>
    text.charCodeAt(at).toString(16).padStart(4, '0'),
  ).join('');
const at = (number) => String(Math.round(number * 1000) / 1000);
const isArabic = (text) => /\p{Script=Arabic}/u.test(text);

/** Letters of a word at its box: the width is made to fit. */
function show(letters, [x0, y0, x1, y1], extra = '') {
  const size = y1 - y0;
  const fit = (100 * (x1 - x0)) / (letters.length * 0.5 * size);
  return `${at(size)} 0 0 ${at(size)} ${at(x0)} ${at(y0)} Tm ${at(fit)} Tz <${hex(letters)}> Tj ${extra}\n`;
}

/** Each way gets a line: its words as they are read, with boxes in points from the bottom left. */
const byPlace = (line) => [...line].sort((a, b) => a.box[0] - b.box[0]);
const gapAfter = (word, next) => [
  word.box[2],
  word.box[1],
  Math.max(next.box[0], word.box[2] + 0.5),
  word.box[3],
];
function even(line) {
  const bottom = Math.min(...line.map(({ box }) => box[1]));
  const top = Math.max(...line.map(({ box }) => box[3]));
  return line.map(({ text, box }) => ({ text, box: [box[0], bottom, box[2], top] }));
}

const ways = {
  /** The whole line from the left, spaces too. */
  seen: (line) =>
    byPlace(line)
      .map((word, index, all) => {
        const next = all[index + 1];
        return show(asSeen(word.text), word.box) + (next ? show(' ', gapAfter(word, next)) : '');
      })
      .join(''),
  /** The same, with one height and one baseline for all words of a line. */
  'seen, one height': (line) => ways.seen(even(line)),
  /** The same, and each space belongs to the word on its left. */
  'seen, one height, space with word': (line) => {
    const words = byPlace(even(line));
    return words
      .map(({ text, box: [x0, y0, x1, y1] }, index) => {
        const next = words[index + 1]?.box[0];
        return next === undefined
          ? show(asSeen(text), [x0, y0, x1, y1])
          : show(`${asSeen(text)} `, [x0, y0, Math.max(next, x1), y1]);
      })
      .join('');
  },
  /** The first word of an Arabic line comes first, as it is read. Letters from the left as before. */
  'seen, first word first': (line) =>
    even(line)
      .map(({ text, box }, index, all) => {
        const next = all[index + 1]?.box;
        if (next === undefined) return show(asSeen(text), box);
        const isLeft = next[0] < box[0];
        const gap = isLeft ? [next[2], box[0]] : [box[2], next[0]];
        const space = [gap[0], box[1], Math.max(gap[1], gap[0] + 0.5), box[3]];
        return show(asSeen(text), box) + show(' ', space);
      })
      .join(''),
  /** As it is typed: what a program writes that knows nothing of Arabic. */
  typed: (line) => line.map(({ text, box }) => show(`${text} `, box)).join(''),
  /** As it is typed, and each letter at its place from the right. */
  'typed, letters placed': (line) =>
    line
      .map(({ text, box: [x0, y0, x1, y1] }) => {
        const shown = Array.from(asSeen(text));
        const step = (x1 - x0) / shown.length;
        const isTurned = asSeen(text) !== text;
        // Where each letter stands, found from what is seen. Letters that occur twice take turns.
        const free = shown.map((letter, index) => ({ letter, index }));
        if (isTurned) free.reverse();
        return Array.from(text)
          .map((letter) => {
            const [{ index }] = free.splice(
              free.findIndex((one) => one.letter === letter),
              1,
            );
            return show(letter, [x0 + index * step, y0, x0 + (index + 1) * step, y1]);
          })
          .join('');
      })
      .join(''),
  /** The first way, with a label that says how the line is typed. */
  'seen, with a label': (line) =>
    `/Span <</ActualText <feff${hex(line.map(({ text }) => text).join(' '))}>>> BDC\n${ways.seen(line)}EMC\n`,
};

function write(key, lines, way) {
  const document = new mupdf.PDFDocument();
  const picture = new mupdf.Image(readFileSync(path.join(pictures, `${key}-${DPI}-clean.png`)));
  const [width, height] = [picture.getWidth(), picture.getHeight()].map(
    (dots) => (dots * 72) / DPI,
  );
  const file = document.addStream(emptyFont(), {});
  const everything = document.addStream(Buffer.from(Array(65536).fill([0, 0]).flat()), {});
  const table = document.addStream(
    '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def ' +
      '1 begincodespacerange <0000> <ffff> endcodespacerange ' +
      `100 beginbfrange ${Array.from({ length: 100 }, (_, at) => at.toString(16).padStart(2, '0'))
        .map((high) => `<${high}00> <${high}ff> <${high}00>`)
        .join(' ')} endbfrange ` +
      `100 beginbfrange ${Array.from({ length: 100 }, (_, at) =>
        (at + 100).toString(16).padStart(2, '0'),
      )
        .map((high) => `<${high}00> <${high}ff> <${high}00>`)
        .join(' ')} endbfrange ` +
      `56 beginbfrange ${Array.from({ length: 56 }, (_, at) => (at + 200).toString(16))
        .map((high) => `<${high}00> <${high}ff> <${high}00>`)
        .join(' ')} endbfrange endcmap end end`,
    {},
  );
  const font = document.addObject({
    Type: 'Font',
    Subtype: 'Type0',
    BaseFont: 'Unseen',
    Encoding: 'Identity-H',
    ToUnicode: table,
    DescendantFonts: [
      {
        Type: 'Font',
        Subtype: 'CIDFontType2',
        BaseFont: 'Unseen',
        CIDSystemInfo: {
          Registry: document.newString('Adobe'),
          Ordering: document.newString('Identity'),
          Supplement: 0,
        },
        CIDToGIDMap: everything,
        DW: 500,
        FontDescriptor: document.addObject({
          Type: 'FontDescriptor',
          FontName: 'Unseen',
          Flags: 4,
          FontBBox: [0, 0, 500, 1000],
          ItalicAngle: 0,
          Ascent: 1000,
          Descent: 0,
          CapHeight: 1000,
          StemV: 80,
          FontFile2: file,
        }),
      },
    ],
  });
  const text = lines
    .map((line) =>
      way(
        line.map(({ text: word, box: [x0, y0, x1, y1] }) => ({
          text: word,
          box: [x0, height - y1, x1, height - y0],
        })),
      ),
    )
    .join('');
  const page = document.addPage(
    [0, 0, width, height],
    0,
    { XObject: { P: document.addImage(picture) }, Font: { F: font } },
    `q ${at(width)} 0 0 ${at(height)} 0 0 cm /P Do Q\nBT 3 Tr /F 1 Tf\n${text}ET`,
  );
  document.insertPage(-1, page);
  return document.saveToBuffer('compress').asUint8Array().slice();
}

/**
 * PDFium as it is in Chromium: its viewer is asked to select everything and give it, as for copying. The
 * WebAssembly build of PDFium on npm orders the words of an Arabic line otherwise, and is of no use here.
 */
const browser = await chromium.launch({ channel: 'chromium' });
const ASK = `new Promise((resolve) => {
  const viewer = document.querySelector('embed');
  addEventListener('message', ({ data }) => {
    if (data.type === 'getSelectedTextReply') resolve(data.selectedText);
  });
  const ask = () => {
    viewer.postMessage({ type: 'selectAll' });
    setTimeout(() => viewer.postMessage({ type: 'getSelectedText' }), 500);
  };
  ask();
  setTimeout(ask, 2500);
  setTimeout(() => resolve('(no answer)'), 9000);
})`;
async function copied(bytes) {
  const server = createServer((request, response) => {
    const isPdf = request.url === '/a.pdf';
    response.setHeader('content-type', isPdf ? 'application/pdf' : 'text/html');
    response.end(
      isPdf ? bytes : '<embed src="/a.pdf" type="application/pdf" width="900" height="700">',
    );
  });
  await new Promise((resolve) => server.listen(0, resolve));
  const page = await browser.newPage();
  try {
    await page.goto(`http://localhost:${server.address().port}/`);
    await page.waitForTimeout(1500);
    return await page.evaluate(ASK);
  } finally {
    await page.close();
    server.close();
  }
}
const readers = {
  Chromium: copied,
  'pdf.js': async (bytes) => {
    const task = getDocument({ data: bytes.slice(), verbosity: 0 });
    const document = await task.promise;
    const { items } = await (await document.getPage(1)).getTextContent();
    await task.destroy();
    return items.map(({ str, hasEOL }) => str + (hasEOL ? '\n' : '')).join('');
  },
  'pdf-to-text': (bytes) => {
    const document = mupdf.Document.openDocument(bytes, 'application/pdf');
    const [words = []] = wordsOf(document, () => undefined);
    return words.map(({ text, startsLine }) => `${startsLine ? '\n' : ' '}${text}`).join('');
  },
  Xpdf: (_, file) => execFileSync('pdftotext', ['-enc', 'UTF-8', file, '-'], { encoding: 'utf8' }),
};

/** Two words side by side, as somebody searches for them. */
function pairsFound(lines, text) {
  const pairs = lines.flatMap((line) => {
    const words = tidy(line).split(' ').filter(Boolean);
    return words.slice(1).map((word, index) => `${words[index]} ${word}`);
  });
  const all = ` ${tidy(text)} `;
  return { pairs: pairs.length, found: pairs.filter((pair) => all.includes(` ${pair} `)).length };
}

const totals = new Map();
async function measure(key, name, bytes, lines) {
  const file = path.join(folder, `${key}-${name.replaceAll(/\W+/g, '-')}.pdf`);
  writeFileSync(file, bytes);
  for (const [reader, read] of Object.entries(readers)) {
    const text = await read(bytes, file);
    writeFileSync(`${file}.${reader}.txt`, text);
    const { words, wordsMissing, numbers, numbersMissing } = scorePage(lines, text);
    const one = { words, wordsMissing, numbers, numbersMissing, ...pairsFound(lines, text) };
    // Left to right and right to left are counted apart.
    const kind = isArabic(lines.join('')) ? 'Arabic' : 'English';
    const sum = totals.get(`${kind} | ${name} | ${reader}`) ?? {};
    for (const [what, value] of Object.entries(one)) sum[what] = (sum[what] ?? 0) + value;
    totals.set(`${kind} | ${name} | ${reader}`, sum);
  }
}

/** What the engine read on a page, line by line, with places in points. */
function wordsRead(key) {
  const file = path.join(results, 'standard', `${key}-${DPI}-clean.json`);
  return JSON.parse(readFileSync(file, 'utf8')).lines.map(({ words }) =>
    words
      .filter(({ text }) => text.trim() !== '')
      .map(({ text, box }) => ({
        text: text.replaceAll(/[\u200B-\u200F\u202A-\u202E]/g, ''),
        box: box.map((dots) => (dots * 72) / DPI),
      })),
  );
}

/** One line whose words and places are known, so that no error of the engine is in it. */
const LINE = 'افتتحت مكتبة Koha يوم 15/01/2014 وزارها 3,482 شخصا في عام 2014 وحده';
async function knownLine() {
  const page = await browser.newPage({
    viewport: { width: 560, height: 70 },
    deviceScaleFactor: DPI / 72,
  });
  const words = LINE.split(' ').map((word) => `<span>${word}</span>`);
  await page.setContent(
    `<body dir="rtl" style="font:16px Arial;margin:20px;white-space:nowrap">${words.join(' ')}</body>`,
  );
  await page.screenshot({ path: path.join(pictures, `line-${DPI}-clean.png`) });
  const line = await page.evaluate(() =>
    [...document.querySelectorAll('span')].map((word) => {
      const { left, top, right, bottom } = word.getBoundingClientRect();
      return { text: word.textContent, box: [left, top, right, bottom] };
    }),
  );
  await page.close();
  return [line];
}

for (const key of keys) {
  const page = pages.find((one) => one.key === key) ?? {};
  const picture = path.join(pictures, `${key}-${DPI}-clean.png`);
  const lines = key === 'line' ? await knownLine() : wordsRead(key);
  const said = lines.map((line) => line.map(({ text }) => text).join(' '));
  for (const [name, way] of Object.entries(ways))
    await measure(key, name, write(key, lines, way), said);
  if (key === 'line') continue;
  const own = path.join(folder, `${key}-tesseract.pdf`);
  if (!existsSync(own)) {
    const worker = await createWorker(page.lang, OEM.LSTM_ONLY, {
      langPath: path.join(spike, 'tessdata/standard'),
      gzip: false,
      cacheMethod: 'none',
    });
    await worker.setParameters({ tessedit_pageseg_mode: '3', user_defined_dpi: String(DPI) });
    const { data } = await worker.recognize(picture, {}, { pdf: true });
    writeFileSync(own, Buffer.from(data.pdf));
    await worker.terminate();
  }
  if (page.set === 'made')
    await measure(key, 'the file itself', new Uint8Array(readFileSync(page.file)), madeText);
  await measure(key, 'tesseract', new Uint8Array(readFileSync(own)), said);
}

await browser.close();

const share = (part, all) => (all ? `${((100 * part) / all).toFixed(1)}` : '-');
console.log('| Text | Written | Reader | Words right | Numbers right | Two words found |');
console.log('| --- | --- | --- | --- | --- | --- |');
for (const [name, sum] of totals)
  console.log(
    `| ${name} | ${share(sum.words - sum.wordsMissing, sum.words)} | ${share(sum.numbers - sum.numbersMissing, sum.numbers)} | ${share(sum.found, sum.pairs)} |`,
  );
