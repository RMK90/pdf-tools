import type { ToolContent } from '@pdf-tools/i18n';
import { expect, test } from 'vitest';
import { z } from 'zod';
import { frameTexts, frameTools } from './frame.ts';
import { toolIcons } from './icons.ts';
import { content, tool } from './test-fixtures.ts';
import type { ToolDefinition } from './types.ts';

test('gives the frame plain data: no schema and no texts', () => {
  const [entry] = frameTools([tool({ options: z.strictObject({}) })], ['en', 'ar']);
  expect(JSON.parse(JSON.stringify(entry))).toEqual(entry);
  expect(entry).toEqual({
    id: 'merge',
    accepts: ['application/pdf'],
    multiFile: true,
    next: [],
    limits: { maxBytes: 1 },
    run: { kind: 'browser', operation: 'merge', minFiles: 2 },
    fields: [],
    variants: {},
  });
});

test('a tool that another one leads to has its icon, and no other tool has', () => {
  const entries = frameTools(
    [tool({ next: ['split'] }), tool({ id: 'split' }), tool({ id: 'rotate' })],
    ['en', 'ar'],
  );
  expect(entries.map(({ id, icon }) => [id, icon])).toEqual([
    ['merge', undefined],
    ['split', toolIcons.split],
    ['rotate', undefined],
  ]);
});

test('an option shown only for a choice carries its condition', () => {
  const split = tool({
    options: z.strictObject({
      mode: z.enum(['ranges', 'every']).default('ranges'),
      every: z.int().min(1).max(9).default(2),
    }),
    shownWhen: { every: { option: 'mode', is: 'every' } },
  });
  const [entry] = frameTools([split], ['en', 'ar']);
  expect(entry?.fields.map(({ name, shownWhen }) => [name, shownWhen])).toEqual([
    ['mode', undefined],
    ['every', { option: 'mode', is: 'every' }],
  ]);
});

test('an option that is folded away is marked', () => {
  const stamp = tool({
    options: z.strictObject({
      text: z.string().max(9).default(''),
      margin: z.int().min(1).max(9).default(2),
    }),
    moreOptions: ['margin'],
  });
  const [entry] = frameTools([stamp], ['en', 'ar']);
  expect(entry?.fields.map(({ name, isExtra }) => [name, isExtra])).toEqual([
    ['text', undefined],
    ['margin', true],
  ]);
});

test('leaves out tools that run on a server', () => {
  expect(frameTools([tool({ tier: 2 })], ['en', 'ar'])).toEqual([]);
});

test('carries the options that each exact-need page sets', () => {
  const sized = tool({
    options: z.strictObject({ target: z.int().min(1).max(9).default(1) }),
    variants: [{ id: 'small', slugs: { en: 'small', ar: 'صغير' }, options: { target: 2 } }],
  });
  const [entry] = frameTools([sized], ['en', 'ar']);
  expect(entry?.variants).toEqual({ small: { target: 2 } });
});

test('gives the texts of one language only', () => {
  const texts = frameTexts([tool(), tool({ id: 'far', tier: 2 })], { merge: content() }, 'ar');
  expect(texts).toEqual({
    merge: {
      h1: 'H',
      name: 'شيء',
      description: 'D',
      labels: { start: 'S', working: 'W', done: 'D', options: {} },
    },
  });
});

test('what is said about scans comes only with a page that reads them', () => {
  const one = { start: 'S', working: 'W', done: 'D', options: {}, scans: { choice: 'C' } };
  const labels: ToolContent['labels'] = { en: one, ar: one };
  const texts = { merge: { ...content(), labels } };
  const scan = {
    id: 'scan',
    slugs: { en: 'scan', ar: 'مسح' },
    options: {},
    readsScans: true,
  } as const;
  const reads = tool({ variants: [scan] });
  expect(frameTexts([reads], texts, 'en')['merge']?.labels.scans).toEqual({ choice: 'C' });
  expect(JSON.stringify(frameTexts([tool()], texts, 'en'))).not.toContain('scans');
  // Or with the tool that does, where this one leads to it.
  const reader = tool({ id: 'ocr', run: { ...tool().run, recognises: true } });
  const withReader = { ...texts, ocr: content() };
  const saidWith = (...all: ToolDefinition[]) =>
    frameTexts(all, withReader, 'en')['merge']?.labels.scans;
  expect(saidWith(tool({ before: ['ocr'] }), reader)).toEqual({ choice: 'C' });
  expect(saidWith(tool(), reader)).toBeUndefined();
  expect(saidWith(tool({ before: ['ocr'] }))).toBeUndefined();
  expect(frameTools([reads], ['en', 'ar'])[0]?.scans).toEqual(['scan']);
  expect(frameTools([tool()], ['en', 'ar'])[0]).not.toHaveProperty('scans');
});

test('a tool that is not written in a language has no text there', () => {
  const texts = { merge: { ...content(), only: ['en'] } };
  expect(Object.keys(frameTexts([tool()], texts, 'en'))).toEqual(['merge']);
  expect(frameTexts([tool()], texts, 'ar')).toEqual({});
});

test('options that name languages offer those of the site only', () => {
  const stamp = tool({
    options: z.strictObject({
      format: z.enum(['number', 'words-en', 'words-ar', 'words-xx']).default('number'),
      language: z.enum(['en', 'ar', 'xx']).default('en'),
    }),
  });
  const offered = (...siteLocales: ('en' | 'ar')[]) =>
    frameTools([stamp], siteLocales)[0]?.fields.map((field) => [
      field.type === 'choice' ? field.choices : [],
      field.isHidden,
    ]);
  expect(frameTools([stamp], ['en'])[0]?.fields.every((field) => field.isByLanguage)).toBe(true);
  // Each direction has one language here, so the direction of the document decides.
  expect(offered('en', 'ar')).toEqual([
    [['number', 'words-en', 'words-ar'], undefined],
    [['en', 'ar'], true],
  ]);
  expect(offered('en')).toEqual([
    [['number', 'words-en'], undefined],
    [['en'], true],
  ]);
});
