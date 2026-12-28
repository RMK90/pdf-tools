import { expect, test } from 'vitest';
import { buildJsonLd, serialiseJsonLd } from './json-ld.ts';

const input = {
  url: 'https://example.org/en/tool/',
  locale: 'en',
  name: 'Tool',
  description: 'Does a thing',
  howTo: ['First', 'Second'],
  faq: [{ question: 'Q?', answer: 'A.' }],
};

test('describes the app, the steps and the questions', () => {
  const result = buildJsonLd(input);
  expect(result['@context']).toBe('https://schema.org');
  expect(result['@graph']).toMatchObject([
    { '@type': 'WebApplication', name: 'Tool', url: input.url, inLanguage: 'en' },
    {
      '@type': 'HowTo',
      step: [
        { '@type': 'HowToStep', position: 1, text: 'First' },
        { '@type': 'HowToStep', position: 2, text: 'Second' },
      ],
    },
    { '@type': 'FAQPage', mainEntity: [{ name: 'Q?', acceptedAnswer: { text: 'A.' } }] },
  ]);
});

test('leaves out steps and questions that do not exist', () => {
  const result = buildJsonLd({ ...input, howTo: [], faq: [] });
  expect(result['@graph'].map((node) => node['@type'])).toEqual(['WebApplication']);
});

test('a legal page is a page, not an app', () => {
  const result = buildJsonLd({ ...input, howTo: [], faq: [], type: 'WebPage' });
  expect(result['@graph']).toEqual([
    {
      '@type': 'WebPage',
      name: 'Tool',
      url: input.url,
      description: 'Does a thing',
      inLanguage: 'en',
    },
  ]);
});

test('a guide is an article, with the day it was checked and the site that wrote it', () => {
  const guide = { checked: '2026-12-29', publisher: { name: 'Name', url: 'https://example.org/' } };
  const result = buildJsonLd({ ...input, howTo: [], faq: [], guide });
  expect(result['@graph']).toEqual([
    {
      '@type': 'Article',
      headline: 'Tool',
      url: input.url,
      mainEntityOfPage: input.url,
      description: 'Does a thing',
      inLanguage: 'en',
      dateModified: '2026-12-29',
      publisher: { '@type': 'Organization', name: 'Name', url: 'https://example.org/' },
      isAccessibleForFree: true,
    },
  ]);
});

test('cannot close the script element it is written into', () => {
  const text = serialiseJsonLd({ a: '</script><b>' });
  expect(text).not.toContain('<');
  expect(JSON.parse(text)).toEqual({ a: '</script><b>' });
});

test('marks for the direction of a text are for eyes, and not for search engines', () => {
  expect(serialiseJsonLd({ name: 'مقاس \u20664×6\u2069 سم' })).toBe('{"name":"مقاس 4×6 سم"}');
});
