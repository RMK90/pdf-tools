import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { findFields, type Box, type Found } from './find-fields.ts';

/**
 * Holds the finder against the count by eye (by-eye.json), which was made and committed before the finder:
 * node scripts/spikes/forms/count.ts [--half=first|second] [--names] [--pictures=<folder>]
 * The rules were made with every second form, "first". The others say what they are worth.
 */
interface Page {
  readonly id: string;
  /** In the name of the file. Any of several. */
  readonly part: string;
  readonly page: number;
  readonly lang: string;
  /** Points of a picture with 1.6 dots to a point. "a|b": one answer that is drawn in parts. */
  readonly text: readonly string[];
  /** Places without any drawing: room after a label. */
  readonly bare: readonly string[];
  readonly ticks: readonly string[];
  /** Empty boxes that are not for the person: a photo, the column of an office. Neither right nor wrong. */
  readonly aside: readonly string[];
}
const here = import.meta.dirname;
const folder = path.resolve(here, '../../../spike-files/s46-forms');
const option = (name: string) =>
  process.argv.find((one) => one.startsWith(`--${name}`))?.split('=')[1];
const pictures = option('pictures');
if (pictures !== undefined) mkdirSync(pictures, { recursive: true });
const files = readdirSync(folder);
const pages = JSON.parse(readFileSync(path.join(here, 'by-eye.json'), 'utf8')) as Page[];

type Mark = 'right' | 'other kind' | 'wrong' | 'aside';
const total = { places: 0, right: 0, kind: 0, missed: 0, wrong: 0, bare: 0, bareFound: 0 };
for (const [at, one] of pages.entries()) {
  const half = at % 2 === 0 ? 'first' : 'second';
  if (option('half') !== undefined && option('half') !== half) continue;
  const name = files.find((file) => one.part.split('|').some((part) => file.includes(part)));
  if (name === undefined) throw new Error(`No file for ${one.id}`);
  const document = new mupdf.PDFDocument(readFileSync(path.join(folder, name)));
  const page = document.loadPage(one.page - 1);
  const found = findFields(page);
  const pointsOf = (place: string) =>
    place.split('|').map((point) => point.split(',').map((value) => Number(value) / 1.6));
  const marks: (Mark | undefined)[] = found.map(() => undefined);
  const missed: string[] = [];
  /** A field that lies on a place belongs to it. Each field and each place counts once. */
  const claim = (place: string, kind: Found['kind']) => {
    let best: Mark | undefined;
    for (const [x = 0, y = 0] of pointsOf(place)) {
      const by = kind === 'tick' ? 3 : 5;
      const own = found.findIndex(
        (field, nth) => marks[nth] === undefined && isOn(field.box, x, y, by),
      );
      if (own < 0) continue;
      const mark = found[own]?.kind === kind ? 'right' : 'other kind';
      marks[own] = mark;
      best = best === 'right' ? best : mark;
    }
    return best;
  };
  let [right, other, bare] = [0, 0, 0];
  for (const [kind, places] of [
    ['tick', one.ticks],
    ['text', one.text],
  ] as const)
    for (const place of places) {
      const mark = claim(place, kind);
      if (mark === 'right') right++;
      else if (mark === 'other kind') other++;
      else missed.push(place);
    }
  for (const place of one.bare) if (claim(place, 'text') !== undefined) bare++;
  for (const place of one.aside)
    for (const [x = 0, y = 0] of pointsOf(place))
      found.forEach((field, nth) => {
        if (marks[nth] === undefined && isOn(field.box, x, y, 0)) marks[nth] = 'aside';
      });
  const wrong = marks.filter((mark) => mark === undefined).length;
  const places = one.text.length + one.ticks.length;
  console.log(
    `${half.padEnd(7)}${one.id.padEnd(14)}${String(places).padStart(4)} places  ${String(right).padStart(3)} right  ${String(other).padStart(2)} of the other kind  ${String(missed.length).padStart(3)} missed  ${String(wrong).padStart(3)} wrong  ${one.bare.length > 0 ? `${String(bare)} of ${String(one.bare.length)} without a line` : ''}`,
  );
  total.places += places;
  total.right += right;
  total.kind += other;
  total.missed += missed.length;
  total.wrong += wrong;
  total.bare += one.bare.length;
  total.bareFound += bare;
  if (process.argv.includes('--names'))
    for (const [nth, { kind, by, label, box }] of found.entries())
      console.log(
        `    ${(marks[nth] ?? 'WRONG').padEnd(11)} ${kind} ${by.padEnd(8)} ${box.map((side) => Math.round(side)).join(' ')}  ${label}`,
      );
  if (pictures !== undefined)
    writeFileSync(
      path.join(pictures, `${one.id}.png`),
      picture(page, found, marks, missed.flatMap(pointsOf)),
    );
  page.destroy();
  document.destroy();
}
const share = (count: number) =>
  `${String(count)} (${String(Math.round((count / total.places) * 100))}%)`;
console.log(
  `\n${String(total.places)} places: ${share(total.right)} right, ${share(total.kind)} of the other kind, ${share(total.missed)} missed. ${String(total.wrong)} wrong. Without a line: ${String(total.bareFound)} of ${String(total.bare)}.`,
);

function isOn([left, top, right, bottom]: Box, x: number, y: number, by: number): boolean {
  return x >= left - by && x <= right + by && y >= top - by && y <= bottom + by;
}

/** Green is right, blue the other kind, red wrong, and a yellow dot is missed. */
function picture(
  page: mupdf.PDFPage,
  found: readonly Found[],
  marks: readonly (Mark | undefined)[],
  missed: readonly number[][],
): Uint8Array {
  const scale = mupdf.Matrix.scale(1.6, 1.6);
  const map = page.toPixmap(scale, mupdf.ColorSpace.DeviceRGB);
  const draw = new mupdf.DrawDevice(mupdf.Matrix.identity, map);
  const fill = ([left, top, right, bottom]: Box, colour: number[], alpha: number) => {
    const shape = new mupdf.Path();
    shape.rect(left, top, right, bottom);
    draw.fillPath(shape, false, scale, mupdf.ColorSpace.DeviceRGB, colour as mupdf.Color, alpha);
  };
  const colours = {
    right: [0, 0.7, 0.2],
    'other kind': [0, 0.3, 1],
    wrong: [1, 0, 0],
    aside: [0.5, 0.5, 0.5],
  };
  for (const [at, { box }] of found.entries()) fill(box, colours[marks[at] ?? 'wrong'], 0.35);
  for (const [x = 0, y = 0] of missed) fill([x - 4, y - 4, x + 4, y + 4], [1, 0.75, 0], 1);
  draw.close();
  return map.asPNG().slice();
}
