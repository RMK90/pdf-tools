import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { brokenArabicPdf, brokenKind, opened } from '../../../../fixtures/broken-arabic.ts';
import { everyEntryHasSource, looksAsBefore, onlyTablesDiffer } from './check.ts';
import { planRepair, writeTables, type FontPlan } from './plan.ts';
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
