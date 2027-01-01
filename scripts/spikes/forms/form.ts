import * as mupdf from 'mupdf';
import { FontSheet, number } from '../../../packages/pdf-core/src/text/font-sheet.ts';
import type { TextFonts } from '../../../packages/pdf-core/src/text/fonts.ts';
import { shapeText } from '../../../packages/pdf-core/src/text/shape.ts';
import { directionOf } from '../../../packages/pdf-core/src/text/wrap.ts';

/** Writes a PDF with real fields, as a builder would: what the study docs/studies/forms.md was tried with. */
export const A4 = [595, 842] as const;

/** From the top left corner of the page, in points. */
export type Box = readonly [x: number, y: number, width: number, height: number];

interface Common {
  /** How the scripts of the study call it. */
  readonly id: string;
  /** What the file calls it. */
  readonly name: string;
  /** For screen readers, and shown when the pointer rests on it. */
  readonly help?: string;
  readonly box: Box;
  readonly required?: boolean;
  readonly readOnly?: boolean;
}

export type Field = Common &
  (
    | {
        readonly kind: 'text';
        readonly value?: string;
        readonly lines?: boolean;
        readonly secret?: boolean;
        /** One letter in each cell. */
        readonly cells?: number;
        readonly align?: 'left' | 'centre' | 'right';
        /** The font that the file names for what is typed: Helvetica as usual, or the Arabic one, whole. */
        readonly font?: 'helvetica' | 'arabic';
        readonly format?: string;
        readonly keys?: string;
        readonly sum?: string;
      }
    | { readonly kind: 'tick'; readonly value?: boolean }
    | {
        readonly kind: 'radio';
        readonly options: readonly string[];
        readonly boxes: readonly Box[];
      }
    | { readonly kind: 'choice'; readonly options: readonly string[]; readonly list?: boolean }
    | { readonly kind: 'button'; readonly caption: string }
    | { readonly kind: 'signature' }
  );

export interface FormPage {
  readonly words: readonly {
    readonly text: string;
    readonly at: readonly [x: number, y: number];
    readonly size?: number;
    readonly fromRight?: boolean;
  }[];
  readonly fields: readonly Field[];
  /** In which order the entries of the page stand. That of the fields without it. */
  readonly order?: readonly string[];
  /** The entry Tabs: R for rows, C for columns, W for the order of the entries, S for that of the tags. */
  readonly tabs?: 'R' | 'C' | 'W' | 'S';
}

const bit = (at: number) => 1 << (at - 1);
const QUADDING = { left: 0, centre: 1, right: 2 } as const;

