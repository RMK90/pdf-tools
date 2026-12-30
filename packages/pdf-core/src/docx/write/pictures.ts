import type { Direction, Picture, PictureBlock } from '@pdf-tools/reading';
import { escaped } from './xml.ts';

export const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006';
/** Word measures pictures in 914,400ths of an inch. */
export const EMU = 12_700;

/** The pictures that the text has used, each as one part of the file, however often it shows. */
export class Pictures {
  readonly #given: ReadonlyMap<number, Picture>;
  readonly #used: number[] = [];
  #shown = 0;

  constructor(given: ReadonlyMap<number, Picture>) {
    this.#given = given;
  }

  /** Stands in the line, at the size that it has on the page, or smaller where that has no room. */
  xml({ picture, box, description }: PictureBlock, room: { width: number; height: number }) {
    if (!this.#given.has(picture)) return '';
    if (!this.#used.includes(picture)) this.#used.push(picture);
    const [width, height] = [Math.max(box[2] - box[0], 1), Math.max(box[3] - box[1], 1)];
    const scale = Math.min(1, room.width / width, room.height / height);
    const [cx, cy] = [width, height].map((side) => String(Math.round(side * scale * EMU)));
    const id = String(++this.#shown);
    const name = `Picture ${id}`;
    const text = description === undefined ? '' : ` descr="${escaped(description)}"`;
    const link = `picture${String(this.#used.indexOf(picture) + 1)}`;
    return (
      `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx ?? ''}" cy="${cy ?? ''}"/><wp:docPr id="${id}" name="${name}"${text}/>` +
      `<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="${DRAWING}/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
      `${graphicXml({ id, name, link, cx: cx ?? '', cy: cy ?? '' })}</wp:inline></w:drawing></w:r>`
    );
  }

  /** The files to put in, and how the text names them. */
  parts(): { number: number; link: string; file: string; bytes: Uint8Array }[] {
    return this.#used.flatMap((number, at) => {
      const picture = this.#given.get(number);
      if (picture === undefined) return [];
      const ending = picture.type === 'image/png' ? 'png' : 'jpeg';
      const file = `media/image${String(at + 1)}.${ending}`;
      return [{ number, link: `picture${String(at + 1)}`, file, bytes: picture.bytes }];
    });
  }
}

interface Graphic {
  readonly id: string;
  readonly name: string;
  /** The relationship that leads to its file. */
  readonly link: string;
  readonly cx: string;
  readonly cy: string;
}
/** The picture itself, for one in a line and for one that is placed on the page. */
export const graphicXml = ({ id, name, link, cx, cy }: Graphic): string =>
  `<a:graphic xmlns:a="${DRAWING}/main"><a:graphicData uri="${DRAWING}/picture"><pic:pic xmlns:pic="${DRAWING}/picture">` +
  `<pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>` +
  `<pic:blipFill><a:blip r:embed="${link}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
  `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
  `</pic:pic></a:graphicData></a:graphic>`;

/** A picture stands where it stood: in the middle, or at one of the sides. */
export function sideOf(
  { box }: PictureBlock,
  pageWidth: number,
  direction: Direction,
): 'start' | 'center' | 'end' {
  const [left, right] = [box[0], pageWidth - box[2]];
  if (Math.abs(left - right) < pageWidth * 0.08) return 'center';
  return left < right === (direction === 'ltr') ? 'start' : 'end';
}
