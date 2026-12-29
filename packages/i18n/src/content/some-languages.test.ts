import { expect, test } from 'vitest';
import { locales } from '../locales.ts';
import { toolContent } from './index.ts';

const all = Object.keys(locales);

test('only the tool for Arabic text is written in some languages alone', () => {
  const some = Object.entries(toolContent).filter(([, { only }]) => only !== undefined);
  expect(some.map(([id, { only }]) => [id, only])).toEqual([['repair-arabic', ['en', 'ar']]]);
});

/** A German page that shows English by mistake would be found by nobody. */
test('in the others it has no words at all, not those of another language', () => {
  const { page, labels, name, summary, keywords, only = [] } = toolContent['repair-arabic'] ?? {};
  for (const locale of all.filter((one) => !only.some((own) => own === one))) {
    const texts = [page, labels, name, summary, keywords].map((one) => one?.[locale as 'de']);
    expect(JSON.stringify(texts).match(/:"[^"]+"/g) ?? [], locale).toEqual([]);
    expect(texts.slice(2)).toEqual(['', '', []]);
  }
});
