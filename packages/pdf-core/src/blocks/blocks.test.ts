import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { blocksProblems, textOfBlock, type Block, type DocumentBlocks } from '@pdf-tools/reading';
import { arabicLines } from '../../../../fixtures/arabic.ts';
import { blocksPdf } from '../../../../fixtures/blocks.ts';
import {
  brokenArabicPdf,
  brokenKind,
  brokenKinds,
  opened,
} from '../../../../fixtures/broken-arabic.ts';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { imagesPdf, scannedPdf } from '../../../../fixtures/images.ts';
import { documentBlocks } from './index.ts';

function read(file: Uint8Array, usesTags = true): DocumentBlocks {
  const document = documentBlocks(mupdf, () => opened(file), undefined, { usesTags });
  expect(blocksProblems(document)).toEqual([]);
  return document;
}
const blocksOf = ({ pages }: DocumentBlocks): Block[] =>
  pages.flatMap(({ sections }) => sections.flatMap(({ blocks }) => [...blocks]));
const textOf = (document: DocumentBlocks) => blocksOf(document).map(textOfBlock).join('\n');
const pictureOf = (bytes: Uint8Array) => {
  const image = new mupdf.Image(bytes);
  return { width: image.getWidth(), height: image.getHeight(), pixels: image.toPixmap() };
};

describe('tags', () => {
  test('say the same as the places, in both directions', () => {
    for (const isArabic of [false, true]) {
      const file = blocksPdf({ isArabic, isTagged: true });
      const [tags, places] = [read(file), read(file, false)];
      expect(tags.pages.map(({ source }) => source)).toEqual(['tags', 'tags']);
      expect(places.pages.map(({ source }) => source)).toEqual(['places', 'places']);
      expect(textOf(tags)).toBe(textOf(places));
      expect(blocksOf(tags).map(({ kind }) => kind)).toEqual(
        blocksOf(places).map(({ kind }) => kind),
      );
    }
  });

  test('give a picture its description', () => {
    const [picture] = blocksOf(read(blocksPdf({ isArabic: true, isTagged: true }))).filter(
      ({ kind }) => kind === 'picture',
    );
    expect(picture).toMatchObject({ description: 'A small picture' });
  });
});

