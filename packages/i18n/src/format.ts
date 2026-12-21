export type PluralMessage = { readonly other: string } & {
  readonly [category in Intl.LDMLPluralRule]?: string;
};
export type Message = string | PluralMessage;
export type Catalogue = Readonly<Record<string, Message>>;
export type MessageValues = Readonly<Record<string, string | number>>;

/** Text of the message itself, or a value inserted into it. */
export interface MessagePart {
  readonly type: 'text' | 'value';
  readonly text: string;
}

/** Fills "{name}" placeholders. A plural message picks its form from the "count" value. */
export function formatMessage(
  locale: string,
  message: Message,
  values: MessageValues = {},
): string {
  return formatParts(locale, message, values)
    .map((part) => part.text)
    .join('');
}

/** Like formatMessage, but keeps inserted values apart so that HTML can wrap them in <bdi>. */
export function formatParts(
  locale: string,
  message: Message,
  values: MessageValues = {},
): MessagePart[] {
  // Splitting on a group puts the placeholder names at the odd positions.
  return selectForm(locale, message, values)
    .split(/\{(\w+)\}/)
    .map((text, index): MessagePart => {
      if (index % 2 === 0) return { type: 'text', text };
      const value = values[text];
      if (value === undefined) throw new Error(`No value for placeholder "${text}"`);
      return {
        type: 'value',
        text: typeof value === 'number' ? formatNumber(locale, value) : value,
      };
    })
    .filter((part) => part.text !== '');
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
