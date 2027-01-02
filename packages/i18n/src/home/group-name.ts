import type { Locale } from '../locales.ts';
import { createTranslator } from '../translate.ts';
import { homeWords } from './index.ts';
import type { HomeWords } from './types.ts';

/** What a group of tools is called: by task where the new home page is, and as before elsewhere. */
export function groupName(
  locale: Locale,
  group: keyof HomeWords['groups'],
  isByTask: boolean,
): string {
  if (isByTask) return homeWords[locale].groups[group];
  if (group === 'images' || group === 'files')
    throw new Error(`The group "${group}" is only on the new home page`);
  return createTranslator(locale)(`group.${group}`);
}
