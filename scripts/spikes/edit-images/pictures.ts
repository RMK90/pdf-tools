import type * as mupdf from 'mupdf';
import type { Content } from '../../../packages/pdf-core/src/lines/walk.ts';
import {
  latin,
  nameOf,
  numberOf,
  readOperators,
  type Token,
} from '../../../packages/pdf-core/src/redact/content.ts';
import {
  areaIn,
  IDENTITY,
  joined,
  type Area,
  type Six,
} from '../../../packages/pdf-core/src/redact/shapes.ts';
import {
  bytesOf,
  contentOf,
  itemsOf,
  looksOf,
} from '../../../packages/pdf-core/src/redact/walk.ts';

type PDFObject = mupdf.PDFObject;

/**
 * What draws a picture: the page, a form on it, a mask that the content sets, a note or field, a tile of a
 * pattern, or a letter.
 */
export type Where = 'page' | 'form' | 'mask' | 'note' | 'pattern' | 'letter';

/** A "q … Q" of the content, or the whole of it. */
export interface Block {
  readonly start: number;
  /** Behind its "q", where a new matrix can stand. */
  readonly inside: number;
  readonly parent: Block | undefined;
  /** How many instructions in it paint something. */
  paints: number;
  /** Matrix and limit at its beginning. */
  readonly matrix: Six;
  readonly clip: Area | undefined;
  /** A mask that was set before it and holds in it. */
  readonly hasMaskAround: boolean;
  end: number;
}

/** Where a form is drawn, for the pictures in it. */
export interface DrawnForm {
  readonly start: number;
  readonly end: number;
  readonly matrix: Six;
  readonly clip: Area | undefined;
  readonly hasMaskAround: boolean;
  readonly block: Block;
}
export const formPlaces = new WeakMap<Content, DrawnForm>();

export interface Marks {
  /** The number for screen readers, the nearest one. */
  readonly mcid: number | undefined;
  readonly isArtifact: boolean;
  readonly hasLabel: boolean;
  /** It belongs to a layer that can be switched off. */
  readonly isInLayer: boolean;
}

/** A picture, each time that a page draws it. */
export interface Drawn {
  readonly content: Content;
  readonly where: Where;
  /** The object of the picture. Undefined for one that stands in the content itself. */
  readonly object: PDFObject | undefined;
  readonly name: Token | undefined;
  /** Its entries, for one in the content: words of them, such as "ImageMask". */
  readonly entries: ReadonlySet<string>;
  readonly start: number;
  readonly end: number;
  readonly matrix: Six;
  readonly area: Area;
  /** Outside of this nothing is seen. Only the box around the limit, whatever its shape. */
  readonly clip: Area | undefined;
  /** A limit that is no upright rectangle. */
  readonly hasShapedClip: boolean;
  /** A mask, a transparency or a way of mixing that the content sets around it. */
  readonly hasMaskAround: boolean;
  readonly isMixed: boolean;
  readonly marks: Marks;
  readonly block: Block;
  readonly depth: number;
}

export interface Seen {
  readonly onPicture: (drawn: Drawn) => void;
  /** Other things that are painted: words, and shapes with whether they have slanted or round sides. */
  readonly onShape?: (area: Area, isDrawing: boolean, parts: number) => void;
}

const UNMARKED: Marks = { mcid: undefined, isArtifact: false, hasLabel: false, isInLayer: false };
const DEEPEST = 12;
const PAINTS = new Set([
  ...['f', 'F', 'f*', 'S', 's', 'B', 'B*', 'b', 'b*', 'sh', 'Tj', 'TJ', "'", '"', 'Do', 'BI'],
]);

interface State {
  ctm: Six;
  clip: Area | undefined;
  hasShapedClip: boolean;
  hasMaskAround: boolean;
  isMixed: boolean;
  isType3: PDFObject | undefined;
}

export const sixOf = (value: PDFObject): Six => {
  const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = itemsOf(value).map((one) =>
    one.isNumber() ? one.asNumber() : 0,
  );
  return value.isArray() ? [a, b, c, d, e, f] : IDENTITY;
};

export const met = (one: Area | undefined, other: Area): Area =>
  one === undefined
    ? other
    : [
        Math.max(one[0], other[0]),
        Math.max(one[1], other[1]),
        Math.min(one[2], other[2]),
        Math.min(one[3], other[3]),
      ];
