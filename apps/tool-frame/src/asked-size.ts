import type { FrameTool } from '@pdf-tools/tools';

/**
 * The options for a size that somebody typed into the search of the home page, such as "350kb". A tool without an
 * option for it, or with a lower limit, ignores it. The field shows it, and can be changed.
 */
export function askedSize(
  size: string | undefined,
  { fields }: Pick<FrameTool, 'fields'>,
): Readonly<Record<string, number | string>> | undefined {
  const [, amount, unit] = /^(\d+)([km]b)$/.exec(size ?? '') ?? [];
  if (amount === undefined || unit === undefined) return undefined;
  const fits = (name: string, value: number) =>
    fields.some(
      (field) => field.type === 'number' && field.name === name && value >= 1 && value <= field.max,
    );
  const value = Number(amount);
  const kilobytes = unit === 'mb' ? value * 1000 : value;
  if (fits('target', value)) return { target: value, unit };
  if (fits('kilobytes', kilobytes)) return { kilobytes };
  return undefined;
}
