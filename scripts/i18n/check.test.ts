import {
  catalogues,
  checkCatalogues,
  checkContent,
  legalProblems,
  locales,
  toolContent,
} from '@pdf-tools/i18n';
import { expect, test } from 'vitest';

/** What `pnpm i18n:check` says on GitHub, here before a push too. */
test('all text is there in every language, with every plural form', () => {
  expect([
    ...checkCatalogues(catalogues, 'en'),
    ...checkContent(toolContent, Object.keys(locales)),
    ...legalProblems(),
  ]).toEqual([]);
});
