import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { chosen, pictures, results } from './pages.mjs';
import { evenLight } from './prepare.mjs';

/**
 * Can a tool notice that it left out a part of a page? For each picture: the mean confidence of the
 * engine, and the share of squares with print in them that lie outside of all words it read, beside the
 * share of words that it really missed. Usage: node scripts/spikes/ocr/unread.mjs [filters of pages.mjs]
 */
const INCH_PARTS = 12;

function unread(file, dpi, words) {
  const colour = new mupdf.Image(readFileSync(file)).toPixmap();
  const grey = colour.convertToColorSpace(mupdf.ColorSpace.DeviceGray, false);
  const [width, height, stride] = [grey.getWidth(), grey.getHeight(), grey.getStride()];
  const pixels = grey.getPixels();
  evenLight(pixels, width, height, stride, dpi);
  const side = Math.round(dpi / INCH_PARTS);
  const [across, down] = [Math.floor(width / side), Math.floor(height / side)];
  const isRead = new Uint8Array(across * down);
  for (const { box } of words) {
    const [x0, y0, x1, y1] = box.map((dots) => dots / side);
    for (let row = Math.max(0, Math.floor(y0)); row < Math.min(down, y1); row++)
      for (let column = Math.max(0, Math.floor(x0)); column < Math.min(across, x1); column++)
        isRead[row * across + column] = 1;
  }
  let [print, left] = [0, 0];
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      let dark = 0;
      for (let y = row * side; y < (row + 1) * side; y++)
        for (let x = column * side; x < (column + 1) * side; x++)
          if (pixels[y * stride + x] < 140) dark++;
      // Less is a speck, more is a picture or the edge of a photo.
      const share = dark / side ** 2;
      if (share < 0.08 || share > 0.6) continue;
      print++;
      if (!isRead[row * across + column]) left++;
    }
  }
  return print === 0 ? 0 : (100 * left) / print;
}

const rows = [];
for (const { id, state, dpi } of chosen()) {
  const kept = path.join(results, 'standard', `${id}.json`);
  if (!existsSync(kept)) continue;
  const { lines, score } = JSON.parse(readFileSync(kept, 'utf8'));
  const words = lines.flatMap((line) => line.words);
  const picture = path.join(pictures, `${id}.${state === 'clean' ? 'png' : 'jpg'}`);
  rows.push({
    id,
    missing: (100 * score.wordsMissing) / score.words,
    left: unread(picture, dpi, words),
    confidence: words.reduce((sum, word) => sum + word.confidence, 0) / words.length,
  });
}
rows.sort((a, b) => a.missing - b.missing);
console.log('| Picture | Words missing | Print outside of words | Confidence |');
console.log('| --- | --- | --- | --- |');
for (const { id, ...values } of rows)
  console.log(
    `| ${id} | ${Object.values(values)
      .map((value) => value.toFixed(0))
      .join(' | ')} |`,
  );

/**
 * What this is good for: straighten every page, and even the light too of those with much print left out.
 * Sums of words missing for each kind of picture, always done and only where it is needed.
 */
const scoreIn = (engine, id) => {
  const file = path.join(results, engine, `${id}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).score : undefined;
};
const kinds = Map.groupBy(chosen(), ({ page, dpi, state }) => `${page.set} ${dpi} ${state}`);
console.log(
  '\n| Pictures | As it is | Straight | Straight and even | Even only if > 25% outside |',
);
console.log('| --- | --- | --- | --- | --- |');
for (const [kind, list] of kinds) {
  const ways = {
    asItIs: () => 'standard',
    straight: () => 'straight',
    both: () => 'evenstraight',
    asNeeded: (id) => (rows.find((row) => row.id === id)?.left > 25 ? 'evenstraight' : 'straight'),
  };
  const cells = Object.values(ways).map((way) => {
    const scores = list.map(({ id }) => scoreIn(way(id), id));
    if (scores.includes(undefined)) return '-';
    const [words, missing] = ['words', 'wordsMissing'].map((name) =>
      scores.reduce((sum, score) => sum + score[name], 0),
    );
    return ((100 * missing) / words).toFixed(1);
  });
  console.log(`| ${kind} | ${cells.join(' | ')} |`);
}

const isPoor = ({ missing }) => missing > 25;
for (const [name, isTold] of [
  ['print outside > 15%', ({ left }) => left > 15],
  ['print outside > 25%', ({ left }) => left > 25],
  ['confidence < 80', ({ confidence }) => confidence < 80],
]) {
  const poor = rows.filter(isPoor);
  const good = rows.filter((row) => !isPoor(row));
  console.log(
    `${name}: tells ${poor.filter(isTold).length} of ${poor.length} pages with over 25% of words missing, and wrongly ${good.filter(isTold).length} of ${good.length} others`,
  );
}
