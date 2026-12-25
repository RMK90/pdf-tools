import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import * as mupdf from 'mupdf';
import { arabicLines, generateArabicPdf } from '../../../fixtures/arabic.ts';
import { collect } from '../../../fixtures/pdf.ts';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';
import { countErrors, type ErrorCounts } from '../../arabic/cer.ts';
import { documents, truthOf, type TestDocument } from '../../competitor/documents.ts';
import { drawDocument } from '../../competitor/draw.ts';
import { readText } from './text.ts';

const digital = documents.filter(({ scan }) => scan === undefined);
const everyLine = arabicLines.map(({ source }) => source).join('\n');
const browser = await chromium.launch();

async function print(
  { blocks, direction }: Pick<TestDocument, 'blocks' | 'direction'>,
  font: string,
  family = 'Own,"Noto Sans",Arial',
): Promise<Uint8Array> {
  const dir = (text: string) => (/^[^A-Za-z]*\p{Script=Arabic}/u.test(text) ? 'rtl' : 'ltr');
  const body = blocks
    .map((block) => {
      if (block.type === 'heading') return `<h2 dir="${dir(block.text)}">${block.text}</h2>`;
      if (block.type === 'text') return `<p dir="${dir(block.text)}">${block.text}</p>`;
      if (block.type === 'table')
        return `<table>${block.rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</table>`;
      return `<div class="c">${block.columns.map((own) => `<div>${own.map((text) => `<p>${text}</p>`).join('')}</div>`).join('')}</div>`;
    })
    .join('');
  const page = await browser.newPage();
  await page.setContent(
    `<html dir="${direction}"><style>@font-face{font-family:Own;src:url(data:font/ttf;base64,${font})}
     body{font:13pt ${family}}.c{display:flex;gap:32px}.c div{flex:1}td{border:1px solid;padding:6px 12px;width:25%}table{width:100%}</style>${body}</html>`,
  );
  await page.evaluate('document.fonts.ready');
  const file = new Uint8Array(await page.pdf({ format: 'A4' }));
  await page.close();
  return file;
}

const vazirmatn = readFileSync(fontFiles.arabic).toString('base64');
const kinds: [string, () => Promise<[string, string, Uint8Array][]>][] = [
  [
    'our own files',
    () =>
      Promise.resolve(
        digital.map((own): [string, string, Uint8Array] => [
          `${own.kind}: ${own.about}`,
          truthOf(own),
          drawDocument(own),
        ]),
      ),
  ],
  [
    'printed by Chromium',
    async () =>
      Promise.all(
        digital.map(async (own): Promise<[string, string, Uint8Array]> => [
          `${own.kind}: ${own.about}`,
          truthOf(own),
          await print(own, vazirmatn),
        ]),
      ),
  ],
  [
    'old software',
    () =>
      Promise.resolve(
        (['letters', 'presentation'] as const).map((kind): [string, string, Uint8Array] => [
          `glyphs as ${kind}`,
          everyLine,
          collect(generateArabicPdf(arabicLines, kind)),
        ]),
      ),
  ],
];

/**
 * Written after the rules were finished. The first run had 2.7% wrong letters and 9.7% wrong words, and showed
 * one fault, the Arabic decimal sign. That was then corrected, so the numbers of today are a little too good.
 */
