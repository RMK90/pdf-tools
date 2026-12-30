import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import * as mupdf from 'mupdf';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import { DPI } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import { onPage } from '../../../packages/reading/src/index.ts';
import { poorScan } from './pictures.mjs';

/**
 * Latin words in Arabic pages that are read with Arabic alone: how many come out right, wrong as letters,
 * and wrong as a number, which must never be. The pages are made by Chromium in fonts of Windows and in free
 * fonts, clean and as a poor scan. All of the text is made up. See docs/tools/recognition.md, "Latin words".
 *
 *   node scripts/spikes/ocr/latin.mjs <folder> [--fonts=<folder of an npm install>] [--with=en] [--faults]
 *
 * The fonts: npm install --ignore-scripts @expo-google-fonts/{cairo,amiri,noto-naskh-arabic,tajawal,almarai}
 */
const PROCESSES = 4;
const option = (name) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const folder = path.resolve(process.argv[2] ?? '.');

const latin = [
  ...['Finance', 'Koha', 'WHO', 'Microsoft', 'Word', 'PDF', 'IBAN', 'UNESCO', 'ISO', 'Excel'],
  ...['Windows', 'IT', 'PhD', 'John Smith', 'Ahmed', 'al-Quds', 'Google', 'iPhone', 'Office'],
  ...['Bank', 'Islamic Bank', 'Dubai', 'Total', 'VAT', 'USD', 'EUR', 'kg', 'km', 'cm', 'pH', 'Dr.'],
  ...['Ltd', 'GmbH', 'S.A.', 'United Nations', 'Development', 'Sustainable', 'Budget', 'Report'],
  ...['Oil', 'Bill', 'Illinois', 'BOSS', 'SOS', 'LOL', 'Zoom', 'Section', 'Table', 'Internet'],
  ...['Java', 'Python', 'Linux', 'info@example.org', 'www.example.org', 'e-mail', 'Wi-Fi', 'FAO'],
  ...['Annex', 'Programme', 'A', 'B', 'vs', 'et al.', 'Ministry of Finance', 'Visa', 'Gmail'],
];
/** Latin letters beside digits. No other number may come out. */
const mixed = [
  ...['COVID-19', 'A76/4', 'H1N1', 'B2B', 'MP3', 'HTML5', 'SARS-CoV-2', 'WHA75.8', 'EB144', 'G20'],
  ...['A4', 'ISO 9001', 'CO2', 'Windows 11', 'user25@example.org', 'F16'],
];
const western = [
  '2014',
  '3,482',
  '15/06/2026',
  '12.5%',
  '48,000',
  '320',
  '2,455',
  '7',
  '1958',
  '95%',
];
const eastern = ['٢٠١٤', '٣٤٨٢', '١٥/٠٦/٢٠٢٦', '٢٧', '٤٨٠٠٠', '٣٢٠', '٦٩', '١٩٥٨', '٢١', '٦١٥٠'];

const carriers = [
  ['أعلنت الإدارة أن برنامج', 'سيبدأ في بداية العام المقبل'],
  ['وصل كتاب من مكتب', 'إلى قسم المحاسبة في المدينة'],
  ['استخدم الموظفون نظام', 'لتسجيل الزوار والكتب'],
  ['ورد اسم', 'في التقرير السنوي مرتين'],
  ['يمكن الاطلاع على', 'في الصفحة الأولى من الدليل'],
];
const fonts = [
  ...['Arial', 'Tahoma', 'Times New Roman', 'Traditional Arabic', 'Sakkal Majalla', 'Segoe UI'],
  ...['NotoNaskhArabic', 'Cairo', 'Amiri', 'Tajawal', 'Almarai'],
];
const isFree = (font) => fonts.indexOf(font) >= 6;
const states = ['clean', 'bad'];

if (process.argv[1] !== import.meta.filename) {
  // Another script asks for its pictures.
} else if (process.send !== undefined) await work(Number(process.argv.at(-1)));
else {
  mkdirSync(folder, { recursive: true });
  if (!existsSync(path.join(folder, `${fonts.length - 1}-1.json`))) await draw();
  await gather();
}

