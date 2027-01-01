import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { areaIn, type Area } from '../../../packages/pdf-core/src/redact/shapes.ts';
import { entriesOf, itemsOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { bytesOfFile, listed, root, type Listed } from '../edit-text/files.ts';
import { kindOf, met, sizeOf, walkPictures, type Drawn, type Where } from './pictures.ts';

/**
 * How pictures stand in the 110 public files, for docs/studies/edit-images.md. Four files at a time.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/spikes/edit-images/count.ts [part of a name] [--again]
 *
 * What was found is kept in spike-files/s46-images/count.json, and "--again" makes the tables from it.
 */
const PROCESSES = 4;
export const own = process.env.PDF_TOOLS_OUT ?? path.join(root, 'spike-files/s46-images');

/** One drawing of a picture on a page. */
export interface Row {
  readonly page: number;
  readonly where: Where;
  /** 0 for a picture in the content itself. */
  readonly object: number;
  readonly stencil: boolean;
  readonly soft: boolean;
  readonly hard: boolean;
  readonly key: boolean;
  readonly filter: string;
  /** Wide and high in dots. */
  readonly dots: readonly [number, number];
  /** Wide and high on the page, in points, as far as it is seen. */
  readonly wide: number;
  readonly high: number;
  /** The share of it that a limit or the edge of the page leaves. */
  readonly shown: number;
  readonly shapedClip: boolean;
  readonly maskAround: boolean;
  readonly mixed: boolean;
  /** In degrees, 0 when it is upright. */
  readonly turn: number;
  readonly mirrored: boolean;
  readonly slanted: boolean;
  readonly tagged: 'figure with text' | 'figure' | 'other' | 'decoration' | 'no';
  readonly layer: boolean;
  /** Pictures that touch and have a side in common are one for a person. The number of its group. */
  readonly group: number;
  /** Another picture lies over most of it, or under it. */
  readonly doubled: boolean;
  /** Letters that lie on it: painted later, painted before, and unseen ones. */
  readonly over: number;
  readonly under: number;
  readonly unseen: number;
  /** Whether the engine paints it at the same place. */
  readonly painted: boolean;
  /** How many things its own "q … Q" paints, as far out as the picture is alone: 0 when it has none. */
  readonly alone: boolean;
}
export interface Group {
  readonly page: number;
  readonly pieces: number;
  readonly wide: number;
  readonly high: number;
  /** Of the page. */
  readonly share: number;
  /** All its pieces are a few dots, drawn large: programs fill boxes with such pictures. */
  readonly isBox: boolean;
}
interface FileCount {
  readonly name: string;
  readonly set: Listed['set'];
  readonly pages: number;
  readonly rows: readonly Row[];
  readonly groups: readonly Group[];
  /** Pages with a drawing made of lines, and the largest such drawing of each. */
  readonly drawings: readonly { page: number; area: Area; paths: number }[];
  readonly objects: number;
  readonly neverDrawn: number;
  /** Objects whose bytes another object has too. */
  readonly twins: number;
  /** Drawn on one page at least, and named in the lists of other pages that do not draw them. */
  readonly listedElsewhere: number;
  readonly drawnOnPages: readonly number[];
  readonly withMetadata: number;
  readonly withAlternates: number;
  readonly withPrivate: number;
  readonly withExif: number;
  readonly thumbs: number;
  readonly versions: number;
  readonly signed: boolean;
  readonly tagged: boolean;
}

const near = (a: number, b: number, room = 1) => Math.abs(a - b) <= room;

/** What the tags say about each number of each page. */
function tagsOf(document: mupdf.PDFDocument): Map<string, { kind: string; hasText: boolean }> {
  const tags = new Map<string, { kind: string; hasText: boolean }>();
  const tree = document.getTrailer().get('Root', 'StructTreeRoot');
  if (!tree.isDictionary()) return tags;
  const roles = tree.get('RoleMap');
  const seen = new Set<number>();
  const visit = (
    one: mupdf.PDFObject,
    page: number,
    kind: string,
    hasText: boolean,
    depth: number,
  ) => {
    if (depth > 60) return;
    if (one.isNumber()) {
      tags.set(`${String(page)} ${String(one.asNumber())}`, { kind, hasText });
      return;
    }
    if (one.isArray()) {
      for (const inner of itemsOf(one)) visit(inner, page, kind, hasText, depth);
      return;
    }
    if (!one.isDictionary()) return;
    const number = one.asIndirect();
    if (number !== 0 && seen.has(number)) return;
    if (number !== 0) seen.add(number);
    const pg = one.get('Pg');
    const at = pg.isIndirect() ? pg.asIndirect() : page;
    const mcid = one.get('MCID');
    if (mcid.isNumber()) {
      visit(mcid, at, kind, hasText, depth + 1);
      return;
    }
    const type = one.get('S');
    let own = kind;
    if (type.isName()) {
      const name = type.asName();
      const role = roles.isDictionary() ? roles.get(name) : undefined;
      own = role?.isName() === true ? role.asName() : name;
    }
    const says = (key: string) => {
      const text = one.get(key);
      return text.isString() && text.asString().trim() !== '';
    };
    // Inside of a figure everything belongs to it.
    const isFigure = kind === 'Figure';
    visit(
      one.get('K'),
      at,
      isFigure ? 'Figure' : own,
      (isFigure && hasText) || says('Alt') || says('ActualText'),
      depth + 1,
    );
  };
  visit(tree.get('K'), 0, '', false, 0);
  return tags;
}

interface Painted {
  readonly area: Area;
  over: number;
  under: number;
  unseen: number;
  taken: boolean;
}

/** What the engine paints, in the units of the file. It shows what our own reading of the content missed. */
function paintedOn(page: mupdf.PDFPage): Painted[] {
  const back = mupdf.Matrix.invert(page.getTransform());
  const pictures: Painted[] = [];
  const letters: { x: number; y: number; isUnseen: boolean }[] = [];
  const addPicture = (matrix: mupdf.Matrix) => {
    const area = areaIn([0, 0, 1, 1], mupdf.Matrix.concat(matrix, back));
    const own: Painted = { area, over: 0, under: 0, unseen: 0, taken: false };
    for (const { x, y, isUnseen } of letters)
      if (holds(area, x, y)) own[isUnseen ? 'unseen' : 'under']++;
    pictures.push(own);
  };
  const holds = ([x0, y0, x1, y1]: Area, x: number, y: number) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const addText = (isUnseen: boolean) => (text: mupdf.Text, ctm: mupdf.Matrix) => {
    const all = mupdf.Matrix.concat(ctm, back);
    text.walk({
      showGlyph: (_font, trm) => {
        const [x, y] = [
          trm[4] * all[0] + trm[5] * all[2] + all[4],
          trm[4] * all[1] + trm[5] * all[3] + all[5],
        ];
        letters.push({ x, y, isUnseen });
        for (const one of pictures) if (holds(one.area, x, y)) one[isUnseen ? 'unseen' : 'over']++;
      },
    });
  };
  const device = new mupdf.Device({
    fillImage: (_image: mupdf.Image, ctm: mupdf.Matrix) => {
      addPicture(ctm);
    },
    fillImageMask: (_image: mupdf.Image, ctm: mupdf.Matrix) => {
      addPicture(ctm);
    },
    clipImageMask: (_image: mupdf.Image, ctm: mupdf.Matrix) => {
      addPicture(ctm);
    },
    fillText: addText(false),
    strokeText: (text: mupdf.Text, _stroke: mupdf.StrokeState, ctm: mupdf.Matrix) => {
      addText(false)(text, ctm);
    },
    ignoreText: addText(true),
  });
  page.runPageContents(device, mupdf.Matrix.identity);
  device.close();
  device.destroy();
  return pictures;
}

/** Numbers of the groups: things that are joined have the same one. */
class Groups {
  readonly #parents: number[];
  constructor(count: number) {
    this.#parents = Array.from({ length: count }, (_, at) => at);
  }
  of(at: number): number {
    let one = at;
    while (this.#parents[one] !== one) one = this.#parents[one] ?? one;
    this.#parents[at] = one;
    return one;
  }
  join(a: number, b: number): void {
    this.#parents[this.of(a)] = this.of(b);
  }
}

/** Strips and tiles: they touch, and the sides along which they touch are as long. */
const belongTogether = (a: Area, b: Area) => {
  const beside = (near(a[2], b[0]) || near(b[2], a[0])) && near(a[1], b[1]) && near(a[3], b[3]);
  const above = (near(a[3], b[1]) || near(b[3], a[1])) && near(a[0], b[0]) && near(a[2], b[2]);
  return beside || above;
};
const isOver = (a: Area, b: Area) => {
  const both = sizeOf(met(a, b));
  return both > 0.7 * sizeOf(a) && both > 0.7 * sizeOf(b);
};

const CELL = 6;
/** Shapes with slanted or round sides that lie close together, such as a chart, a map or a logo. */
function largestDrawing(shapes: readonly { area: Area; isDrawing: boolean }[], page: Area) {
  const [width, height] = [page[2] - page[0], page[3] - page[1]];
  const [columns, rows] = [Math.ceil(width / CELL) + 1, Math.ceil(height / CELL) + 1];
  if (columns * rows > 1e6) return undefined;
  const cells = new Uint8Array(columns * rows);
  const used = shapes
    .filter(({ area }) => sizeOf(area) < 0.8 * width * height)
    .map(({ area, isDrawing }) => {
      const at = (value: number, from: number, most: number) =>
        Math.min(most - 1, Math.max(0, Math.floor((value - from) / CELL)));
      return {
        isDrawing,
        area,
        box: [
          at(area[0], page[0], columns),
          at(area[1], page[1], rows),
          at(area[2], page[0], columns),
          at(area[3], page[1], rows),
        ] as const,
      };
    });
  for (const { box } of used)
    for (let y = box[1]; y <= box[3]; y++)
      cells.fill(1, y * columns + box[0], y * columns + box[2] + 1);
  const groups = new Groups(columns * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      const at = y * columns + x;
      if (cells[at] !== 1) continue;
      if (x + 1 < columns && cells[at + 1] === 1) groups.join(at, at + 1);
      if (y + 1 < rows && cells[at + columns] === 1) groups.join(at, at + columns);
    }
  const found = new Map<number, { area: Area; paths: number }>();
  for (const { box, area, isDrawing } of used) {
    const key = groups.of(box[1] * columns + box[0]);
    const last = found.get(key);
    const all: Area =
      last === undefined
        ? area
        : [
            Math.min(area[0], last.area[0]),
            Math.min(area[1], last.area[1]),
            Math.max(area[2], last.area[2]),
            Math.max(area[3], last.area[3]),
          ];
    found.set(key, { area: all, paths: (last?.paths ?? 0) + (isDrawing ? 1 : 0) });
  }
  return [...found.values()]
    .filter(({ area, paths }) => paths >= 5 && area[2] - area[0] >= 60 && area[3] - area[1] >= 60)
    .sort((a, b) => sizeOf(b.area) - sizeOf(a.area))[0];
}

/** Whether a picture could be taken with its limits: nothing else is painted in its own "q … Q". */
const isAlone = ({ block }: Drawn) => block.paints === 1;

function countFile(one: Listed): FileCount {
  const document = new mupdf.PDFDocument(bytesOfFile(one));
  const tags = tagsOf(document);
  const rows: Row[] = [];
  const groups: Group[] = [];
  const drawings: { page: number; area: Area; paths: number }[] = [];
  const pagesOf = new Map<number, Set<number>>();
  const listedOn = new Map<number, Set<number>>();
  const pages = document.countPages();
  let thumbs = 0;
  for (let at = 0; at < pages; at++) {
    const object = document.findPage(at);
    if (!object.get('Thumb').isNull()) thumbs++;
    const names = object.getInheritable('Resources');
    if (names.isDictionary())
      for (const [, image] of entriesOf(names.get('XObject')))
        if (image.isStream() && image.get('Subtype').toString() === '/Image')
          listedOn.set(image.asIndirect(), (listedOn.get(image.asIndirect()) ?? new Set()).add(at));
    const box = itemsOf(
      object.getInheritable('CropBox').isArray()
        ? object.getInheritable('CropBox')
        : object.getInheritable('MediaBox'),
    ).map((side) => side.asNumber());
    const [x0 = 0, y0 = 0, x1 = 612, y1 = 792] = box;
    const paper: Area = [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];

    const drawn: Drawn[] = [];
    const shapes: { area: Area; isDrawing: boolean }[] = [];
    walkPictures(object, {
      onPicture: (picture) => drawn.push(picture),
      onShape: (area, isDrawing) => shapes.push({ area, isDrawing }),
    });
    const drawing = largestDrawing(shapes, paper);
    if (drawing !== undefined) drawings.push({ page: at, ...drawing });
    if (drawn.length === 0) continue;

    for (const { object: picture } of drawn)
      if (picture !== undefined)
        pagesOf.set(picture.asIndirect(), (pagesOf.get(picture.asIndirect()) ?? new Set()).add(at));
    const onPage = drawn.filter(({ where }) => where === 'page' || where === 'form');
    const loaded = document.loadPage(at);
    const painted = onPage.length === 0 ? [] : paintedOn(loaded);
    loaded.destroy();
    const seen = onPage.map(({ area, clip }) => met(met(area, paper), clip ?? paper));
    const joined = new Groups(onPage.length);
    const doubled = new Set<number>();
    const few = onPage.length <= 3000 ? onPage.length : 0;
    for (let a = 0; a < few; a++)
      for (let b = a + 1; b < few; b++) {
        const [one, two] = [onPage[a]?.area, onPage[b]?.area];
        if (one === undefined || two === undefined) continue;
        if (belongTogether(one, two)) joined.join(a, b);
        else if (isOver(one, two)) {
          doubled.add(a).add(b);
          joined.join(a, b);
        }
      }
    const together = new Map<number, { pieces: number; area: Area }>();
    for (const [nth, area] of seen.entries()) {
      const key = joined.of(nth);
      const last = together.get(key);
      if (sizeOf(area) === 0 && last !== undefined) continue;
      together.set(key, {
        pieces: (last?.pieces ?? 0) + 1,
        area:
          last === undefined || sizeOf(last.area) === 0
            ? area
            : [
                Math.min(area[0], last.area[0]),
                Math.min(area[1], last.area[1]),
                Math.max(area[2], last.area[2]),
                Math.max(area[3], last.area[3]),
              ],
      });
    }
    const numbers = new Map<number, number>();
    for (const [key, { pieces, area }] of together) {
      numbers.set(key, groups.length);
      const size = [Math.max(0, area[2] - area[0]), Math.max(0, area[3] - area[1])] as const;
      groups.push({
        page: at,
        pieces,
        wide: size[0],
        high: size[1],
        share: sizeOf(area) / sizeOf(paper),
        isBox: onPage.every(
          (one, nth) => joined.of(nth) !== key || Math.max(...kindOf(one).dots) <= DOTS,
        ),
      });
    }
    for (const picture of drawn) {
      const nth = onPage.indexOf(picture);
      const area = nth < 0 ? picture.area : (seen[nth] ?? picture.area);
      const [a, b, c, d] = picture.matrix;
      const found = painted.find(
        (one) => !one.taken && one.area.every((side, k) => near(side, picture.area[k] ?? 0, 0.5)),
      );
      if (found !== undefined) found.taken = true;
      const kind = kindOf(picture);
      const tag =
        picture.marks.mcid === undefined
          ? undefined
          : tags.get(`${String(object.asIndirect())} ${String(picture.marks.mcid)}`);
      const turn = (Math.round((Math.atan2(b, a) * 180) / Math.PI) + 360) % 360;
      const isMirrored = a * d - b * c < 0;
      rows.push({
        page: at,
        where: picture.where,
        object: picture.object?.asIndirect() ?? 0,
        stencil: kind.isStencil,
        soft: kind.hasSoftMask,
        hard: kind.hasHardMask,
        key: kind.hasKeyMask,
        filter: kind.filter,
        dots: kind.dots,
        wide: Math.max(0, area[2] - area[0]),
        high: Math.max(0, area[3] - area[1]),
        shown: sizeOf(area) / (sizeOf(picture.area) || 1),
        shapedClip: picture.hasShapedClip,
        maskAround: picture.hasMaskAround,
        mixed: picture.isMixed,
        // A mirrored picture is turned by half as well when it stands on its head.
        turn: isMirrored && turn === 180 ? 0 : turn,
        mirrored: isMirrored,
        slanted: Math.abs(a * c + b * d) > 0.01 * Math.hypot(a, b) * Math.hypot(c, d),
        tagged: picture.marks.isArtifact
          ? 'decoration'
          : tag === undefined
            ? picture.marks.hasLabel
              ? 'other'
              : 'no'
            : tag.kind === 'Figure'
              ? tag.hasText
                ? 'figure with text'
                : 'figure'
              : 'other',
        layer: picture.marks.isInLayer || picture.object?.get('OC').isNull() === false,
        group: nth < 0 ? -1 : (numbers.get(joined.of(nth)) ?? -1),
        doubled: doubled.has(nth),
        over: found?.over ?? 0,
        under: found?.under ?? 0,
        unseen: found?.unseen ?? 0,
        painted: found !== undefined,
        alone: isAlone(picture),
      });
    }
  }

  const byBytes = new Map<string, number[]>();
  const counts = {
    objects: 0,
    neverDrawn: 0,
    withMetadata: 0,
    withAlternates: 0,
    withPrivate: 0,
    withExif: 0,
    listedElsewhere: 0,
  };
  const masks = new Set<number>();
  const images: number[] = [];
  for (let number = 1; number < document.countObjects(); number++) {
    const image = document.newIndirect(number);
    if (!image.isStream() || image.get('Subtype').toString() !== '/Image') continue;
    images.push(number);
    for (const key of ['SMask', 'Mask'])
      if (image.get(key).isStream()) masks.add(image.get(key).asIndirect());
  }
  for (const number of images) {
    if (masks.has(number)) continue;
    const image = document.newIndirect(number);
    counts.objects++;
    const at = pagesOf.get(number);
    if (at === undefined) counts.neverDrawn++;
    else if ([...(listedOn.get(number) ?? [])].some((page) => !at.has(page)))
      counts.listedElsewhere++;
    if (!image.get('Metadata').isNull()) counts.withMetadata++;
    if (!image.get('Alternates').isNull()) counts.withAlternates++;
    if (!image.get('PieceInfo').isNull() || !image.get('OPI').isNull()) counts.withPrivate++;
    const raw = Buffer.from(image.readRawStream().asUint8Array());
    if (/DCT/.test(image.get('Filter').toString()) && raw.subarray(0, 65536).includes('Exif\0\0'))
      counts.withExif++;
    const key = createHash('sha256').update(raw).digest('hex');
    byBytes.set(key, [...(byBytes.get(key) ?? []), number]);
  }
  const fields = document.getTrailer().get('Root', 'AcroForm', 'Fields');
  return {
    ...{ name: one.name, set: one.set, pages, rows, groups, drawings, thumbs, ...counts },
    twins: [...byBytes.values()].reduce((sum, { length }) => sum + (length > 1 ? length : 0), 0),
    drawnOnPages: [...pagesOf].filter(([number]) => number !== 0).map(([, set]) => set.size),
    versions: document.countVersions() - 1,
    signed: isSigned(itemsOf(fields)),
    tagged: tags.size > 0,
  };
}
const isSigned = (fields: readonly mupdf.PDFObject[], depth = 0): boolean =>
  fields.some(
    (field) =>
      (field.get('FT').toString() === '/Sig' && !field.get('V').isNull()) ||
      (depth < 8 && isSigned(itemsOf(field.get('Kids')), depth + 1)),
  );

const sum = <T>(items: readonly T[], of: (item: T) => number) =>
  items.reduce((all, one) => all + of(one), 0);
const percent = (part: number, all: number) =>
  all === 0 ? '-' : `${((100 * part) / all).toFixed(part / all < 0.1 ? 1 : 0)}%`;

export const DOTS = 3;
/** At least this wide and high, a third of an inch, somebody can want to change it. */
export const SEEN = 24;
/** Of the page. More than that is a scan or a background. */
export const WHOLE = 0.8;

/** What a person would point at. */
export const isPointed = ({ wide, high, share, isBox }: Group) =>
  wide >= SEEN && high >= SEEN && share < WHOLE && !isBox;

function show(results: readonly FileCount[]): void {
  const table: Record<string, Record<string, string | number>> = {};
  for (const set of ['public', 'five languages'] as const) {
    const files = results.filter((one) => one.set === set);
    const put = (row: string, value: string | number) => ((table[row] ??= {})[set] = value);
    const onPages = files.flatMap(({ rows }) =>
      rows.filter(({ where }) => where === 'page' || where === 'form'),
    );
    const groups = files.flatMap((file) => file.groups.map((group) => ({ ...group, file })));
    const rowsOf = files.map(({ rows }) => rows);
    put('files', files.length);
    put(
      'pages',
      sum(files, ({ pages }) => pages),
    );
    put('files with a picture', rowsOf.filter((rows) => rows.length > 0).length);
    put(
      'pages with a picture',
      sum(files, ({ rows }) => new Set(rows.map(({ page }) => page)).size),
    );
    put(
      "pages with a picture of a person's size",
      sum(files, (file) => new Set(file.groups.filter(isPointed).map(({ page }) => page)).size),
    );
    put('files with one', files.filter((file) => file.groups.some(isPointed)).length);
    put(
      'pages that are one picture',
      sum(
        files,
        (file) =>
          new Set(file.groups.filter(({ share }) => share >= WHOLE).map(({ page }) => page)).size,
      ),
    );
    put(
      'files with such pages',
      files.filter((file) => file.groups.some(({ share }) => share >= WHOLE)).length,
    );
    put(
      'pages with a drawing of lines',
      sum(files, ({ drawings }) => drawings.length),
    );
    put('files with one of lines', files.filter(({ drawings }) => drawings.length > 0).length);
    for (const where of ['page', 'form', 'mask', 'note', 'pattern', 'letter'] as const)
      put(
        `drawn by: ${where}`,
        sum(rowsOf, (rows) => rows.filter((row) => row.where === where).length),
      );
    put(
      'the engine paints it there',
      percent(onPages.filter(({ painted }) => painted).length, onPages.length),
    );
    put('groups', groups.length);
    put('- small', groups.filter(({ wide, high }) => wide < SEEN || high < SEEN).length);
    put('- whole page', groups.filter(({ share }) => share >= WHOLE).length);

    // From here on: what a person would point at.
    const pointed = groups.filter(isPointed);
    put(
      '- boxes of a few dots',
      groups.filter(({ isBox, wide, high }) => isBox && wide >= SEEN && high >= SEEN).length,
    );
    put('pictures to point at', pointed.length);
    put(
      '- in several pieces',
      percent(pointed.filter(({ pieces }) => pieces > 1).length, pointed.length),
    );
    put('- most pieces', Math.max(0, ...pointed.map(({ pieces }) => pieces)));
    const members = new Map<Group, Row[]>();
    for (const file of files) {
      const own = file.rows.filter(({ group }) => group >= 0);
      const lists = new Map<number, Row[]>();
      for (const row of own) lists.set(row.group, [...(lists.get(row.group) ?? []), row]);
      for (const group of groups)
        if (group.file === file)
          members.set(
            group,
            lists.get(
              file.groups.findIndex(
                (one) =>
                  one.page === group.page &&
                  one.wide === group.wide &&
                  one.high === group.high &&
                  one.share === group.share &&
                  one.pieces === group.pieces,
              ),
            ) ?? [],
          );
    }
    const share = (name: string, is: (row: Row) => boolean) => {
      const hits = pointed.filter((group) => (members.get(group) ?? []).some(is));
      put(
        `- ${name}`,
        `${percent(hits.length, pointed.length)} (${String(hits.length)} in ${String(new Set(hits.map(({ file }) => file)).size)} files)`,
      );
    };
    share('in the content itself', ({ object }) => object === 0);
    share('in a form', ({ where }) => where === 'form');
    share('stencil', ({ stencil }) => stencil);
    share('soft mask', ({ soft }) => soft);
    share('hard mask', ({ hard }) => hard);
    share('key colour', ({ key }) => key);
    share('mask set around it', ({ maskAround }) => maskAround);
    share('see-through or mixed', ({ mixed }) => mixed);
    share('cut by a limit', ({ shown }) => shown < 0.98);
    share('limit that is no rectangle', ({ shapedClip }) => shapedClip);
    share('turned', ({ turn }) => turn !== 0);
    share('mirrored', ({ mirrored }) => mirrored);
    share('slanted', ({ slanted }) => slanted);
    share('over or under another', ({ doubled }) => doubled);
    share('letters on it', ({ over }) => over > 0);
    share('letters under it', ({ under }) => under > 0);
    share('unseen letters', ({ unseen }) => unseen > 0);
    share('in a layer', ({ layer }) => layer);
    for (const tag of ['figure with text', 'figure', 'other', 'decoration', 'no'] as const)
      share(`tags: ${tag}`, ({ tagged }) => tagged === tag);
    share('alone in its q Q', ({ alone }) => alone);
    for (const filter of ['DCT', 'JPX', 'CCITTFax', 'JBIG2', 'Flate', 'none'])
      share(filter, (row) => row.filter.includes(filter));
    share(
      'same picture on other pages',
      (row) =>
        row.object !== 0 &&
        (files
          .find(({ rows }) => rows.includes(row))
          ?.rows.some((other) => other.object === row.object && other.page !== row.page) ??
          false),
    );
    share(
      'same picture again on the page',
      (row) =>
        row.object !== 0 &&
        (files
          .find(({ rows }) => rows.includes(row))
          ?.rows.filter((other) => other.object === row.object && other.page === row.page).length ??
          0) > 1,
    );

    put(
      'picture objects',
      sum(files, ({ objects }) => objects),
    );
    for (const key of [
      'neverDrawn',
      'twins',
      'listedElsewhere',
      'withMetadata',
      'withAlternates',
      'withPrivate',
      'withExif',
    ] as const)
      put(
        `- ${key}`,
        `${String(sum(files, (file) => file[key]))} in ${String(files.filter((file) => file[key] > 0).length)} files`,
      );
    put(
      '- on several pages',
      `${String(sum(files, (file) => file.drawnOnPages.filter((count) => count > 1).length))} in ${String(files.filter((file) => file.drawnOnPages.some((count) => count > 1)).length)} files`,
    );
    put(
      'pages with a thumbnail',
      `${String(sum(files, ({ thumbs }) => thumbs))} in ${String(files.filter(({ thumbs }) => thumbs > 0).length)} files`,
    );
    put('files with earlier versions', files.filter(({ versions }) => versions > 0).length);
    put('files signed', files.filter(({ signed }) => signed).length);
    put('files with tags', files.filter(({ tagged }) => tagged).length);
  }
  console.table(table);
}

if (process.send && process.argv[1] === import.meta.filename) {
  process.once('message', (one: Listed) => {
    process.send?.(countFile(one), () => process.exit(0));
  });
} else if (process.argv[1] === import.meta.filename) {
  mkdirSync(own, { recursive: true });
  const kept = path.join(own, 'count.json');
  const part = process.argv[2]?.startsWith('--') === false ? process.argv[2] : '';
  let results: FileCount[] = [];
  const failed: string[] = [];
  if (process.argv.includes('--again'))
    results = JSON.parse(readFileSync(kept, 'utf8')) as FileCount[];
  else {
    const queue = listed().filter(({ name }) => name.includes(part));
    await Promise.all(
      Array.from({ length: PROCESSES }, async () => {
        for (let one = queue.shift(); one !== undefined; one = queue.shift()) {
          const file = one;
          await new Promise<void>((resolve) => {
            const child = fork(import.meta.filename, {
              stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
            });
            const before = results.length;
            child.on('message', (result) => results.push(result as FileCount));
            child.on('exit', () => {
              if (results.length === before) failed.push(file.name);
              resolve();
            });
            child.send(file);
          });
        }
      }),
    );
    results.sort((a, b) => a.name.localeCompare(b.name));
    if (part === '') writeFileSync(kept, JSON.stringify(results));
  }
  show(results.filter(({ name }) => name.includes(part)));
  console.log(`Files that could not be read: ${String(failed.length)}`, failed);
  if (failed.length > 0) process.exitCode = 1;
}
