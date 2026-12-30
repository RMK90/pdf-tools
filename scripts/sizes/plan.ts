/** What "pnpm sizes:measure" measures, and the shape of its results. See docs/tools/measured-sizes.md. */
export type DocumentKind = 'typed' | 'scan' | 'photos';

/** Results may differ from the stored ones by this share, and resolutions by this many dots. */
export const TOLERANCE = { share: 0.05, dpi: 3 } as const;

/**
 * Pictures are made by the browser. Its version, its system and above all another browser give other
 * bytes, and the search for a size can then stop a step earlier or later. A step is worth up to 15 of
 * quality: for 20 KB, WebKit stops at 265 pixels with 46, and Chromium at 260 pixels with 59.
 */
export const PICTURE_TOLERANCE = { share: 0.2, quality: 15 } as const;

export interface DocumentTask {
  readonly kind: DocumentKind;
  readonly pages: number;
  /** The targets of compress-to-size, by the id of the variant. */
  readonly targets: readonly string[];
}

export interface DocumentResult {
  readonly kind: DocumentKind;
  readonly pages: number;
  /** Of the variant: "100kb". */
  readonly target: string;
  readonly before: number;
  readonly after: number;
  readonly reached: boolean;
  /** Of the pictures in the result, in dots per inch. None in typed documents. */
  readonly dpi: number | null;
}

export interface PagePicture {
  readonly kind: 'typed' | 'scan';
  readonly format: 'jpg' | 'png';
  readonly dpi: number;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
}

export const bytesOf = (id: string): number =>
  parseInt(id, 10) * (id.endsWith('mb') ? 1_000_000 : 1000);

const SMALL = ['100kb', '200kb', '300kb', '500kb'];
const MEDIUM = ['1mb', '2mb', '3mb'];
const LARGE = ['5mb', '10mb'];

/** As many pages as people may hope to fit in each size. Fewer runs keep the test short. */
const pagesFor: readonly (readonly [readonly string[], readonly number[]])[] = [
  [SMALL, [1, 2, 5, 10]],
  [MEDIUM, [1, 5, 10, 20]],
  [['5mb'], [5, 10, 20]],
  [['10mb'], [10, 30]],
];

/** Long documents get a task for each target, so that the work spreads over the processors. */
const tasksOf = (kind: 'scan' | 'photos'): DocumentTask[] =>
  pagesFor.flatMap(([targets, counts]) =>
    counts.flatMap((pages) =>
      pages < 10
        ? [{ kind, pages, targets }]
        : targets.map((target) => ({ kind, pages, targets: [target] })),
    ),
  );

/** The longest first, so that the last ones to finish are short. */
export const documentTasks: readonly DocumentTask[] = [
  ...tasksOf('scan'),
  ...tasksOf('photos'),
  ...[1, 10, 50, 200, 1000].map((pages) => ({
    kind: 'typed' as const,
    pages,
    targets: [...SMALL, ...MEDIUM, ...LARGE],
  })),
].toSorted((a, b) => costOf(b) - costOf(a));

function costOf({ kind, pages, targets }: DocumentTask): number {
  return kind === 'typed' ? 0 : pages * targets.length;
}

/** Pictures that the browser resizes: see fixtures/everyday.ts. */
export type PictureKind = 'busy' | 'calm';

export interface PictureResult {
  readonly kind: PictureKind;
  /** Of the variant: "100kb" or "480x640". */
  readonly target: string;
  readonly before: number;
  readonly after: number;
  readonly width: number;
  readonly height: number;
  /** Of the JPEG, from 1 to 100. */
  readonly quality: number;
}

/** The same photograph in each format, and as a page of a PDF. */
export interface FormatResult {
  readonly format: 'jpg' | 'png' | 'webp';
  readonly before: number;
  readonly pdf: number;
}

/** What happens to a wide photograph that has to become 480 by 640. */
export interface WideShape {
  /** The height of the picture itself when all of it shows, in pixels. */
  readonly shownHeight: number;
  /** The part of the width that stays when it fills the size, in percent. */
  readonly keptWidth: number;
}

export interface MeasuredPictures {
  /** The photograph that goes in, in pixels. */
  readonly photo: { readonly width: number; readonly height: number };
  readonly wide: WideShape;
  readonly pictures: readonly PictureResult[];
  readonly formats: readonly FormatResult[];
}