export function formFile(
  pages: readonly FormPage[],
  fonts: TextFonts,
  { rtl = false }: { readonly rtl?: boolean } = {},
): Uint8Array {
  const document = new mupdf.PDFDocument();
  try {
    const sheet = new FontSheet(document, fonts);
    const all: mupdf.PDFObject[] = [];
    const sums: mupdf.PDFObject[] = [];
    const helvetica = document.addObject({
      Type: 'Font',
      Subtype: 'Type1',
      BaseFont: 'Helvetica',
      Encoding: 'WinAnsiEncoding',
    });
    const resources = { Font: { Helv: helvetica } as Record<string, mupdf.PDFObject> };
    const usesArabic = pages.some(({ fields }) =>
      fields.some((field) => field.kind === 'text' && field.font === 'arabic'),
    );
    if (usesArabic) resources.Font.Arab = document.addFont(fonts.arabic.font);

    const made = pages.map((page) => {
      const places = new Map<string, mupdf.PDFObject[]>();
      const content = page.words.map(({ text, at: [x, y], size = 11, fromRight = false }) => {
        const shaped = shapeText(fonts, text, { size, direction: 'auto', align: 'start' });
        const left = fromRight ? x - shaped.width : x;
        return `q 1 0 0 1 ${number(left)} ${number(A4[1] - y - shaped.height)} cm ${sheet.draw(shaped, size)} Q`;
      });
      for (const field of page.fields) places.set(field.id, write(field));
      const entries = (page.order ?? page.fields.map(({ id }) => id)).flatMap(
        (id) => places.get(id) ?? [],
      );
      return { content: content.join('\n'), entries, tabs: page.tabs };
    });

    const ownFonts = document.addObject({ Font: sheet.dictionary() });
    for (const { content, entries, tabs } of made) {
      const page = document.addPage([0, 0, ...A4], 0, ownFonts, content);
      page.put('Annots', entries);
      if (tabs !== undefined) page.put('Tabs', document.newName(tabs));
      for (const entry of entries) entry.put('P', page);
      document.insertPage(-1, page);
    }
    const root = document.getTrailer().get('Root');
    root.put('AcroForm', {
      Fields: all,
      ...(sums.length > 0 ? { CO: sums } : {}),
      DR: resources,
      DA: document.newString('/Helv 0 Tf 0 g'),
    });
    if (rtl) {
      root.put('ViewerPreferences', { Direction: document.newName('R2L') });
      root.put('Lang', document.newString('ar'));
    }
    sheet.finish();
    return document.saveToBuffer('compress,garbage=deduplicate').asUint8Array().slice();

    function write(field: Field): mupdf.PDFObject[] {
      const flags = (field.readOnly ? bit(1) : 0) | (field.required ? bit(2) : 0);
      const about = {
        T: document.newString(field.name),
        ...(field.help === undefined ? {} : { TU: document.newString(field.help) }),
      };
      const script = (code: string) => ({ S: 'JavaScript', JS: document.newString(code) });
      const widget = (box: Box, entries: Record<string, unknown>) =>
        document.addObject({
          Type: 'Annot',
          Subtype: 'Widget',
          F: 4,
          Rect: rectOf(box),
          MK: { BC: [0.35], BG: [1] },
          BS: { W: 1, S: 'S' },
          ...entries,
        });
      const add = (object: mupdf.PDFObject) => {
        all.push(object);
        return [object];
      };
      switch (field.kind) {
        case 'text': {
          const actions = {
            ...(field.keys === undefined ? {} : { K: script(field.keys) }),
            ...(field.format === undefined ? {} : { F: script(field.format) }),
            ...(field.sum === undefined ? {} : { C: script(field.sum) }),
          };
          const own =
            (field.lines ? bit(13) : 0) |
            (field.secret ? bit(14) : 0) |
            (field.cells ? bit(25) : 0);
          const object = widget(field.box, {
            ...about,
            ...look(field.box, { text: field.value, cells: field.cells, align: field.align }),
            FT: 'Tx',
            Ff: flags | own,
            DA: document.newString(`/${field.font === 'arabic' ? 'Arab' : 'Helv'} 11 Tf 0 g`),
            Q: QUADDING[field.align ?? 'left'],
            V: document.newString(field.value ?? ''),
            ...(field.cells === undefined ? {} : { MaxLen: field.cells }),
            ...(Object.keys(actions).length > 0 ? { AA: actions } : {}),
          });
          if (field.sum !== undefined) sums.push(object);
          return add(object);
        }
        case 'tick':
          return add(
            widget(field.box, {
              ...about,
              FT: 'Btn',
              Ff: flags,
              V: 'Off',
              AS: 'Off',
              AP: { N: looks(field.box, 'Yes', CROSS) },
            }),
          );
        case 'radio': {
          // One button of a group is always chosen once somebody chose one.
          const group = document.addObject({
            ...about,
            FT: 'Btn',
            Ff: flags | bit(16) | bit(15),
            V: 'Off',
          });
          const kids = field.boxes.map((box, at) =>
            widget(box, {
              Parent: group,
              AS: 'Off',
              AP: { N: looks(box, field.options[at] ?? '', DOT) },
            }),
          );
          group.put('Kids', kids);
          all.push(group);
          return kids;
        }
        case 'choice':
          return add(
            widget(field.box, {
              ...about,
              ...look(field.box, {
                text: field.list ? field.options.join('\n') : undefined,
                lines: field.list,
              }),
              FT: 'Ch',
              Ff: flags | (field.list ? bit(22) : bit(18)),
              DA: document.newString('/Helv 11 Tf 0 g'),
              Opt: field.options.map((option) => document.newString(option)),
            }),
          );
        case 'button':
          return add(
            widget(field.box, {
              ...about,
              ...look(field.box, { text: field.caption, align: 'centre', grey: 0.9 }),
              FT: 'Btn',
              Ff: bit(17),
              DA: document.newString('/Helv 11 Tf 0 g'),
              MK: { BC: [0.35], BG: [0.9], CA: document.newString(field.caption) },
              A: { S: 'ResetForm' },
            }),
          );
        case 'signature':
          return add(widget(field.box, { ...about, ...look(field.box, {}), FT: 'Sig', Ff: flags }));
      }
    }

    /**
     * What a field shows before anybody types. The engine draws nothing unless a value changes, leaves Arabic out
     * of lists, writes dots on a button for it, and puts a mark of its own on an empty place for a signature.
     */
    function look(
      [, , width, height]: Box,
      about: {
        readonly text?: string | undefined;
        readonly cells?: number | undefined;
        readonly align?: 'left' | 'centre' | 'right' | undefined;
        readonly lines?: boolean | undefined;
        readonly grey?: number;
      },
    ) {
      const { text = '', cells = 1, align = 'left', lines = false, grey = 1 } = about;
      const between = Array.from({ length: cells - 1 }, (_, at) => {
        const x = number(((at + 1) * width) / cells);
        return `${x} 0 m ${x} ${String(height)} l S`;
      });
      const frame = `q ${String(grey)} g 0.35 G 1 w 0.5 0.5 ${String(width - 1)} ${String(height - 1)} re B ${between.join(' ')} Q`;
      const shaped = shapeText(fonts, text, { size: 11, direction: 'auto', align: 'start' });
      const isRight = align === 'right' || (align === 'left' && directionOf(text) === 'rtl');
      const x =
        align === 'centre' ? (width - shaped.width) / 2 : isRight ? width - 3 - shaped.width : 3;
      const y = lines ? height - shaped.height : (height - shaped.height) / 2;
      const words =
        text === ''
          ? ''
          : `/Tx BMC q 1 0 0 1 ${number(x)} ${number(y)} cm ${sheet.draw(shaped, 11)} Q EMC`;
      const drawing = document.addStream(`${frame}\n${words}`, {
        Type: 'XObject',
        Subtype: 'Form',
        BBox: [0, 0, width, height],
        Resources: { Font: sheet.dictionary() },
      });
      return { AP: { N: drawing } };
    }

    function looks([, , width, height]: Box, option: string, mark: (size: number) => string) {
      const frame =
        mark === DOT
          ? circle(width / 2, width / 2 - 0.5)
          : `0.5 0.5 ${String(width - 1)} ${String(height - 1)} re`;
      const drawing = (content: string) =>
        document.addStream(content, {
          Type: 'XObject',
          Subtype: 'Form',
          BBox: [0, 0, width, height],
          Resources: {},
        });
      const empty = `q 1 g 0.35 G 1 w ${frame} B Q`;
      return { [option]: drawing(`${empty}\n${mark(width)}`), Off: drawing(empty) };
    }
  } finally {
    document.destroy();
  }
}

export const rectOf = ([x, y, width, height]: Box) => [x, A4[1] - y - height, x + width, A4[1] - y];

const CROSS = (size: number) => {
  const [near, far] = [number(size * 0.22), number(size * 0.78)];
  return `q 1.6 w ${near} ${near} m ${far} ${far} l ${near} ${far} m ${far} ${near} l S Q`;
};
const DOT = (size: number) => `q 0 g ${circle(size / 2, size * 0.24)} f Q`;

function circle(middle: number, radius: number): string {
  const bend = radius * 0.5523;
  const at = (x: number, y: number) => `${number(middle + x)} ${number(middle + y)}`;
  return [
    `${at(radius, 0)} m`,
    `${at(radius, bend)} ${at(bend, radius)} ${at(0, radius)} c`,
    `${at(-bend, radius)} ${at(-radius, bend)} ${at(-radius, 0)} c`,
    `${at(-radius, -bend)} ${at(-bend, -radius)} ${at(0, -radius)} c`,
    `${at(bend, -radius)} ${at(radius, -bend)} ${at(radius, 0)} c`,
  ].join(' ');
}
