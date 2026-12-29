/**
 * Makes a picture worse, as paper, a scanner or a phone does. Everything is in points of the paper, so
 * that 150 and 300 dpi show the same page, and every picture comes out the same each time.
 */

/** Numbers between 0 and 1 that are the same in every run (mulberry32). */
function dice(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let one = Math.imul(state ^ (state >>> 15), 1 | state);
    one = (one + Math.imul(one ^ (one >>> 7), 61 | one)) ^ one;
    return ((one ^ (one >>> 14)) >>> 0) / 4294967296;
  };
}

/** Blur in one direction, called for both. */
function blurred({ width, height, data }, sigma, isAcross) {
  const reach = Math.ceil(sigma * 3);
  const kernel = Array.from({ length: 2 * reach + 1 }, (_, at) =>
    Math.exp(-((at - reach) ** 2) / (2 * sigma * sigma)),
  );
  const sum = kernel.reduce((a, b) => a + b);
  const out = new Float32Array(data.length);
  const [step, count, line, lines] = isAcross
    ? [1, width, width, height]
    : [width, height, 1, width];
  for (let row = 0; row < lines; row++) {
    for (let at = 0; at < count; at++) {
      let value = 0;
      for (let k = -reach; k <= reach; k++) {
        const from = Math.min(count - 1, Math.max(0, at + k));
        value += kernel[k + reach] * data[row * line + from * step];
      }
      out[row * line + at * step] = value / sum;
    }
  }
  return { width, height, data: out };
}

/** Each point of the result asks `from` where it comes from. Outside of the page is paper. */
function moved({ width, height, data }, from, outside = 255) {
  const out = new Float32Array(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [u, v] = from(x, y);
      const [left, top] = [Math.floor(u), Math.floor(v)];
      if (left < 0 || top < 0 || left >= width - 1 || top >= height - 1) {
        out[y * width + x] = outside;
        continue;
      }
      const [a, b] = [u - left, v - top];
      const at = top * width + left;
      out[y * width + x] =
        (1 - b) * ((1 - a) * data[at] + a * data[at + 1]) +
        b * ((1 - a) * data[at + width] + a * data[at + width + 1]);
    }
  }
  return { width, height, data: out };
}

function lit(picture, light, noise, seed) {
  const random = dice(seed);
  const { width, data } = picture;
  for (let at = 0; at < data.length; at++) {
    // Two dice make noise that is nearly normal.
    const grain = (random() + random() - 1) * noise * 2.45;
    data[at] = Math.min(
      255,
      Math.max(0, data[at] * light(at % width, Math.floor(at / width)) + grain),
    );
  }
  return picture;
}

export function turned(picture, degrees) {
  const { width, height } = picture;
  const [sin, cos] = [Math.sin, Math.cos].map((f) => f((degrees * Math.PI) / 180));
  const [cx, cy] = [width / 2, height / 2];
  return moved(picture, (x, y) => [
    cx + (x - cx) * cos + (y - cy) * sin,
    cy - (x - cx) * sin + (y - cy) * cos,
  ]);
}

/** A poor scan: turned by 1.5 degrees, ink that ran, grey paper, noise. The JPEG comes when it is saved. */
export function poorScan(picture, dpi) {
  const sigma = (dpi / 72) * 0.36;
  const soft = blurred(blurred(turned(picture, 1.5), sigma, true), sigma, false);
  // Black becomes 40 and white 225.
  for (let at = 0; at < soft.data.length; at++) soft.data[at] = 40 + (soft.data[at] / 255) * 185;
  return lit(soft, () => 1, 14, 38);
}

/** What a phone would see: from below and aside, a page that is not flat, light from one corner. */
export function photo(picture, dpi) {
  const { width, height } = picture;
  const seen = moved(
    picture,
    (x, y) => {
      const [a, b] = [x / width - 0.5, y / height - 0.5];
      // Lines meet far away, the page is turned by two degrees and bends by up to 5 points of the paper.
      const depth = 1 + 0.1 * b + 0.05 * a;
      const [u, v] = [(a * 1.08 + 0.035 * b) / depth, (b * 1.08 - 0.035 * a) / depth];
      const bend = (5 * dpi) / 72 / height;
      return [(u + 0.5) * width, (v + 0.5 + bend * Math.sin((u + 0.5) * Math.PI * 1.5)) * height];
    },
    120,
  );
  const sigma = (dpi / 72) * 0.42;
  const soft = blurred(blurred(seen, sigma, true), sigma, false);
  const light = (x, y) => 0.95 - 0.45 * Math.hypot(x / width, y / height / 1.4) ** 1.5;
  return lit(soft, light, 9, 83);
}
