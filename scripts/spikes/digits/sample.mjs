import { SIGNS } from '../../../apps/tool-frame/src/recognise/digit-net.ts';
import { stripOf } from '../../../apps/tool-frame/src/recognise/digit-strip.ts';

/** Numbers between 0 and 1 that are the same in every run (mulberry32). */
export function dice(seed) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let one = Math.imul(state ^ (state >>> 15), 1 | state);
    one = (one + Math.imul(one ^ (one >>> 7), 61 | one)) ^ one;
    return ((one ^ (one >>> 14)) >>> 0) / 4294967296;
  };
}

/** The sign that the reader gives for what stands there. */
const said = (sign) => {
  if ('٫٬،'.includes(sign)) return ',';
  if (sign === '–') return '-';
  if (sign === '٪') return '%';
  const persian = '۰۱۲۳۷۸۹'.indexOf(sign);
  return persian < 0 ? sign : '٠١٢٣٧٨٩'[persian];
};
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';
/** Fonts whose ۴ to ۷ are those of Urdu. */
const URDU = /baloo|nastaliq/;

/**
 * One made picture of a number, or of a word that is none, as the reader gets it: { strip, signs }. The
 * signs stand as they are seen from the left. Everything comes from the dice.
 */
export function sampleOf(bank, random) {
  const between = (from, to) => from + random() * (to - from);
  const whole = (from, to) => Math.floor(between(from, to + 1));
  const pick = (list) => list[Math.floor(random() * list.length)];
  const chance = (share) => random() < share;

  const kind = random();
  let face = pick(bank.faces);
  const isWestern = kind >= 0.62 && kind < 0.76;
  const isPersian = kind >= 0.58 && kind < 0.62;
  while (
    !isWestern &&
    (!face.glyphs['٠'] || (isPersian && (!face.glyphs['۴'] || URDU.test(face.name))))
  )
    face = pick(bank.faces);

  const digits = (count) =>
    Array.from({ length: count }, (_, at) => (chance(0.08) ? 0 : whole(at === 0 ? 1 : 0, 9))).join(
      '',
    );
  const year = () =>
    chance(0.5) ? `19${digits(1)}${whole(0, 9)}` : `20${whole(0, 4)}${whole(0, 9)}`;
  const number = () => {
    const form = random();
    if (form < 0.12) return digits(1);
    if (form < 0.32) return digits(whole(1, 3));
    if (form < 0.5) return year();
    if (form < 0.6) return digits(whole(4, 8));
    if (form < 0.7)
      return `${digits(whole(1, 3))},${digits(3)}${chance(0.3) ? `,${digits(3)}` : ''}`;
    if (form < 0.8) {
      // Old print has the letter ر for the point: «٢ر٧٥» is 2.75.
      const point = pick(isWestern ? [',', '.'] : [',', '.', 'ر', 'ر']);
      return `${chance(0.3) ? 0 : digits(whole(1, 3))}${point}${digits(whole(1, 2))}`;
    }
    if (form < 0.87)
      return `${pick([year(), digits(whole(1, 2))])}/${digits(whole(1, 2))}${chance(0.6) ? `/${pick([year(), digits(whole(1, 2))])}` : ''}`;
    if (form < 0.94)
      return `${pick([year(), digits(whole(1, 3))])}-${pick([year(), digits(whole(1, 3))])}`;
    if (form < 0.96) return `${digits(whole(1, 2))}:${digits(2)}`;
    return `${whole(1, 9)}${pick(['.', '-', '/'])}${whole(1, 9)}${chance(0.4) ? `${pick(['.', '-'])}${whole(1, 9)}` : ''}`;
  };
  /** What a sign may look like in this font. */
  const drawn = (sign) => {
    const forms = { ',': [',', '٫', '٬', '،'], '-': ['-', '-', '–'], '%': ['٪', '%'] }[sign] ?? [
      sign,
    ];
    const of = pick(forms);
    return face.glyphs[of] ? of : sign;
  };
  const items = [];
  const write = (text, from = '٠') => {
    for (const sign of text) {
      const digit = '0123456789'.indexOf(sign);
      if (digit < 0)
        items.push(
          sign === '%' && face.percents.length > 0 && chance(0.4)
            ? { ...pick(face.percents), sign }
            : drawn(sign),
        );
      else
        items.push(
          from === '0' ? sign : from === '۰' ? PERSIAN[digit] : String.fromCharCode(0x660 + digit),
        );
    }
  };
  const word = () => {
    const list = face.arabic.length > 0 && chance(0.8) ? face.arabic : face.latin;
    // The first are single letters and short forms, which look most like digits.
    items.push(chance(0.45) ? list[whole(0, Math.min(list.length, 54) - 1)] : pick(list));
  };
  const kindOfDigits = isWestern ? '0' : isPersian ? '۰' : '٠';
  if (kind >= 0.76) {
    // What ends a word, close to it or a space away as in old print.
    if (chance(0.25)) {
      items.push(pick(['.', '،', '،', ':', '(', '«', '»']));
      if (chance(0.35)) items.push(' ');
    }
    word();
  } else if (kind < 0.025) {
    // The dots that lead from a heading to its page.
    write(digits(whole(1, 3)));
    if (chance(0.7)) items.push(' ');
    for (let at = whole(3, 40); at > 0; at--) items.push('.');
  } else if (kind < 0.06) {
    // The sign of a footnote or of a list.
    write(`(${digits(chance(0.7) ? 1 : 2)})`);
    if (chance(0.2)) items.unshift('.');
  } else {
    if (kind > 0.45 && kind < 0.47) items.push(pick(face.arabic));
    else if (chance(0.28))
      write(pick(['.', '.', ',', ':', '-', '-', '%', '%', '(', '.(', '/', '«', '»']));
    write(number(), kindOfDigits);
    if (kind > 0.47 && kind < 0.58) {
      if (chance(0.15)) write(pick(['/', '-', '.']));
      items.push(chance(0.6) ? face.arabic[whole(0, 52)] : pick(face.arabic));
    } else if (chance(0.15)) write(pick([')', ')', '%', '-', '.', '«', '»']));
    // What stands beside it, a space away: boxes of words are not exact.
    for (let more = random(); more < 0.3; more += 0.2) {
      const own = items.splice(0);
      if (chance(0.5)) word();
      else
        write(
          chance(0.6) ? number() : pick(['-', '%', '%', '%', '%', ',', '.', '(', ')', ':']),
          kindOfDigits,
        );
      const [left, right] = chance(0.5) ? [own, items.splice(0)] : [items.splice(0), own];
      items.push(...left, ' ', ...right);
    }
  }

  // The signs side by side, large.
  const placed = [];
  let x = 0;
  const loose = chance(0.25) ? between(-0.03, 0.08) * bank.em : 0;
  const signs = [];
  for (const item of items) {
    if (item === ' ') {
      x += between(0.24, chance(0.7) ? 0.45 : 1.2) * bank.em;
      signs.push(' ');
      continue;
    }
    // A letter or a word has no name. The old percent sign has one, though it is of no font.
    const isSign = typeof item === 'string' || item.sign !== undefined;
    const picture = typeof item === 'string' ? face.glyphs[item] : item;
    if (!picture) continue;
    if (!isSign && placed.length > 0 && signs.at(-1) !== ' ')
      x += between(0, 0.12) * bank.em - picture.left;
    placed.push({ picture, x: x + picture.left });
    x +=
      (isSign ? picture.advance : picture.left + picture.width + between(0, 0.1) * bank.em) + loose;
    signs.push(isSign ? said(item.sign ?? item) : 'x');
  }
  const left = Math.min(...placed.map((one) => one.x));
  const right = Math.max(...placed.map((one) => one.x + one.picture.width));
  const top = Math.min(...placed.map(({ picture }) => picture.top));
  const bottom = Math.max(...placed.map(({ picture }) => picture.top + picture.height));
  const digit = (face.glyphs['٣'] ?? face.glyphs['3']).height;

  // Then as small as on a page, leaning, wider or narrower.
  const tall = Math.exp(between(Math.log(10), Math.log(36)));
  const scale = tall / digit;
  const wide = between(0.85, 1.18);
  const lean = (chance(0.2) ? between(-0.25, 0.25) : 0) + between(-0.02, 0.02);
  const slope = between(-0.025, 0.025);
  const reach = 15 + Math.ceil(((right - left) * Math.abs(slope) + 2) * scale);
  const width =
    Math.ceil((right - left) * scale * wide + Math.abs(lean) * (bottom - top) * scale) + 30;
  const height = Math.ceil((bottom - top) * scale) + 2 * reach;
  const times = Math.min(4, Math.max(1, Math.round(1 / scale)));
  let ink = new Float32Array(width * height);
  const offset = [between(-0.5, 0.5), between(-0.5, 0.5)];
  const middle = (top + bottom) / 2;
  for (const one of placed) {
    const { picture } = one;
    // Only around the sign itself.
    const x0 =
      Math.floor((one.x - left) * scale * wide) +
      10 -
      Math.ceil(Math.abs(lean) * (bottom - top) * scale);
    const x1 =
      Math.ceil((one.x + picture.width - left) * scale * wide) +
      20 +
      Math.ceil(Math.abs(lean) * (bottom - top) * scale);
    for (let row = 0; row < height; row++)
      for (let column = Math.max(0, x0); column < Math.min(width, x1); column++) {
        let sum = 0;
        for (let a = 0; a < times; a++)
          for (let b = 0; b < times; b++) {
            const v0 = (row + (a + 0.5) / times - reach + offset[1]) / scale + top;
            const u0 = (column + (b + 0.5) / times - 15 + offset[0]) / (scale * wide) + left;
            const u = u0 + lean * (v0 - middle) - one.x;
            const v = v0 + slope * (u0 - left) - picture.top;
            const [p, q] = [Math.floor(u), Math.floor(v)];
            if (p >= 0 && q >= 0 && p < picture.width && q < picture.height)
              sum += bank.dots[picture.at + q * picture.width + p];
          }
        const at = row * width + column;
        ink[at] = Math.min(1, ink[at] + sum / (255 * times * times));
      }
  }

  // Then as a scanner sees it.
  const sigma = chance(0.25) ? 0 : between(0.2, 1.4) * Math.min(1.3, Math.max(0.7, tall / 16));
  if (sigma > 0) ink = blurred(ink, width, height, sigma);
  const heavy = chance(0.5) ? between(0.6, 1.7) : 1;
  const pale = chance(0.4) ? between(0, 90) : 0;
  const grain = chance(0.55) ? between(0, 32) : 0;
  const dots = new Uint8Array(width * height);
  for (let at = 0; at < dots.length; at++) {
    const value =
      255 - (255 - pale) * ink[at] ** heavy + (grain ? (random() + random() - 1) * grain * 1.7 : 0);
    dots[at] = Math.max(0, Math.min(255, value));
  }
  const line = {
    tall: tall / between(0.5, 0.85),
    middle:
      reach +
      (-(face.glyphs['٣'] ?? face.glyphs['3']).height / 2 - top) * scale +
      between(-0.15, 0.15) * tall,
  };
  const strip = stripOf({ width, height, dots }, line);
  return { strip, signs: signs.map((sign) => SIGNS.indexOf(sign)) };
}

function blurred(ink, width, height, sigma) {
  const reach = Math.ceil(sigma * 2.5);
  const kernel = Array.from({ length: 2 * reach + 1 }, (_, at) =>
    Math.exp(-((at - reach) ** 2) / (2 * sigma * sigma)),
  );
  const sum = kernel.reduce((a, b) => a + b);
  const pass = (from, step, count, line, lines) => {
    const out = new Float32Array(from.length);
    for (let row = 0; row < lines; row++)
      for (let at = 0; at < count; at++) {
        let value = 0;
        for (let k = -reach; k <= reach; k++) {
          const near = at + k;
          if (near >= 0 && near < count)
            value += kernel[k + reach] * from[row * line + near * step];
        }
        out[row * line + at * step] = value / sum;
      }
    return out;
  };
  return pass(pass(ink, 1, width, width, height), width, height, 1, width);
}