export const sizeOf = ([x0, y0, x1, y1]: Area) => Math.max(0, x1 - x0) * Math.max(0, y1 - y0);

/** Every picture of a page, in the order in which they are painted. Tiles and letters count once a page. */
export function walkPictures(page: PDFObject, seen: Seen): void {
  const resources = page.getInheritable('Resources');
  const known = new Set<string>();
  const walk = (content: Content, where: Where, start: State, around: Marks, depth: number) => {
    walkContent(content, where, start, around, depth, seen, known, walk);
  };
  const start: State = {
    ctm: IDENTITY,
    clip: undefined,
    hasShapedClip: false,
    hasMaskAround: false,
    isMixed: false,
    isType3: undefined,
  };
  walk({ bytes: contentOf(page), form: 0, resources }, 'page', start, UNMARKED, 0);
  for (const note of itemsOf(page.get('Annots')))
    for (const look of looksOf(note)) {
      const own = look.get('Resources');
      // Its place on the page does not matter for counting.
      walk(
        {
          bytes: bytesOf(look),
          form: look.asIndirect(),
          resources: own.isDictionary() ? own : resources,
        },
        'note',
        start,
        UNMARKED,
        1,
      );
    }
}

type Walk = (content: Content, where: Where, start: State, around: Marks, depth: number) => void;

