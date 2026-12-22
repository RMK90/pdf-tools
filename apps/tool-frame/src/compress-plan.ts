import type { OptionValues } from '@pdf-tools/ui';

/** Sizes count in thousands, as formatBytes shows them, so a result is never above what it says. */
const UNITS: Readonly<Record<string, number>> = { kb: 1000, mb: 1_000_000 };

/** The target of compress-to-size, in bytes. */
export function targetBytes({ target, unit }: OptionValues): number {
  const scale = typeof unit === 'string' ? UNITS[unit] : undefined;
  if (typeof target !== 'number' || scale === undefined) throw new Error('No target size');
  return target * scale;
}
