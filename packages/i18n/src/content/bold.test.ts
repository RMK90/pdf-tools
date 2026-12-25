import { expect, test } from 'vitest';
import { locales, type Locale } from '../locales.ts';
import { createTranslator } from '../translate.ts';
import { toolContent } from './index.ts';

test.each(['watermark', 'page-numbers', 'header-footer'])(
  '%s: bold has the name it has when adding text',
  (id) => {
    for (const locale of Object.keys(locales) as Locale[]) {
      expect(toolContent[id]?.labels[locale].options['bold']?.label).toBe(
        createTranslator(locale)('text.bold'),
      );
    }
  },
);
