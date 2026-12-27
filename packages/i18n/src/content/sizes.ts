/** Sizes in the texts of the exact-need pages. */
export type SizeUnit = 'KB' | 'MB';
type Size = readonly [amount: number, unit: SizeUnit];

/** The sizes of the exact-need pages, as packages/tools/src/compress.ts names them. */
export const documentSizes: readonly Size[] = [
  [100, 'KB'],
  [200, 'KB'],
  [300, 'KB'],
  [500, 'KB'],
  [1, 'MB'],
  [2, 'MB'],
  [3, 'MB'],
  [5, 'MB'],
  [10, 'MB'],
];

/** The same for pictures, as packages/tools/src/images.ts names them. */
export const pictureSizeList: readonly Size[] = [
  [20, 'KB'],
  [50, 'KB'],
  [100, 'KB'],
  [200, 'KB'],
  [500, 'KB'],
  [1, 'MB'],
  [2, 'MB'],
];

/** Of the variant in the tool registry. */
export const sizeId = (amount: number, unit: SizeUnit): string =>
  `${String(amount)}${unit.toLowerCase()}`;
