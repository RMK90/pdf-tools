/** Narrow and never at the end of a line: what French puts before "?", "!", ":" and ";". */
export const NARROW_SPACE = '\u202F';

/**
 * Sets the spaces of French typography in every text of a value, however deep it lies: before the
 * high marks, inside the quotation marks, before "%", and in thousands, as "Intl" does. The files of
 * the language are written with ordinary spaces, since nobody sees the difference in an editor.
 */
export function typeset<Value>(value: Value): Value {
  if (typeof value === 'string') return spaced(value) as Value;
  if (Array.isArray(value)) return value.map((item: unknown) => typeset(item)) as Value;
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([name, item]) => [name, typeset(item as unknown)]),
  ) as Value;
}

const spaced = (text: string) =>
  text
    .replace(/ (?=[?!:;»%])/g, NARROW_SPACE)
    .replace(/« /g, `«${NARROW_SPACE}`)
    .replace(/(?<=\d) (?=\d{3}(?!\d))/g, NARROW_SPACE);
