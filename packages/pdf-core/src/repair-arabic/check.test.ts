import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { brokenArabicPdf, brokenKind, opened } from '../../../../fixtures/broken-arabic.ts';
import {
  everyEntryHasSource,
  everyGoneLabelIsInTable,
  looksAsBefore,
  onlyTablesDiffer,
} from './check.ts';
import { planRepair, repeatsIn, writeTables, type FontPlan } from './plan.ts';
import { forgetRepeats } from './repeats.ts';
import { writeTable } from './table.ts';

/** A repaired document, changed once more by a fault that a repair must not have. */
function faulty(
  name: string,
  fault: (document: mupdf.PDFDocument, font: mupdf.PDFObject, plan: FontPlan) => void,
) {
  const bytes = brokenArabicPdf(brokenKind(name));
  const document = opened(bytes);
  const { fonts } = planRepair(mupdf, document, () => undefined);
  const [plan] = fonts;
  if (plan === undefined) throw new Error('Nothing to repair');
  writeTables(document, fonts, ({ after, size }) => writeTable(after, size));
  fault(document, document.newIndirect(plan.font), plan);
  const saved = document.saveToBuffer('garbage').asUint8Array().slice();
  return [opened(bytes), opened(saved), fonts] as const;
}

const answers = (...[name, fault]: Parameters<typeof faulty>) => {
  const [before, after, fonts] = faulty(name, fault);
  return {
    looks: looksAsBefore(mupdf, before, after, fonts, () => undefined),
    source: everyEntryHasSource(mupdf, before, after, fonts),
    only: onlyTablesDiffer(before, after, fonts),
  };
};
const right = { looks: true, source: true, only: true };
/** Writes the new table with another word for one sign. */
const saying =
  (letters: string, from: string) =>
  (...[, font, plan]: Parameters<Parameters<typeof faulty>[1]>) => {
    const table = new Map(plan.after);
    const [code = 0] = [...table].find(([, own]) => own.normalize('NFKC') === from) ?? [];
    table.set(code, letters);
    font.get('ToUnicode').writeStream(writeTable(table, plan.size));
  };

describe('the check of labels that are gone', () => {
  const made = () => brokenArabicPdf(brokenKind('printed'));
  const contentOf = (document: mupdf.PDFDocument) => document.findPage(0).get('Contents');
  /** The made file, changed before the repair and after it. */
  const answersFor = (
    first: (content: string) => string,
    second: (content: string) => string,
    from = first(contentOf(opened(made())).readStream().asString()),
  ) => {
    const start = opened(made());
    contentOf(start).writeStream(from);
    const bytes = start.saveToBuffer('').asUint8Array().slice();
    const document = opened(bytes);
    const { fonts, streams } = planRepair(mupdf, document, () => undefined);
    writeTables(document, fonts, ({ after, size }) => writeTable(after, size));
    forgetRepeats(document, [0], streams, repeatsIn(fonts));
    const content = contentOf(document);
    content.writeStream(second(content.readStream().asString()));
    const after = () => opened(document.saveToBuffer('garbage').asUint8Array().slice());
    return {
      source: everyGoneLabelIsInTable(opened(bytes), after(), fonts, streams),
      only: onlyTablesDiffer(opened(bytes), after(), fonts, streams),
    };
  };
  const same = (content: string) => content;

  test('passes a right one', () => {
    expect(answersFor(same, same)).toEqual({ source: true, only: true });
  });

  test.each([
    ['a sign more', (content: string) => content.replace('ET', '0 0 Td <0001> Tj ET')],
    ['a sign less', (content: string) => content.replace(/<\w+> Tj/, '')],
    ['a place', (content: string) => content.replace('60 720 Tm', '61 720 Tm')],
    ['its end', (content: string) => `${content} `],
  ])('sees %s', (_, fault) => {
    expect(answersFor(same, fault).only).toBe(false);
  });

  test('sees a label that said something else than the table', () => {
    // Every label of the letter meem says "jeh", so all of them stay, and then they go by a fault.
    const all = /\/Span <<\/ActualText <FEFF0698>>> BDC([^<>]*<\w+> Tj\n)EMC/g;
    const wrong = (content: string) => content.replaceAll('<FEFF0645>', '<FEFF0698>');
    expect(answersFor(wrong, same)).toEqual({ source: true, only: true });
    const { source, only } = answersFor(wrong, (content) => content.replace(all, '$1'));
    expect([source, only]).toEqual([false, true]);
  });
});

describe('the check of a finished copy', () => {
  test.each(['usual', 'no-table', 'no-table-names', 'wrong-letter', 'lost-letter'])(
    'passes a right one: %s',
    (name) => {
      expect(answers(name, () => undefined)).toEqual(right);
    },
  );

  test('sees a page that looks different', () => {
    const { looks, only } = answers('usual', (document) => {
      const page = document.findPage(0);
      page.put('Contents', document.addStream('0 0 9 9 re f', {}));
    });
    expect([looks, only]).toEqual([false, false]);
  });

  test('sees what no page shows', () => {
    const changed = answers('usual', (document) => {
      document.getTrailer().get('Root').put('Lang', document.newString('ar'));
    });
    expect(changed).toEqual({ ...right, only: false });
    const added = answers('usual', (document) => {
      document.getTrailer().get('Root', 'Pages').put('Extra', document.addStream('more', {}));
    });
    expect(added).toEqual({ ...right, only: false });
    const inFont = answers('usual', (_, font) => {
      font.put('Name', 'other');
    });
    expect(inFont).toEqual({ ...right, only: false });
  });

  test.each(['no-table', 'no-table-names'])(
    'sees a letter that the font does not name: %s',
    (name) => {
      expect(answers(name, saying('ك', 'ل'))).toEqual({ ...right, source: false });
    },
  );

  test('sees an entry that was lost', () => {
    const lost = answers('usual', (_, font, { after, size }) => {
      const table = new Map([...after].slice(1));
      font.get('ToUnicode').writeStream(writeTable(table, size));
    });
    expect(lost).toEqual({ ...right, source: false });
  });

  test('sees when the only space was lost', () => {
    const lost = answers('usual', (_, font, { after, size }) => {
      const table = new Map([...after].filter(([, letters]) => letters !== ' '));
      font.get('ToUnicode').writeStream(writeTable(table, size));
    });
    expect(lost).toEqual({ ...right, source: false });
  });

  test('sees letters where a font contradicts itself', () => {
    expect(answers('contradiction', saying('ل', 'ك'))).toEqual({ ...right, source: false });
  });
});
