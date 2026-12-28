import { describe, expect, test } from 'vitest';
import {
  chooseDocument,
  chooseSize,
  headLines,
  photoSizes,
  photoWork,
  startPhoto,
  type PhotoChoices,
} from './id-photo-plan.ts';

const choices: PhotoChoices = {
  searched: 1,
  countries: [
    {
      id: 'US',
      name: 'United States',
      documents: [
        {
          id: 'passport',
          name: 'Passport',
          size: { unit: 'in', width: 2, height: 2 },
          head: { from: 25, to: 35, unit: 'mm' },
          isRule: true,
        },
        {
          id: 'upload',
          name: 'Upload',
          size: { unit: 'px', width: 600, height: 600 },
          kilobytes: { to: 240 },
          isRule: true,
        },
      ],
    },
    {
      id: 'IN',
      name: 'India',
      documents: [
        {
          id: 'signature',
          name: 'Signature',
          size: { unit: 'mm', width: 45, height: 20, dpi: 200 },
          kilobytes: { from: 5, to: 10 },
          isSignature: true,
          isRule: true,
        },
      ],
    },
  ],
};

describe('choices for an ID photo', () => {
  test('begin with the first country and its first document', () => {
    const state = startPhoto(choices, {});
    expect([state.country, state.document]).toEqual(['US', 'passport']);
    expect(photoWork(choices, state)).toEqual({
      size: { width: 600, height: 600 },
      dpi: 300,
      millimetres: { width: 50.8, height: 50.8 },
      isInInches: true,
      kilobytes: {},
    });
  });

  test('begin with what a page or a link names, and with the first if there is no such thing', () => {
    expect(startPhoto(choices, { country: 'US', document: 'upload' }).document).toBe('upload');
    expect(startPhoto(choices, { country: 'XX', document: 'upload' }).country).toBe('US');
    expect(startPhoto(choices, { country: 'IN', document: 'no' }).document).toBe('signature');
  });

  test('a document sets its limits, its resolution, and whether it is a signature', () => {
    const state = chooseDocument(choices, startPhoto(choices, {}), 'IN', 'signature');
    expect(state).toMatchObject({ from: 5, to: 10, isSignature: true });
    expect(photoWork(choices, state)).toMatchObject({
      size: { width: 354, height: 157 },
      dpi: 200,
      kilobytes: { from: 5, to: 10 },
    });
  });

  test('a document with several sizes begins with the first, and takes each of the others', () => {
    const many: PhotoChoices = {
      searched: 1,
      countries: [
        {
          id: 'CM',
          name: 'Cameroon',
          documents: [
            {
              id: 'passport',
              name: 'Passport',
              isRule: false,
              size: { unit: 'mm', width: 35, height: 45 },
              alternates: [{ unit: 'in', width: 2, height: 2 }],
            },
          ],
        },
      ],
    };
    const state = startPhoto(many, {});
    expect(photoWork(many, state)).toMatchObject({ size: { width: 413, height: 531 } });
    const other = { ...state, alternate: 1 };
    expect(photoWork(many, other)).toMatchObject({
      size: { width: 600, height: 600 },
      isInInches: true,
    });
    expect(chooseDocument(many, other, 'CM').alternate).toBe(0);
  });

  test('a document in pixels is made at exactly those, and has no size on paper', () => {
    const state = startPhoto(choices, { country: 'US', document: 'upload' });
    const work = photoWork(choices, state);
    expect(work.size).toEqual({ width: 600, height: 600 });
    expect(work.millimetres).toBeUndefined();
    expect(work.dpi).toBeUndefined();
  });

  test('a plain size takes the place of the document, with its limits and lines', () => {
    const before = startPhoto(choices, { country: 'US', document: 'upload' });
    const state = chooseSize(before, '40x60');
    expect(state).toMatchObject({ country: 'US', document: '', from: 0, to: 0 });
    expect(photoWork(choices, state).size).toEqual({ width: 472, height: 709 });
    expect(headLines(choices, state)).toBeUndefined();
    expect(photoSizes.map(({ id }) => id)).toEqual([
      '35x45',
      '2x2in',
      '40x60',
      '30x40',
      '40x50',
      '40x40',
      '50x70',
    ]);
  });

  test('the numbers of a form take the place of everything', () => {
    const form = { ...startPhoto(choices, {}), isForm: true, width: 200, height: 230, unit: 'px' };
    expect(photoWork(choices, form as typeof form & { unit: 'px' })).toMatchObject({
      size: { width: 200, height: 230 },
    });
    const paper = { ...form, unit: 'cm' as const, width: 3.5, height: 4.5 };
    expect(photoWork(choices, paper)).toMatchObject({
      size: { width: 413, height: 531 },
      dpi: 300,
      millimetres: { width: 35, height: 45 },
    });
    expect(headLines(choices, paper)).toBeUndefined();
  });

  test('limits in the wrong order count as the other way round', () => {
    const state = { ...startPhoto(choices, {}), from: 20, to: 10 };
    expect(photoWork(choices, state).kilobytes).toEqual({ from: 10, to: 20 });
  });

  test('a signature without a size has any shape, and never has lines', () => {
    const state = { ...startPhoto(choices, {}), isSignature: true };
    expect(photoWork(choices, state).size).toBeUndefined();
    expect(headLines(choices, state)).toBeUndefined();
  });

  test('a head that fits between the lines has a size that is asked for', () => {
    const lines = headLines(choices, startPhoto(choices, {}));
    if (lines === undefined) throw new Error('No lines');
    const head = (lines.chin - lines.top) * 50.8;
    expect(head).toBeCloseTo(30);
    expect(lines.top).toBeGreaterThan(0.05);
    // The eyes are 28 to 35 mm above the lower edge there, about in the middle of the head.
    const eyes = (1 - (lines.top + lines.chin) / 2) * 50.8;
    expect(eyes).toBeGreaterThan(28);
    expect(eyes).toBeLessThan(35);
  });
});
