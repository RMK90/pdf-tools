interface Pixels {
  readonly width: number;
  readonly height: number;
  /** RGBA. */
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** Less ink than this, out of 255, is dirt on the paper. */
const NOTHING = 24;

/**
 * Takes the paper out of a picture of a signature, and cuts it to the ink. How dark a pixel is
 * compared with the paper says how much ink is on it.
 */
export function withoutWhite({ width, height, pixels }: Pixels): Pixels {
  const found = paperOf(pixels);
  // Ink that is see-through around it already, such as a signature that was saved as a file. To take out
  // paper that is not there would darken its edges.
  if (found === undefined && pixels.some((value, at) => at % 4 === 3 && value === 0)) {
    return withoutNothing({ width, height, pixels });
  }
  // A picture without paper is measured against white.
  const paper = found ?? [255, 255, 255];
  const cut = new Uint8ClampedArray(pixels);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let at = 0; at < pixels.length; at += 4) {
    const colour = [pixels[at] ?? 0, pixels[at + 1] ?? 0, pixels[at + 2] ?? 0] as const;
    const brightness = Math.max(...colour.map((value, side) => value / (paper[side] ?? 255)));
    const darkest = Math.min(...colour.map((value, side) => value / (paper[side] ?? 255)));
    // Coloured ink has one bright side, so the darkest one counts most.
    const covered = 1 - Math.min(1, darkest * 0.75 + brightness * 0.25);
    const ink = Math.min(1, covered * 1.25) * (pixels[at + 3] ?? 255);
    if (ink < NOTHING) {
      cut[at + 3] = 0;
      continue;
    }
    const share = ink / 255;
    for (let side = 0; side < 3; side++) {
      const white = paper[side] ?? 255;
      // What the ink itself must look like to give this colour on that paper.
      cut[at + side] = white - (white - (colour[side] ?? 0)) / share;
    }
    cut[at + 3] = ink;
    const [x, y] = [(at / 4) % width, Math.floor(at / 4 / width)];
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  if (right < 0) return { width, height, pixels };
  return crop(cut, width, { left, top, width: right - left + 1, height: bottom - top + 1 });
}

/** Cut to where there is anything, and otherwise as it is. */
function withoutNothing({ width, height, pixels }: Pixels): Pixels {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let at = 3; at < pixels.length; at += 4) {
    if (pixels[at] === 0) continue;
    const [x, y] = [((at - 3) / 4) % width, Math.floor((at - 3) / 4 / width)];
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  if (right < 0) return { width, height, pixels };
  return crop(pixels, width, { left, top, width: right - left + 1, height: bottom - top + 1 });
}

/**
 * The colour that nine of ten pixels are darker than. Photographed paper is rarely white. Undefined for a
 * picture that has none.
 */
function paperOf(pixels: Uint8ClampedArray): readonly [number, number, number] | undefined {
  const counts = [0, 1, 2].map(() => new Uint32Array(256));
  let total = 0;
  for (let at = 0; at < pixels.length; at += 4) {
    if ((pixels[at + 3] ?? 0) < 128) continue;
    total++;
    counts.forEach((count, side) => {
      const value = pixels[at + side] ?? 0;
      count[value] = (count[value] ?? 0) + 1;
    });
  }
  const [red = 255, green = 255, blue = 255] = counts.map((count) => {
    let above = 0;
    for (let value = 255; value > 0; value--) {
      above += count[value] ?? 0;
      if (above > total / 10) return value;
    }
    return 255;
  });
  return Math.min(red, green, blue) < 140 ? undefined : [red, green, blue];
}

function crop(
  pixels: Uint8ClampedArray<ArrayBuffer>,
  stride: number,
  { left, top, width, height }: Record<'left' | 'top' | 'width' | 'height', number>,
): Pixels {
  const part = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++) {
    const from = ((top + row) * stride + left) * 4;
    part.set(pixels.subarray(from, from + width * 4), row * width * 4);
  }
  return { width, height, pixels: part };
}
