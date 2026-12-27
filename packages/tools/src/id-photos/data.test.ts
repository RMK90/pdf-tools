import { describe, expect, test } from 'vitest';
import {
  countryOrder,
  idPhotoCountries,
  kinds,
  millimetresOf,
  pixelsOf,
  statesRule,
  type PhotoDocument,
} from './index.ts';

const rows = idPhotoCountries.flatMap(({ id, documents }) =>
  documents.map((document) => ({ row: `${id}.${document.id}`, ...document })),
);
const failing = (isWrong: (document: PhotoDocument) => boolean) =>
  rows.filter(isWrong).map(({ row }) => row);

describe('the sizes of ID photos', () => {
  test('hold the countries of the list, and entries for the two visas', () => {
    expect(idPhotoCountries.length).toBeGreaterThan(145);
    const ids = idPhotoCountries.map(({ id }) => id);
    expect(ids).toEqual([...new Set(ids)]);
    expect(ids.filter((id) => !/^[A-Z]{2}$/.test(id))).toEqual(['us-visa', 'schengen']);
  });

  test('every row has a grade, a source and the day it was read', () => {
    expect(
      failing(
        ({ grade, source, read }) =>
          !['A', 'B', 'C'].includes(grade) ||
          !/^https:\/\/[^/]+\..+/.test(source) ||
          !/^2026-\d\d-\d\d$/.test(read),
      ),
    ).toEqual([]);
  });

  test('a notice, a head size and a stated rule come from an authority', () => {
    expect(failing(({ notHomeMade, grade }) => notHomeMade !== undefined && grade === 'C')).toEqual(
      [],
    );
    expect(failing(({ head, grade }) => head !== undefined && grade === 'C')).toEqual([]);
    expect(failing((document) => statesRule(document) !== (document.grade !== 'C'))).toEqual([]);
    // The list of a company that sells photos is never an authority.
    expect(
      failing(({ source, grade }) => grade !== 'C' && source.includes('visafoto.com')),
    ).toEqual([]);
  });

  test('every row can be made: a kind, a size, and limits in their order', () => {
    expect(failing(({ kind }) => !kinds.includes(kind))).toEqual([]);
    expect(
      failing(({ size }) => {
        const { width, height } = pixelsOf(size);
        return !(width >= 100 && height >= 100 && width <= 2000 && height <= 2000);
      }),
    ).toEqual([]);
    expect(
      failing(({ kilobytes: { from = 0, to = Infinity } = {} }) => from < 0 || from >= to),
    ).toEqual([]);
    expect(
      failing(({ head, size }) => {
        if (head === undefined) return false;
        const whole = head.unit === 'percent' ? 100 : (millimetresOf(size)?.height ?? 0);
        return !(head.from > 0 && head.from <= head.to && head.to < whole);
      }),
    ).toEqual([]);
  });

  test('a document is there once in its country, and its id can stand in an address', () => {
    for (const { id, documents } of idPhotoCountries) {
      const ids = documents.map((document) => document.id);
      expect(ids, id).toEqual([...new Set(ids)]);
      expect(documents.length, id).toBeGreaterThan(0);
      for (const one of ids) expect(one).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  test('a size is exactly as large as the authority says', () => {
    const find = (row: string) => rows.find((one) => one.row === row);
    const pixels = (row: string) => {
      const size = find(row)?.size;
      return size === undefined ? undefined : pixelsOf(size);
    };
    expect(pixels('US.passport')).toEqual({ width: 600, height: 600 });
    expect(pixels('ES.id-card')).toEqual({ width: 307, height: 378 });
    expect(pixels('IT.passport')).toEqual({ width: 413, height: 531 });
    expect(pixels('IN.passport-online')).toEqual({ width: 630, height: 810 });
    // At 200 dots per inch, as the issuer of the card asks.
    expect(pixels('IN.pan-photo')).toEqual({ width: 197, height: 276 });
    expect(find('US.dv-lottery')?.kilobytes).toEqual({ to: 240 });
  });

  test.each(['en', 'ar', 'es', 'pt', 'fr', 'de', 'it'] as const)(
    'in %s, the searched countries come first, and the rest by alphabet',
    (locale) => {
      const { searched, others } = countryOrder(locale, (id) => id);
      expect(searched.length).toBeGreaterThan(3);
      expect([...searched, ...others].map(({ id }) => id).sort()).toEqual(
        idPhotoCountries.map(({ id }) => id).sort(),
      );
      expect(others.map(({ id }) => id)).toEqual(
        others.map(({ id }) => id).sort(new Intl.Collator(locale).compare),
      );
    },
  );
});
