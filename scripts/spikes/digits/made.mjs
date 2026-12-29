import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { kept, pages } from './pages.mjs';

/**
 * Pages with many numbers in ٠ to ٩, drawn by Chromium in fonts of Windows that no reader of ours was made
 * from. Every word and its place is known. All of the text is made up, and the same in every run.
 *
 *   node scripts/spikes/digits/made.mjs
 */
const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let one = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  one = (one + Math.imul(one ^ (one >>> 7), 61 | one)) ^ one;
  return ((one ^ (one >>> 14)) >>> 0) / 4294967296;
};
const eastern = (text) => text.replaceAll(/\d/g, (digit) => String.fromCharCode(0x660 + +digit));

function sentences(seed) {
  const random = dice(seed);
  const whole = (from, to) => from + Math.floor(random() * (to - from + 1));
  const year = () => String(whole(1938, 2029));
  const big = () => `${whole(1, 999)}٬${String(whole(0, 999)).padStart(3, '0')}`;
  const share = () => `${whole(0, 99)}٫${whole(0, 9)}٪`;
  const date = () => `${year()}/${whole(1, 12)}/${whole(1, 28)}`;
  const one = [
    () => `افتتحت المكتبة يوم ${date()} وزارها ${big()} شخصا في عام ${year()} وحده.`,
    () =>
      `المادة ${whole(1, 99)} من القانون رقم ${whole(1, 300)} لسنة ${year()} (الفقرة ${whole(1, 9)}).`,
    () => `بلغ عدد الكتب ${big()} كتاب، أي بزيادة نسبتها ${share()} على عام ${year()}.`,
    () => `تفتح القاعة من الساعة ${whole(6, 12)} حتى الساعة ${whole(13, 23)} في كل أيام الأسبوع.`,
    () => `شارك في الندوة بين عامي ${year()} و${year()} نحو ${whole(100, 9000)} قارئ.`,
    () => `رقم الهاتف ${whole(10, 99)}-${whole(100000, 999999)}، والرمز ${whole(100, 999)}.`,
    () => `وصل إلى المدينة ${whole(0, 9)} من الزوار، وهو أقل من هدف السنة.`,
    () => `أعمال الصيانة: ${whole(10, 99)}٫${whole(10, 99)} مليون دينار، منها ${share()} للبناء.`,
  ];
  const lines = Array.from({ length: 24 }, (_, at) => one[at % one.length]());
  const rows = Array.from({ length: 9 }, (_, at) => [
    `السنة ${1 + at}`,
    ...[year(), big(), String(whole(0, 99)), share()],
  ]);
  return { lines: lines.map(eastern), rows: rows.map((row) => row.map(eastern)) };
}

const browser = await chromium.launch({ channel: 'chromium' });
const page = await browser.newPage({
  viewport: { width: 794, height: 1123 },
  deviceScaleFactor: 200 / 96,
});
for (const [at, { font, id }] of pages.filter(({ key }) => key === 'made').entries()) {
  const { lines, rows } = sentences(100 + at);
  await page.setContent(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>
    body { font: 12pt '${font}'; line-height: 1.6; margin: 60px 80px; background: white }
    td { padding: 0 14px } p { margin: 0 0 3px }
  </style>${lines.map((line) => `<p>${line}</p>`).join('')}
  <table>${rows.map((row) => `<tr>${row.map((one) => `<td>${one}`).join('')}`).join('')}</table>`);
  const { isThere, words } = await page.evaluate((name) => {
    const words = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode())
      for (const match of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const { left, top, right, bottom } = range.getBoundingClientRect();
        words.push({ text: match[0], box: [left, top, right, bottom].map((one) => one * 0.75) });
      }
    return { isThere: document.fonts.check(`12px '${name}'`), words };
  }, font);
  const { width, height } = page.viewportSize();
  const folder = kept('made');
  writeFileSync(path.join(folder, `${id}.png`), await page.screenshot());
  const facts = { size: [width * 0.75, height * 0.75], words };
  writeFileSync(path.join(folder, `${id}.json`), JSON.stringify(facts));
  console.log(font, isThere ? '' : 'IS NOT INSTALLED', words.length, 'words');
}
await browser.close();
