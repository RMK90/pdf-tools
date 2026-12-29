/** The part that the TypeScript beside it uses. */
export interface Picture {
  readonly width: number;
  readonly height: number;
  readonly data: Float32Array;
}
export function poorScan(picture: Picture, dpi: number): Picture;
