import type { FormField, FormValues } from '@pdf-tools/pdf-core';
import { copiedFrom } from '@pdf-tools/ui';
import type { AddedFile } from '../workspace.ts';

/** Files have fields with the same keys, so those of an added one begin with the key of the file. */
export const keyOfAdded = (count: number) => `added ${String(count)}`;
const OF_ADDED = /^(added \d+):(.*)$/s;

/** A field of an added file, as one of the file that its page is in now. */
export const fieldOf = ({ key, first }: Pick<AddedFile, 'key' | 'first'>, field: FormField) => ({
  ...field,
  key: `${key}:${field.key}`,
  page: first + field.page,
});

/**
 * Of all answers, those in one file, with its own keys. Without a key of a file: those in the opened one. Answers on a
 * copy of a page are asked for with the number of that page, and are in no others.
 */
export const answersOf = (
  values: FormValues = {},
  file: string | undefined,
  copy?: number,
): FormValues =>
  Object.fromEntries(
    Object.entries(values).flatMap(([name, value]) => {
      const { page, key: field } = copiedFrom(name);
      if (page !== copy) return [];
      const [, added, own = field] = OF_ADDED.exec(field) ?? [];
      return added === file ? [[own, value]] : [];
    }),
  );