describe('pictures', () => {
  /** How much of the page each dot down the first column of a picture covers. */
  function coverOf(bytes: Uint8Array): number[] {
    const { pixels } = pictureOf(bytes);
    // The engine counts the cover among the components.
    const [by, stride] = [pixels.getNumberOfComponents(), pixels.getStride()];
    const all = pixels.getPixels();
    return Array.from({ length: pixels.getHeight() }, (_, y) => all[y * stride + by - 1] ?? 0);
  }
  /** A page with one picture of eight by eight dots. */
  function onePicture(entries: string, data: Uint8Array, more?: (pdf: PdfBuilder) => string) {
    const pdf = new PdfBuilder();
    const mask = more?.(pdf) ?? '';
    const image = pdf.add(
      `/Type /XObject /Subtype /Image /Width 8 /Height 8 ${entries} ${mask}`,
      data,
    );
    pdf.addPage({ images: `/Im ${image}`, content: 'q 200 0 0 200 50 400 cm /Im Do Q' });
    return [...read(pdf.build()).pictures.values()];
  }
  const rows = (top: number, bottom: number) =>
    Uint8Array.from({ length: 8 }, (_, y) => (y < 4 ? top : bottom));

  test('one with a soft mask is as clear as the mask says, as PNG', () => {
    const { pictures } = read(imagesPdf());
    expect(pictures.size).toBe(4);
    const holed = [...pictures.values()].filter(({ bytes }) => pictureOf(bytes).pixels.getAlpha());
    expect(holed.map(({ type }) => type)).toEqual(['image/png']);
    const cover = coverOf(holed[0]?.bytes ?? new Uint8Array());
    // Its mask goes from full at the top to half at the foot.
    expect(cover[0]).toBeGreaterThan(250);
    expect(cover.at(-1)).toBeLessThan(135);
  });

  test('one drawn through a stencil shows the page where nothing is drawn', () => {
    const [picture] = onePicture('/ImageMask true /BitsPerComponent 1', rows(0, 255));
    const cover = coverOf(picture?.bytes ?? new Uint8Array());
    expect(cover[0]).toBeGreaterThan(250);
    expect(cover.at(-1)).toBe(0);
  });

  test('a stencil without a hole is a plain area, and no picture', () => {
    // In a scan of 1950 such areas lie over the page, and are not seen. In Word they were black.
    expect(onePicture('/ImageMask true /BitsPerComponent 1', rows(0, 0))).toHaveLength(0);
  });

  test('one that its mask hides whole is not on the page, and so in no file', () => {
    const grey = new Uint8Array(64).fill(90);
    const entries = '/ColorSpace /DeviceGray /BitsPerComponent 8';
    const masked = (value: number) =>
      onePicture(entries, grey, (pdf) => {
        const data = new Uint8Array(64).fill(value);
        return `/SMask ${pdf.add(`/Type /XObject /Subtype /Image /Width 8 /Height 8 ${entries}`, data)}`;
      });
    expect(masked(255)).toHaveLength(1);
    expect(masked(0)).toHaveLength(0);
  });

  test('a photograph is a JPEG, a drawing with few colours a PNG, both with every dot', () => {
    const size = 64;
    const photo = Uint8Array.from(
      { length: size * size * 3 },
      (_, at) => Math.imul(at + 1, 2654435761) >>> 24,
    );
    const drawing = Uint8Array.from({ length: size * size * 3 }, (_, at) => (at % 6 < 3 ? 0 : 255));
    const types = [photo, drawing].map((data) => {
      const pdf = new PdfBuilder();
      const image = pdf.add(
        `/Type /XObject /Subtype /Image /Width ${String(size)} /Height ${String(size)} /ColorSpace /DeviceRGB /BitsPerComponent 8`,
        data,
      );
      pdf.addPage({ images: `/Im ${image}`, content: 'q 200 0 0 90 50 600 cm /Im Do Q' });
      const [picture] = read(pdf.build()).pictures.values();
      expect(picture).toMatchObject({ width: size, height: size });
      expect(pictureOf(picture?.bytes ?? new Uint8Array())).toMatchObject({
        width: size,
        height: size,
      });
      return picture?.type;
    });
    expect(types).toEqual(['image/jpeg', 'image/png']);
  });

  test('the same picture on every page is kept once', () => {
    const pdf = new PdfBuilder();
    const image = pdf.add(
      '/Type /XObject /Subtype /Image /Width 2 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8',
      Uint8Array.from([0, 200]),
    );
    for (let page = 0; page < 3; page++)
      pdf.addPage({ images: `/Im ${image}`, content: 'q 90 0 0 45 50 600 cm /Im Do Q' });
    const document = read(pdf.build());
    expect(document.pictures.size).toBe(1);
    expect(blocksOf(document).filter(({ kind }) => kind === 'picture')).toHaveLength(3);
  });

  test('a scan is a page with a picture only', () => {
    expect(read(scannedPdf(2)).pages.map(({ notes }) => notes)).toEqual([
      ['picture-only'],
      ['picture-only'],
    ]);
  });
});

describe('Arabic whose font is wrong', () => {
  /** The engine gives a mark at the end of a line to the line above, so marks are left out. */
  const plain = (text: string) => text.replace(/\p{M}/gu, '').replace(/\s+/g, ' ');
  const lines = arabicLines.map(({ source }) => plain(source));
  /** What "repair-arabic" cannot repair either: its own tests say so. For the printed ones, only labels help. */
  const beyond = ['no-table-nothing', 'office-no-table', 'contradiction', 'apart'];

  test.each(
    brokenKinds
      .map(({ name }) => name)
      .filter((name) => !beyond.includes(name) && !name.startsWith('printed')),
  )('is repaired first, and the file stays as it is: %s', (name) => {
    const file = brokenArabicPdf(brokenKind(name));
    const before = file.slice();
    const text = plain(textOf(read(file)));
    for (const line of lines) expect(text).toContain(line);
    expect(file).toEqual(before);
  });
});

test('says how far it is, up to the end', () => {
  const shares: number[] = [];
  documentBlocks(
    mupdf,
    () => opened(blocksPdf({ isArabic: false, isTagged: false })),
    (share) => shares.push(share),
  );
  expect(shares).toEqual(shares.toSorted((a, b) => a - b));
  expect(shares.at(-1)).toBe(1);
});
