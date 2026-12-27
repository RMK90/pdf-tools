import type { SizeUnit } from '../sizes.ts';

/** Kilobytes and megabytes are "kilo-octets" and "mégaoctets" in French. */
export const unitText: Readonly<Record<SizeUnit, string>> = { KB: 'Ko', MB: 'Mo' };