function walkContent(
  content: Content,
  where: Where,
  start: State,
  around: Marks,
  depth: number,
  seen: Seen,
  known: Set<string>,
  walk: Walk,
): void {
  const { bytes, resources } = content;
  const inResources = (kind: string, name: string): PDFObject | undefined => {
    const found = resources.isDictionary() ? resources.get(kind, name) : undefined;
    return found?.isNull() === false ? found : undefined;
  };
  const saved: State[] = [];
  let state = { ...start };
  const marks: Marks[] = [around];
  const now = () => marks.at(-1) ?? around;
  let block: Block = {
    start: 0,
    inside: 0,
    parent: undefined,
    paints: 0,
    matrix: start.ctm,
    clip: start.clip,
    hasMaskAround: start.hasMaskAround,
    end: bytes.length,
  };
  let points: (readonly [number, number])[] = [];
  let [isSlanted, isLimit, parts] = [false, false, 0];
  const endPath = (paints: boolean) => {
    const area = areaAround(points);
    if (isLimit) {
      state.clip = met(state.clip, area);
      if (isSlanted) state.hasShapedClip = true;
    }
    if (paints && points.length > 0) seen.onShape?.(met(state.clip, area), isSlanted, parts);
    [points, isSlanted, isLimit, parts] = [[], false, false, 0];
  };
  const add = (x: number, y: number) => {
    const [a, b, c, d, e, f] = state.ctm;
    points.push([a * x + c * y + e, b * x + d * y + f]);
  };
  const isUpright = () => {
    const [[x0, y0] = [0, 0], [x1, y1] = [0, 0]] = points.slice(-2);
    return Math.abs(x0 - x1) < 0.1 || Math.abs(y0 - y1) < 0.1;
  };

  readOperators(bytes, (operator, operands, from, to) => {
    const [first] = operands;
    const number = (at: number) => numberOf(bytes, operands[at]);
    if (PAINTS.has(operator))
      for (let one: Block | undefined = block; one !== undefined; one = one.parent) one.paints++;
    const drawn = (object: PDFObject | undefined, name: Token | undefined) => {
      const entries = new Set(
        operator === 'BI'
          ? operands.filter(({ kind }) => kind === 'name').map((one) => nameOf(bytes, one))
          : [],
      );
      const area = areaIn([0, 0, 1, 1], state.ctm);
      seen.onPicture({
        ...{ content, where, object, name, entries, start: from, end: to, area, block, depth },
        matrix: state.ctm,
        clip: state.clip,
        hasShapedClip: state.hasShapedClip,
        hasMaskAround: state.hasMaskAround,
        isMixed: state.isMixed,
        marks: now(),
      });
    };
    switch (operator) {
      case 'q':
        saved.push({ ...state });
        block = {
          start: from,
          inside: to,
          parent: block,
          paints: 0,
          matrix: state.ctm,
          clip: state.clip,
          hasMaskAround: state.hasMaskAround,
          end: bytes.length,
        };
        return;
      case 'Q':
        state = saved.pop() ?? state;
        block.end = to;
        block = block.parent ?? block;
        return;
      case 'cm':
        state.ctm = joined(
          [number(0), number(1), number(2), number(3), number(4), number(5)],
          state.ctm,
        );
        return;
      case 'gs': {
        const set =
          first?.kind === 'name' ? inResources('ExtGState', nameOf(bytes, first)) : undefined;
        if (set?.isDictionary() !== true) return;
        const mask = set.get('SMask');
        if (!mask.isNull()) state.hasMaskAround = mask.isDictionary();
        const group = mask.isDictionary() ? mask.get('G') : undefined;
        const key = `mask ${String(group?.asIndirect())}`;
        if (group?.isStream() === true && depth < DEEPEST && !known.has(key)) {
          known.add(key);
          const inner = group.get('Resources');
          walk(
            {
              bytes: bytesOf(group),
              form: group.asIndirect(),
              resources: inner.isDictionary() ? inner : resources,
            },
            where === 'page' || where === 'form' ? 'mask' : where,
            { ...start, ctm: joined(sixOf(group.get('Matrix')), state.ctm) },
            now(),
            depth + 1,
          );
        }
        const [alpha, mode] = [set.get('ca'), set.get('BM')];
        if (!alpha.isNull() || !mode.isNull())
          state.isMixed =
            (alpha.isNumber() && alpha.asNumber() < 1) ||
            (!mode.isNull() && !/Normal|Compatible/.test(mode.toString()));
        return;
      }
      case 'BMC':
      case 'BDC': {
        const names = operands
          .filter(({ kind }) => kind === 'name')
          .map((one) => nameOf(bytes, one));
        const list =
          names.length === 2 && operands.length === 2
            ? inResources('Properties', names[1] ?? '')
            : undefined;
        const at = operands.findIndex(
          (one) => one.kind === 'name' && nameOf(bytes, one) === 'MCID',
        );
        const far = list?.isDictionary() === true ? list.get('MCID') : undefined;
        const has = (key: string) => names.includes(key) || list?.get(key).isNull() === false;
        const last = now();
        marks.push({
          mcid: at > 0 ? number(at + 1) : far?.isNumber() === true ? far.asNumber() : last.mcid,
          isArtifact: last.isArtifact || names[0] === 'Artifact',
          hasLabel: last.hasLabel || has('ActualText') || has('Alt'),
          isInLayer: last.isInLayer || (names[0] === 'OC' && operator === 'BDC'),
        });
        return;
      }
      case 'EMC':
        if (marks.length > 1) marks.pop();
        return;
      case 're': {
        const [x, y, width, height] = [number(0), number(1), number(2), number(3)];
        add(x, y);
        add(x + width, y);
        if (!isUpright()) isSlanted = true;
        add(x + width, y + height);
        add(x, y + height);
        parts++;
        return;
      }
      case 'm':
        add(number(0), number(1));
        parts++;
        return;
      case 'l':
        add(number(0), number(1));
        if (!isUpright()) isSlanted = true;
        parts++;
        return;
      case 'c':
      case 'v':
      case 'y':
        for (let at = 0; at + 1 < operands.length; at += 2) add(number(at), number(at + 1));
        isSlanted = true;
        parts++;
        return;
      case 'W':
      case 'W*':
        isLimit = true;
        return;
      case 'n':
        endPath(false);
        return;
      case 'f':
      case 'F':
      case 'f*':
      case 'S':
      case 's':
      case 'B':
      case 'B*':
      case 'b':
      case 'b*':
        endPath(true);
        return;
      case 'BI':
        drawn(undefined, undefined);
        return;
      case 'Tf': {
        const font = first?.kind === 'name' ? inResources('Font', nameOf(bytes, first)) : undefined;
        state.isType3 = font?.get('Subtype').toString() === '/Type3' ? font : undefined;
        return;
      }
      case 'Tj':
      case 'TJ':
      case "'":
      case '"': {
        const font = state.isType3;
        if (font === undefined || depth >= DEEPEST) return;
        const key = `letter ${String(font.asIndirect())}`;
        if (known.has(key)) return;
        known.add(key);
        const own = font.get('Resources');
        const procedures = font.get('CharProcs');
        const list: PDFObject[] = [];
        if (procedures.isDictionary()) procedures.forEach((one) => list.push(one));
        for (const one of list)
          if (one.isStream())
            walk(
              {
                bytes: bytesOf(one),
                form: one.asIndirect(),
                resources: own.isDictionary() ? own : resources,
              },
              'letter',
              { ...state, isType3: undefined },
              now(),
              depth + 1,
            );
        return;
      }
      case 'scn':
      case 'SCN': {
        const last = operands.at(-1);
        if (last?.kind !== 'name' || depth >= DEEPEST) return;
        const pattern = inResources('Pattern', nameOf(bytes, last));
        if (pattern?.isStream() !== true) return;
        const key = `tile ${String(pattern.asIndirect())}`;
        if (known.has(key)) return;
        known.add(key);
        const own = pattern.get('Resources');
        walk(
          {
            bytes: bytesOf(pattern),
            form: pattern.asIndirect(),
            resources: own.isDictionary() ? own : resources,
          },
          'pattern',
          { ...start, ctm: sixOf(pattern.get('Matrix')) },
          now(),
          depth + 1,
        );
        return;
      }
      case 'Do': {
        if (first?.kind !== 'name') return;
        const object = inResources('XObject', nameOf(bytes, first));
        if (object?.isStream() !== true) return;
        const kind = object.get('Subtype').toString();
        if (kind === '/Image') drawn(object, first);
        if (kind !== '/Form' || depth >= DEEPEST) return;
        const own = object.get('Resources');
        const inPage = joined(sixOf(object.get('Matrix')), state.ctm);
        const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = itemsOf(object.get('BBox')).map((one) =>
          one.isNumber() ? one.asNumber() : 0,
        );
        const last = now();
        const inner: Content = {
          bytes: bytesOf(object),
          form: object.asIndirect(),
          resources: own.isDictionary() ? own : resources,
          drawnBy: { content, name: first, object },
        };
        const { ctm: matrix, clip, hasMaskAround } = state;
        formPlaces.set(inner, { start: from, end: to, matrix, clip, hasMaskAround, block });
        walk(
          inner,
          where === 'page' ? 'form' : where,
          { ...state, ctm: inPage, clip: met(state.clip, areaIn([x0, y0, x1, y1], inPage)) },
          object.get('OC').isNull() ? last : { ...last, isInLayer: true },
          depth + 1,
        );
      }
    }
  });
}

