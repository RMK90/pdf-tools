import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ourFonts, pictureOf } from '../builder/pages.ts';
import { formFile } from './form.ts';
import { answers, forms, typedDates } from './forms.ts';

/** Writes the made forms and a picture of each: node scripts/spikes/forms/make.ts <folder> */
const folder = process.argv[2];
if (folder === undefined) throw new Error('Name a folder');
mkdirSync(folder, { recursive: true });
const fonts = ourFonts();
for (const [name, { pages, rtl = false }] of Object.entries(forms)) {
  const file = formFile(pages, fonts, { rtl });
  writeFileSync(path.join(folder, `${name}.pdf`), file);
  writeFileSync(path.join(folder, `${name}.png`), pictureOf(file, 0));
  console.log(
    `${name}: ${String(pages[0]?.fields.length)} fields, ${String(Math.round(file.length / 1024))} KB`,
  );
}

/** What in-desktop-reader.ps1 types and reads back. Set through Acrobat's own interface for scripts, not with keys. */
const typed = (name: string) => {
  const words = forms[name]?.pages[0]?.fields ?? [];
  const nameOf = (id: string) => words.find((field) => field.id === id)?.name ?? id;
  const pairs: readonly (readonly [string, string])[] = name.startsWith('kinds')
    ? [
        ['name', name.endsWith('ar') ? answers.arabic : answers.latin],
        ['own', answers.arabic],
        ['address', answers.lines.replace('\n', '\r')],
        ['postcode', answers.postcode],
        ['birth', answers.birth],
        ['amount', answers.amount],
        ['pin', answers.pin],
        ['agree', 'Yes'],
        ['size', 'M'],
        [
          'country',
          words.flatMap((field) =>
            field.id === 'country' && field.kind === 'choice' ? field.options : [],
          )[1] ?? '',
        ],
      ]
    : name === 'sums'
      ? [
          ['quantity1', '2'],
          ['price1', '10.50'],
          ['quantity2', '1'],
          ['price2', '99.99'],
          ['quantity3', '3'],
          ['price3', '0.1'],
        ]
      : name === 'dates'
        ? Object.entries(typedDates)
        : [];
  return pairs.map(([id, value]) => ({ name: nameOf(id), value }));
};
const plan = Object.entries(forms).map(([name, { pages }]) => ({
  name,
  keys: name.startsWith('order') ? 6 : 0,
  values: typed(name),
  names: (pages[0]?.fields ?? []).map((field) => field.name),
}));
writeFileSync(path.join(folder, '../plan.json'), JSON.stringify(plan, undefined, 1));
