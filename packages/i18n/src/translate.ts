import {
  formatMessage,
  formatParts,
  type Catalogue,
  type MessagePart,
  type MessageValues,
} from './format.ts';
import type { Locale } from './locales.ts';
import type { en } from './messages/en.ts';

const known = new Map<Locale, Catalogue>();

/** Gives the translators the messages of a language. Needed once, before its first translator. */
export function useCatalogue(locale: Locale, catalogue: Catalogue): void {
  known.set(locale, catalogue);
}

export type MessageKey = keyof typeof en;

type Names<Text extends string> = Text extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Names<Rest>
  : never;

/** Placeholder names of a message. Plural messages always need "count". */
type NamesIn<M> = M extends string ? Names<M> : 'count' | Names<Extract<M[keyof M], string>>;

type Values<K extends MessageKey> = {
  readonly [Name in NamesIn<(typeof en)[K]>]: Name extends 'count' ? number : string | number;
};

/** Messages that say the same every time. */
export type PlainKey = {
  [K in MessageKey]: [NamesIn<(typeof en)[K]>] extends [never] ? K : never;
}[MessageKey];

/** Values are required exactly when the message has placeholders. */
type Translator<Result> = <K extends MessageKey>(
  key: K,
  ...values: [NamesIn<(typeof en)[K]>] extends [never] ? [] : [Values<K>]
) => Result;

export type Translate = Translator<string>;

export interface Device {
  /** People tap here rather than click: a message with a twin called "….tap" is said by that one. */
  readonly isTouch?: boolean;
}

const messageOf = (locale: Locale, key: MessageKey, { isTouch = false }: Device) => {
  const catalogue = known.get(locale);
  const message = (isTouch ? catalogue?.[`${key}.tap`] : undefined) ?? catalogue?.[key];
  if (message === undefined) throw new Error(`No message "${key}" in "${locale}"`);
  return message;
};

export function createTranslator(locale: Locale, device: Device = {}): Translate {
  return (key, ...values) => formatMessage(locale, messageOf(locale, key, device), values[0]);
}

/** The sentences that a tool has for itself, see "says" in its labels. */
export function createSays(
  locale: Locale,
  says: Catalogue = {},
): (name: string, values?: MessageValues) => string {
  return (name, values) => {
    const message = says[name];
    if (message === undefined) throw new Error(`The tool does not say "${name}" in "${locale}"`);
    return formatMessage(locale, message, values);
  };
}

/** For messages with inserted values in HTML: wrap each part of type "value" in <bdi>. */
export function createPartsTranslator(
  locale: Locale,
  device: Device = {},
): Translator<MessagePart[]> {
  return (key, ...values) => formatParts(locale, messageOf(locale, key, device), values[0]);
}
