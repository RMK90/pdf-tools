import { formatMessage, type Catalogue } from './format.ts';
import type { Locale } from './locales.ts';
import { ar } from './messages/ar.ts';
import { en } from './messages/en.ts';

export const catalogues = { en, ar } as const satisfies Record<Locale, Catalogue>;

export type MessageKey = keyof typeof en;

type Names<Text extends string> = Text extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Names<Rest>
  : never;

/** Placeholder names of a message. Plural messages always need "count". */
type NamesIn<M> = M extends string ? Names<M> : 'count' | Names<Extract<M[keyof M], string>>;

type Values<K extends MessageKey> = {
  readonly [Name in NamesIn<(typeof en)[K]>]: Name extends 'count' ? number : string | number;
};

/** Values are required exactly when the message has placeholders. */
export type Translate = <K extends MessageKey>(
  key: K,
  ...values: [NamesIn<(typeof en)[K]>] extends [never] ? [] : [Values<K>]
) => string;

export function createTranslator(locale: Locale): Translate {
  return (key, ...values) => formatMessage(locale, catalogues[locale][key], values[0]);
}
