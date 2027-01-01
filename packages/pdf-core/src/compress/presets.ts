/** How far pictures are brought down: resolution in dots per inch, and JPEG quality from 1 to 100. */
export interface ImageStep {
  readonly dpi: number;
  readonly quality: number;
}

export type CompressPreset = 'light' | 'balanced' | 'strong';

export interface CompressSettings {
  readonly preset: CompressPreset;
  /** Pictures only: text and shapes keep their colours. */
  readonly grayscale?: boolean;
  /** Removes the document properties and the XMP metadata. */
  readonly stripMetadata?: boolean;
  /** A new one for the result, in place of what the file has. */
  readonly password?: string;
  /** Longest side, in pixels, of a picture of the first page of the result. None when left out. */
  readonly preview?: number;
}

export interface SizeSettings {
  readonly target: number;
  readonly grayscale?: boolean;
  readonly stripMetadata?: boolean;
  /** A new one for the result, which is then locked when it is measured. */
  readonly password?: string;
  /** The person agreed that pages may become pictures, losing their text and links. */
  readonly rasterise?: boolean;
  /** Scans of whole pages stop at SCAN_FLOOR, however small the target. */
  readonly keepScans?: boolean;
  /** Longest side, in pixels, of a picture of the first page of the result. None when left out. */
  readonly preview?: number;
}

/** The presets of the compress tool (docs/tools/compress.md). */
export const PRESETS: Readonly<Record<CompressPreset, ImageStep>> = {
  light: { dpi: 220, quality: 85 },
  balanced: { dpi: 150, quality: 75 },
  strong: { dpi: 100, quality: 60 },
};

/**
 * A picture is brought down only when it has this much more resolution than the step asks for.
 * Just above it, a smaller copy would save little and cost sharpness.
 */
export const DOWNSAMPLE_THRESHOLD = 1.25;

/**
 * What compress-to-size tries, from the largest result to the smallest. The first step changes
 * the structure only, and the last is the floor: below it, pages would have to become pictures.
 */
export const LADDER: readonly (ImageStep | null)[] = [
  null,
  { dpi: 300, quality: 90 },
  { dpi: 220, quality: 85 },
  { dpi: 200, quality: 80 },
  { dpi: 150, quality: 75 },
  { dpi: 120, quality: 70 },
  { dpi: 100, quality: 60 },
  { dpi: 85, quality: 50 },
  { dpi: 72, quality: 40 },
];

/** Below this, small print in a scan is hard to read. */
export const SCAN_FLOOR: ImageStep = { dpi: 120, quality: 70 };

/** The last resort, chosen by the person: whole pages as pictures, from the largest result down. */
export const RASTER_LADDER: readonly ImageStep[] = [
  { dpi: 150, quality: 70 },
  { dpi: 120, quality: 65 },
  { dpi: 100, quality: 60 },
  { dpi: 85, quality: 50 },
  { dpi: 72, quality: 45 },
  { dpi: 60, quality: 40 },
  { dpi: 50, quality: 35 },
];