const unseen: Pick<TestDocument, 'blocks' | 'direction'>[] = [
  {
    direction: 'rtl',
    blocks: [
      { type: 'heading', text: 'محضر الجلسة رقم 7 لعام 2026' },
      {
        type: 'text',
        text: 'اجتمعت اللجنة يوم 12/02/2026 عند الساعة 10:45 صباحًا، وحضر 9 أعضاء من أصل 11، وغاب السيد Karim Haddad بسبب السفر.',
      },
      {
        type: 'text',
        text: 'وافقت اللجنة على شراء 3 أجهزة من نوع ThinkPad X1 بسعر 1,199.99 دولار للجهاز، أي بخصم 15% (نحو 540 دولارًا).',
      },
      {
        type: 'text',
        text: 'للتواصل: office@example.org أو الهاتف 06-555-0199، والملف محفوظ باسم report_v2.pdf على الخادم.',
      },
    ],
  },
  {
    direction: 'rtl',
    blocks: [
      { type: 'heading', text: 'وصفة خبز الزعتر' },
      {
        type: 'text',
        text: 'اخلط ٥٠٠ غرام من الطحين مع ٧ غرامات من الخميرة، ثم أضف ٣٢٠ مليلترًا من الماء الدافئ. اترك العجين يرتاح ٤٥ دقيقة؛ لا أكثر!',
      },
      {
        type: 'text',
        text: 'الأفضل ألا تفتح الفرن خلال أول ١٠ دقائق، لأن الهواء البارد يُفسد القشرة.',
      },
      {
        type: 'table',
        rows: [
          ['المادة', 'الكمية', 'السعر'],
          ['طحين', '٥٠٠ غ', '١٫٢٥'],
          ['زيت زيتون', '٦٠ مل', '٢٫٤٠'],
          ['زعتر', '٣٠ غ', '٠٫٨٠'],
        ],
      },
    ],
  },
  {
    direction: 'ltr',
    blocks: [
      { type: 'heading', text: 'Travel notes: Aqaba and Wadi Rum' },
      {
        type: 'text',
        text: 'The sign at the gate said أهلًا وسهلًا in red, and below it the price: 25 dinars for two people (children free).',
      },
      {
        type: 'text',
        text: 'Our guide, called سالم by everyone, had driven the same 4x4 since 1998. The office of the file (first floor) opens at 9:30.',
      },
      {
        type: 'table',
        rows: [
          ['Place', 'الاسم', 'Km'],
          ['Aqaba', 'العقبة', '330'],
          ['Wadi Rum', 'وادي رم', '320'],
        ],
      },
    ],
  },
];
const families = ['Arial', 'Tahoma', 'Times New Roman', 'Segoe UI'];
kinds.push([
  'text and fonts the rules had never seen',
  async () => {
    const all: [string, string, Uint8Array][] = [];
    for (const family of families)
      for (const [at, own] of unseen.entries())
        all.push([
          `${family}: text ${String(at + 1)}`,
          truthOf(own),
          await print(own, '', `"${family}"`),
        ]);
    return all;
  },
]);
const rate = (
  all: (ErrorCounts | undefined)[],
  errors: 'characterErrors' | 'wordErrors',
  of: 'characters' | 'words',
) =>
  `${((100 * all.reduce((sum, own) => sum + (own?.[errors] ?? 0), 0)) / all.reduce((sum, own) => sum + (own?.[of] ?? 0), 0)).toFixed(1)}%`;
const wanted = process.argv[2];
for (const [name, make] of kinds) {
  console.log(
    `\n### ${name}\n\n| Document | Engine: letters | words | Rules: letters | words |\n| --- | --- | --- | --- | --- |`,
  );
  const rows: [ErrorCounts | undefined, ErrorCounts | undefined][] = [];
  for (const [title, truth, bytes] of await make()) {
    const page = mupdf.Document.openDocument(bytes, 'application/pdf').loadPage(0);
    const engine = countErrors(truth, page.toStructuredText('').asText());
    const text = readText(page);
    const rules = countErrors(truth, text);
    rows.push([engine, rules]);
    console.log(
      `| ${title} | ${rate([engine], 'characterErrors', 'characters')} | ${rate([engine], 'wordErrors', 'words')} | ${rate([rules], 'characterErrors', 'characters')} | ${rate([rules], 'wordErrors', 'words')} |`,
    );
    if (wanted === 'show' && (rules?.characterErrors ?? 0) > 0)
      console.log(`<<<\n${truth}\n===\n${text}\n>>>`);
  }
  const [engine, rules] = [rows.map(([own]) => own), rows.map(([, own]) => own)];
  console.log(
    `| **All** | ${rate(engine, 'characterErrors', 'characters')} | ${rate(engine, 'wordErrors', 'words')} | ${rate(rules, 'characterErrors', 'characters')} | ${rate(rules, 'wordErrors', 'words')} |`,
  );
}
await browser.close();