const areaAround = (points: readonly (readonly [number, number])[]): Area => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) {
    [x0, y0] = [Math.min(x0, x), Math.min(y0, y)];
    [x1, y1] = [Math.max(x1, x), Math.max(y1, y)];
  }
  return points.length === 0 ? [0, 0, 0, 0] : [x0, y0, x1, y1];
};

/** What a picture is made of, by its entries. */
export function kindOf(drawn: Drawn) {
  const { object, entries, content } = drawn;
  const words =
    object === undefined
      ? latin(content.bytes, drawn.start, Math.min(drawn.end, drawn.start + 300))
      : '';
  const get = (key: string) => object?.get(key);
  const mask = get('Mask');
  const side = (key: string, short: string) =>
    object === undefined
      ? Number(new RegExp(`/(?:${short}|${key})\\s+(\\d+)`).exec(words)?.[1] ?? 0)
      : object.get(key).asNumber();
  return {
    /** In dots. */
    dots: [side('Width', 'W'), side('Height', 'H')] as const,
    isInline: object === undefined,
    isStencil:
      object === undefined
        ? (entries.has('IM') || entries.has('ImageMask')) && /(?:IM|ImageMask)\s+true/.test(words)
        : get('ImageMask')?.toString() === 'true',
    hasSoftMask:
      get('SMask')?.isStream() === true ||
      (get('SMaskInData')?.isNumber() === true && Number(get('SMaskInData')) > 0),
    hasHardMask: mask?.isStream() === true,
    hasKeyMask: mask?.isArray() === true,
    filter:
      [
        ...(get('Filter')?.toString() ?? words).matchAll(
          /\/(DCT|JPX|CCITTFax|JBIG2|Flate|CCF|Fl|LZW|RunLength|A85|ASCII85)(?:Decode)?\b/g,
        ),
      ]
        .map(([, name = '']) => ({ CCF: 'CCITTFax', Fl: 'Flate' })[name] ?? name)
        .filter((name) => !/85/.test(name))
        .join('+') || 'none',
  };
}
