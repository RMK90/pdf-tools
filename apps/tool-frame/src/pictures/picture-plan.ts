import type { PictureKind } from './kind.ts';

/** What a tool for pictures does to each of them. Defined apart, so that it runs anywhere. */
export type PictureWork =
  | { readonly type: 'convert'; readonly format: OutputFormat }
  | { readonly type: 'compress'; readonly quality: Quality }
  | PictureCrop;

export interface PictureCrop {
  readonly type: 'crop';
  /** The part that stays, in pixels of the picture as it is seen. */
  readonly box: Readonly<Record<'x' | 'y' | 'width' | 'height', number>>;
  /** Of the result. As large as the part without it. */
  readonly size?: { readonly width: number; readonly height: number };
  readonly isRound: boolean;
  /** The one that suits the picture without it. */
  readonly format?: 'jpg' | 'png';
  /** Written into the file. */
  readonly dpi?: number;
  /**
   * Limits of a form, in bytes. The pixels stay as they are, so a limit may be missed. The size of the
   * result says so.
   */
  readonly fits?: { readonly from?: number; readonly to?: number };
}

export const outputFormats = ['jpg', 'png', 'webp'] as const;
export type OutputFormat = (typeof outputFormats)[number];
export const qualities = ['high', 'medium', 'low'] as const;
export type Quality = (typeof qualities)[number];

export const mimeTypes = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
} as const satisfies Record<OutputFormat, string>;

export type PictureOutput =
  /** The file stays as it is, and only gets the usual ending of its format. */
  | { readonly keeps: OutputFormat }
  | {
      readonly format: OutputFormat;
      /** For JPG and WebP, from 0 to 1. */
      readonly quality?: number;
      /** For a PNG with a list of colours: how many at most. */
      readonly colours?: number;
    };

/** Cannot be told from the original by looking at it. */
const BEST = 0.92;
const QUALITY: Readonly<Record<Quality, number>> = { high: 0.82, medium: 0.68, low: 0.45 };
const COLOURS: Readonly<Record<Quality, number>> = { high: 256, medium: 128, low: 48 };

export const formatOf = (kind: PictureKind): OutputFormat | undefined => {
  if (kind === 'jpeg') return 'jpg';
  if (kind === 'png') return 'png';
  return kind === 'webp-photo' || kind === 'webp-exact' ? 'webp' : undefined;
};

export function outputOf(kind: PictureKind, work: PictureWork): PictureOutput {
  const own = formatOf(kind);
  if (work.type === 'convert') {
    const { format } = work;
    if (own === format) return { keeps: format };
    return format === 'png' ? { format } : { format, quality: BEST };
  }
  if (work.type === 'crop') {
    const isPhoto = ['jpeg', 'webp-photo', 'heic', 'avif'].includes(kind);
    const format = work.isRound ? 'png' : (work.format ?? (isPhoto ? 'jpg' : 'png'));
    return format === 'png' ? { format } : { format, quality: BEST };
  }
  const format = own ?? 'jpg';
  return format === 'png'
    ? { format, colours: COLOURS[work.quality] }
    : { format, quality: QUALITY[work.quality] };
}