/** Two pages for each font, one with 0 to 9 and one with ٠ to ٩. */
async function draw() {
  const packages = path.join(
    path.resolve(option('fonts') ?? '.'),
    'node_modules/@expo-google-fonts',
  );
  const faces = fonts.filter(isFree).map((font) => {
    const own = path.join(packages, font.replaceAll(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase());
    const file = readdirSync(path.join(own, '400Regular')).find((one) => one.endsWith('.ttf'));
    const data = readFileSync(path.join(own, '400Regular', file)).toString('base64');
    return `@font-face { font-family: '${font}'; src: url(data:font/ttf;base64,${data}) }`;
  });
  const browser = await chromium.launch({ channel: 'chromium' });
  const page = await browser.newPage({
    viewport: { width: 794, height: 1123 },
    deviceScaleFactor: DPI / 96,
  });
  for (const [at, font] of fonts.entries())
    for (const [kind, numbers] of [western, eastern].entries()) {
      const items = [...latin, ...mixed, ...numbers];
      // Half of the words on each page, others with every font, so that all stand in most fonts.
      const own = items.filter(
        (_, index) => (index + at) % 2 === kind || index >= latin.length + 16,
      );
      const all = own.map((item, index) => {
        const [before, after] = carriers[(index + at) % carriers.length];
        // At the start, in the middle and at the end of a line.
        const place = (index + at) % 5;
        return place === 3 ? [item, after] : place === 4 ? [before, item] : [before, item, after];
      });
      const rows = Array.from({ length: Math.ceil(all.length / 2) }, (_, row) =>
        all.slice(2 * row, 2 * row + 2),
      );
      await page.setContent(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>${faces.join('')}
        body { font: 10.5pt '${font}'; line-height: 1.75; margin: 40px 50px; background: white } p { margin: 0 }
        </style>${rows.map((row) => `<p>${row.map((parts) => parts.map((part) => (carriers.flat().includes(part) ? part : `<bdi><b style="font-weight:inherit">${part}</b></bdi>`)).join(' ')).join('، ')}</p>`).join('')}`);
      await page.evaluate(() => document.fonts.ready);
      const words = await page.evaluate(() =>
        Array.from(document.querySelectorAll('b'), (one) => {
          const boxes = Array.from(one.getClientRects(), ({ left, top, right, bottom }) =>
            [left, top, right, bottom].map((side) => side * 0.75),
          );
          return { text: one.textContent, boxes };
        }),
      );
      writeFileSync(path.join(folder, `${at}-${kind}.png`), await page.screenshot());
      writeFileSync(path.join(folder, `${at}-${kind}.json`), JSON.stringify(words));
    }
  await browser.close();
}

export function drawn(file, state) {
  const picture = new mupdf.Image(readFileSync(file)).toPixmap();
  const [width, height] = [picture.getWidth(), picture.getHeight()];
  let grey = picture.convertToColorSpace(mupdf.ColorSpace.DeviceGray, false);
  const [stride, own] = [grey.getStride(), grey.getPixels()];
  if (state !== 'clean') {
    const data = new Float32Array(width * height);
    for (let y = 0; y < height; y++)
      data.set(own.subarray(y * stride, y * stride + width), y * width);
    const worse = poorScan({ width, height, data }, DPI).data;
    for (let y = 0; y < height; y++)
      own.set(worse.subarray(y * width, (y + 1) * width), y * stride);
    grey = new mupdf.Image(grey.asJPEG(50, false)).toPixmap();
  }
  const [step, parts, dots] = [grey.getStride(), grey.getNumberOfComponents(), grey.getPixels()];
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      pixels.fill(dots[y * step + x * parts], (y * width + x) * 4, (y * width + x) * 4 + 3);
  return { width, height, pixels };
}

async function work(part) {
  const beside = option('with');
  const engine = await nodeTesseract(beside === undefined ? ['ar'] : ['ar', beside]);
  let turn = 0;
  for (const at of fonts.keys())
    for (const kind of [0, 1])
      for (const state of states) {
        if (turn++ % PROCESSES !== part) continue;
        const name = path.join(folder, `${at}-${kind}`);
        const picture = drawn(`${name}.png`, state);
        const size = [(picture.width * 72) / DPI, (picture.height * 72) / DPI];
        const page = readPage(engine, { page: 0, size, drawn: picture }, 'ar');
        const read = page.lines.flatMap((line) =>
          line.words.map((word) => {
            const [x0, y0, x1, y1] = word.box;
            const [x, y] = onPage(page, [(x0 + x1) / 2, (y0 + y1) / 2]);
            // A poor scan lies crooked by 1.5 degrees, around its middle.
            const angle = state === 'clean' ? 0 : (-1.5 * Math.PI) / 180;
            const [across, down] = [x - size[0] / 2, y - size[1] / 2];
            return {
              text: word.text,
              isRtl: line.direction === 'rtl',
              x: size[0] / 2 + across * Math.cos(angle) - down * Math.sin(angle),
              y: size[1] / 2 + across * Math.sin(angle) + down * Math.cos(angle),
            };
          }),
        );
        const taken = new Set();
        for (const { text, boxes } of JSON.parse(readFileSync(`${name}.json`, 'utf8'))) {
          const there = read.filter(({ x, y }) =>
            boxes.some(([l, t, r, b]) => x > l - 1 && x < r + 1 && y > t && y < b),
          );
          for (const one of there) taken.add(one);
          process.send({
            font: fonts[at],
            state,
            digits: kind,
            wanted: text,
            said: there.map((one) => one.text).join(' '),
          });
        }
        // Everything else on the page is Arabic letters, so no digit may stand there.
        for (const one of read)
          if (!taken.has(one) && /\p{Nd}/u.test(one.text))
            process.send({ font: fonts[at], state, digits: kind, wanted: '', said: one.text });
        for (const one of read)
          if (!taken.has(one) && /[A-Za-z]/.test(one.text))
            process.send({ font: fonts[at], state, digits: kind, wanted: '-', said: one.text });
      }
}

async function gather() {
  const rows = [];
  await Promise.all(
    Array.from({ length: PROCESSES }, (_, part) => {
      const child = fork(import.meta.filename, [...process.argv.slice(2), String(part)]);
      child.on('message', (row) => rows.push(row));
      return new Promise((resolve, reject) => {
        child.on('exit', (code) =>
          code === 0 ? resolve() : reject(new Error(`Part ${part} failed`)),
        );
      });
    }),
  );
  const plain = (text) => text.replaceAll(/[\s\u060C،,.()]/g, '');
  const digitsOf = (text) => (text.match(/\p{Nd}+/gu) ?? []).join(' ');
  const table = {};
  const faults = [];
  for (const { font, state, wanted, said, digits } of rows) {
    const kind = mixed.includes(wanted)
      ? 'letters and digits'
      : latin.includes(wanted)
        ? 'words'
        : wanted === ''
          ? 'Arabic words'
          : wanted === '-'
            ? 'Arabic words'
            : wanted.match(/[٠-٩]/)
              ? 'numbers ٠-٩'
              : 'numbers 0-9';
    const isRight = wanted.length > 1 && plain(said) === plain(wanted);
    const isRightOne = wanted.length === 1 && plain(said) === wanted && wanted !== '-';
    const outcome =
      isRight || isRightOne
        ? 'right'
        : said === ''
          ? 'missing'
          : wanted === '-'
            ? 'as letters'
            : // Any digit that does not stand there.
              digitsOf(said) !== '' && !` ${digitsOf(wanted)} `.includes(` ${digitsOf(said)} `)
              ? 'as a number'
              : 'as letters';
    const key = `${kind}, ${state}`;
    table[key] ??= { right: 0, 'as letters': 0, missing: 0, 'as a number': 0 };
    table[key][outcome]++;
    if (outcome !== 'right')
      faults.push(`${outcome} | ${font}, ${state}, ${digits} | ${wanted} | ${said}`);
  }
  console.table(Object.fromEntries(Object.entries(table).sort()));
  if (process.argv.includes('--faults')) console.log(faults.sort().join('\n'));
}
