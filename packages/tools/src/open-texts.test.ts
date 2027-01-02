import { locales, toolContent, type Locale } from '@pdf-tools/i18n';
import { expect, test } from 'vitest';
import { iconOf } from './icons.ts';
import { openChoices, openIds, openVariants, OPENS_PDF } from './open-file.ts';
import { openTexts } from './open-texts.ts';
import { tools } from './registry.ts';
import { publishedTools } from './published.ts';

const shown = publishedTools(tools, 'staging');

test('the card leads to tools that there are, and to pages of them', () => {
  for (const id of openIds) {
    const own = openVariants[id];
    const tool = tools.find((one) => one.id === (own?.tool ?? id));
    expect(tool, id).toBeDefined();
    if (own) expect(tool?.variants?.map((one) => one.id)).toContain(own.variant);
  }
});

test.each(Object.keys(locales) as Locale[])('each of them has its words in "%s"', (locale) => {
  const found = openTexts(shown, toolContent, locale);
  for (const { name, summary } of found) expect([name, summary]).not.toContain('');
  // A tool that is written in some languages alone is offered there alone.
  const written = openIds.filter((id) => {
    const own = openVariants[id];
    const text = toolContent[own?.tool ?? id];
    return text?.name[locale] !== '';
  });
  expect(found.map(({ id }) => id)).toEqual(written);
  expect(written).toContain(OPENS_PDF);
});

test('a page can stand there under a shorter name', () => {
  const short = openTexts(shown, toolContent, 'en', { 'id-photo': 'Short' });
  expect(short.find(({ id }) => id === 'id-photo')?.name).toBe('Short');
});

test('a page with an icon of its own shows it, and any other that of its tool', () => {
  const icons = new Map(openTexts(shown, toolContent, 'en').map(({ id, icon }) => [id, icon]));
  expect(icons.get('id-photo')).toBe(iconOf('id-photo'));
  expect(icons.get('scan-to-word')).toBe(iconOf('pdf-to-word'));
  expect(icons.get('crop-image')).toBe(iconOf('crop-image'));
});

test('the first offer is the one that fits the file best', () => {
  const first = Object.entries(openChoices).map(([kind, [id]]) => [kind, id]);
  expect(Object.fromEntries(first)).toEqual({
    scan: 'ocr',
    image: 'compress-image',
    images: 'images-to-pdf',
    pdfs: 'merge',
    archive: 'unzip',
    damaged: 'repair',
    other: 'zip',
  });
});
