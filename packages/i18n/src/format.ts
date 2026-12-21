export type PluralMessage = { readonly other: string } & {
  readonly [category in Intl.LDMLPluralRule]?: string;
};
export type Message = string | PluralMessage;
export type Catalogue = Readonly<Record<string, Message>>;
export type MessageValues = Readonly<Record<string, string | number>>;

/** Fills "{name}" placeholders. A plural message picks its form from the "count" value. */
export function formatMessage(
  locale: string,
  message: Message,
  values: MessageValues = {},
): string {
  return selectForm(locale, message, values).replace(/\{(\w+)\}/g, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`No value for placeholder "${name}"`);
    return typeof value === 'number' ? formatNumber(locale, value) : value;
  });
}

function selectForm(locale: string, message: Message, values: MessageValues): string {
  if (typeof message === 'string') return message;
  if (typeof values.count !== 'number') throw new Error('A plural message needs a numeric "count"');
  return message[new Intl.PluralRules(locale).select(values.count)] ?? message.other;
}

/** Every locale uses Western digits (SPECS.md 4.2). */
function formatNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, { numberingSystem: 'latn' }).format(value);
}
