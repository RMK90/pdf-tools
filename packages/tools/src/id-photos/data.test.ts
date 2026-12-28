import { idPhotoWords, type Locale } from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import {
  countriesInList,
  countryOrder,
  idPhotoCountries,
  kinds,
  millimetresOf,
  pixelsOf,
  sizesOf,
  staleRows,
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

  test('no country has two entries of one name, in any language', () => {
    const repeated = (Object.keys(idPhotoWords) as Locale[]).flatMap((locale) =>
      idPhotoCountries.flatMap(({ id, documents }) => {
        const names = documents.map(({ name }) => idPhotoWords[locale].documents[name]);
        return names
          .filter((name, at) => names.indexOf(name) !== at)
          .map((name) => `${locale} ${id}: ${name}`);
      }),
    );
    expect(repeated).toEqual([]);
  });

  test('no entry names a size twice, in whatever unit', () => {
    const twice = failing((document) => {
      const sizes = sizesOf(document).map((size) => JSON.stringify(pixelsOf(size)));
      return new Set(sizes).size < sizes.length;
    });
    expect(twice).toEqual([]);
  });

  test('several sizes of one document are one entry, and a rule leaves no others beside it', () => {
    const find = (row: string) => rows.find((one) => one.row === row);
    const texts = (row: string) =>
      sizesOf(find(row) as PhotoDocument).map(
        ({ unit, width, height }) => `${String(width)}x${String(height)}${unit}`,
      );
    expect(texts('CM.passport')).toEqual(['35x45mm', '40x40mm', '40x50mm', '2x2in']);
    expect(texts('IN.passport')).toEqual(['2x2in']);
    expect(rows.filter(({ alternates, grade }) => alternates && grade !== 'C')).toEqual([]);
    // Another way to hand it in is another entry, with the way in its name.
    expect(find('NZ.passport-online')?.name).toBe('passport-online');
  });

  test('counts the countries and regions, without the two visas', () => {
    expect(countriesInList).toBe(idPhotoCountries.length - 2);
  });

  test('names the rows of an authority that were read over a year ago, and no others', () => {
    expect(staleRows(new Date('2027-12-20'))).toEqual([]);
    const later = staleRows(new Date('2028-01-05'));
    expect(later.length).toBe(
      rows.flatMap(({ grade, headSource }) => [
        ...(grade === 'C' ? [] : [1]),
        ...(headSource === undefined ? [] : [1]),
      ]).length,
    );
    expect(later[0]).toMatch(/^[\w-]+\.[\w-]+: .*2026-12-\d\d, https:/);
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
      failing((document) =>
        sizesOf(document).some((size) => {
          const { width, height } = pixelsOf(size);
          return !(width >= 100 && height >= 100 && width <= 2000 && height <= 2000);
        }),
      ),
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
    const at200 = { unit: 'mm', width: 25, height: 35, dpi: 200 } as const;
    expect(pixelsOf(at200)).toEqual({ width: 197, height: 276 });
    expect(find('US.dv-lottery')?.kilobytes).toEqual({ to: 240 });
    expect(find('us-visa.visa-online')).toMatchObject({
      grade: 'A',
      kilobytes: { to: 240 },
      headSource: { grade: 'B' },
    });
  });

  test('of the PAN card only the paper form has a row (owner, S34)', () => {
    const india = idPhotoCountries.find(({ id }) => id === 'IN')?.documents ?? [];
    expect(india.filter(({ kind }) => kind === 'tax-card').map(({ id }) => id)).toEqual([
      'pan-card',
    ]);
  });

  test('Germany opens on the health card, which may have a photo made at home', () => {
    const documents = idPhotoCountries.find(({ id }) => id === 'DE')?.documents ?? [];
    expect(documents.slice(0, 2).map(({ id }) => id)).toEqual(['health-card', 'driving-licence']);
    expect(documents[0]).toMatchObject({ grade: 'A' });
    expect(documents[0]).not.toHaveProperty('notHomeMade');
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
