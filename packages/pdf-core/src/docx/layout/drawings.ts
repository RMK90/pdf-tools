import type { Box, Picture, PictureBlock, Rule } from '@pdf-tools/reading';
import { DRAWING, EMU, graphicXml } from '../write/pictures.ts';
import { escaped } from '../write/xml.ts';

const SHAPE = 'http://schemas.microsoft.com/office/word/2010/wordprocessingShape';
const emu = (points: number) => String(Math.round(points * EMU));

export interface UsedPicture {
  readonly number: number;
  readonly link: string;
  readonly file: string;
  readonly bytes: Uint8Array;
}

/**
 * How high something lies over the page. Word starts at this number as well: it does not keep the order of small
 * ones. Pictures lie as the page draws them, and lines and texts over all of them.
 */
const HEIGHT = { least: 251_658_240, step: 1024, overPictures: 100_000 };

/** Pictures and free lines, in the text and in the headers. Each picture is once in the file. */
export class Drawings {
  readonly #given: ReadonlyMap<number, Picture>;
  readonly #files: number[] = [];
  /** Of the part that is written now: the text, or one header. */
  #links = new Set<number>();
  #shown = 0;

  constructor(given: ReadonlyMap<number, Picture>) {
    this.#given = given;
  }

  /** What one part of the file uses, while "write" runs. */
  during<T>(write: () => T): { readonly made: T; readonly links: readonly UsedPicture[] } {
    const before = this.#links;
    this.#links = new Set();
    const made = write();
    const links = [...this.#links];
    this.#links = before;
    return { made, links: this.all().filter(({ number }) => links.includes(number)) };
  }

  all(): UsedPicture[] {
    return this.#files.flatMap((number, at) => {
      const picture = this.#given.get(number);
      if (picture === undefined) return [];
      const ending = picture.type === 'image/png' ? 'png' : 'jpeg';
      const file = `media/image${String(at + 1)}.${ending}`;
      return [{ number, link: `picture${String(at + 1)}`, file, bytes: picture.bytes }];
    });
  }

  #graphic(block: PictureBlock) {
    const { picture, box, turn, description } = block;
    if (!this.#given.has(picture)) return undefined;
    if (!this.#files.includes(picture)) this.#files.push(picture);
    this.#links.add(picture);
    const [wide, high] = [Math.max(box[2] - box[0], 1), Math.max(box[3] - box[1], 1)];
    // Word turns a picture around its middle, and is told its size before that.
    const isUpright = turn === 90 || turn === 270;
    const [width, height] = isUpright ? [high, wide] : [wide, high];
    const id = String(++this.#shown);
    const name = `Picture ${id}`;
    const link = `picture${String(this.#files.indexOf(picture) + 1)}`;
    const text = description === undefined ? '' : ` descr="${escaped(description)}"`;
    const [cx, cy] = [emu(width), emu(height)];
    return {
      place: [(box[0] + box[2] - width) / 2, (box[1] + box[3] - height) / 2] as const,
      extent: `<wp:extent cx="${cx}" cy="${cy}"/>`,
      about: `<wp:docPr id="${id}" name="${name}"${text}/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="${DRAWING}/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>`,
      graphic: graphicXml({ id, name, link, cx, cy }).replace(
        '<a:xfrm>',
        turn === undefined ? '<a:xfrm>' : `<a:xfrm rot="${String(turn * 60_000)}">`,
      ),
    };
  }

  /** By itself, or in a line of text. */
  inLine(block: PictureBlock): string {
    const own = this.#graphic(block);
    if (own === undefined) return '';
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">${own.extent}${own.about}${own.graphic}</wp:inline></w:drawing></w:r>`;
  }

  /** At its place on the page, with the text beside it or on it, or over the shade of a text. */
  onPage(block: PictureBlock): string {
    const own = this.#graphic(block);
    if (own === undefined) return '';
    const isBehind = block.stands === 'behind';
    const wrap =
      isBehind || block.stands === 'over'
        ? '<wp:wrapNone/>'
        : '<wp:wrapSquare wrapText="bothSides"/>';
    return `<w:r><w:drawing>${this.#anchor(own.place, isBehind, block.layer ?? this.#shown, `${own.extent}${wrap}${own.about}${own.graphic}`)}</w:drawing></w:r>`;
  }

  /** A line at its place on the page: an upright one, or one with text at its side. */
  line({ box, width, colour, style }: Rule): string {
    const [left, top, right, bottom] = box;
    const isUpright = bottom - top > right - left;
    const [x, y] = [isUpright ? (left + right) / 2 : left, isUpright ? top : (top + bottom) / 2];
    const [cx, cy] = isUpright ? ['0', emu(bottom - top)] : [emu(right - left), '0'];
    const id = String(++this.#shown);
    const dash =
      style === undefined ? '' : `<a:prstDash val="${style === 'dotted' ? 'sysDot' : 'dash'}"/>`;
    const shape =
      `<wps:wsp xmlns:wps="${SHAPE}"><wps:cNvCnPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
      `<a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="${emu(width)}"><a:solidFill><a:srgbClr val="${colour}"/></a:solidFill>${dash}</a:ln></wps:spPr><wps:bodyPr/></wps:wsp>`;
    const inside =
      `<wp:extent cx="${cx}" cy="${cy}"/><wp:wrapNone/><wp:docPr id="${id}" name="Line ${id}"/><wp:cNvGraphicFramePr/>` +
      `<a:graphic xmlns:a="${DRAWING}/main"><a:graphicData uri="${SHAPE}">${shape}</a:graphicData></a:graphic>`;
    // Only programs that know shapes draw it. It holds no text.
    return `<w:r><mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:wps="${SHAPE}" Requires="wps"><w:drawing>${this.#anchor([x, y], true, HEIGHT.overPictures + this.#shown, inside)}</w:drawing></mc:Choice></mc:AlternateContent></w:r>`;
  }

  /** Text at its place on the page, before the text that runs there. It can be written in as any other. */
  text([left, top, right, bottom]: Box, xml: string): string {
    const [cx, cy] = [emu(right - left), emu(bottom - top)];
    const id = String(++this.#shown);
    const none = '<a:noFill/><a:ln><a:noFill/></a:ln>';
    const shape =
      `<wps:wsp xmlns:wps="${SHAPE}"><wps:cNvSpPr txBox="1"/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
      `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${none}</wps:spPr><wps:txbx><w:txbxContent>${xml}</w:txbxContent></wps:txbx>` +
      `<wps:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/></wps:bodyPr></wps:wsp>`;
    const inside =
      `<wp:extent cx="${cx}" cy="${cy}"/><wp:wrapNone/><wp:docPr id="${id}" name="Text ${id}"/><wp:cNvGraphicFramePr/>` +
      `<a:graphic xmlns:a="${DRAWING}/main"><a:graphicData uri="${SHAPE}">${shape}</a:graphicData></a:graphic>`;
    return `<w:r><mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:wps="${SHAPE}" Requires="wps"><w:drawing>${this.#anchor([left, top], false, HEIGHT.overPictures + this.#shown, inside)}</w:drawing></mc:Choice></mc:AlternateContent></w:r>`;
  }

  #anchor(
    [x, y]: readonly [number, number],
    isBehind: boolean,
    layer: number,
    inside: string,
  ): string {
    const at = (way: 'H' | 'V', points: number) =>
      `<wp:position${way} relativeFrom="page"><wp:posOffset>${emu(points)}</wp:posOffset></wp:position${way}>`;
    return (
      `<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${String(HEIGHT.least + layer * HEIGHT.step)}" behindDoc="${isBehind ? '1' : '0'}" locked="0" layoutInCell="1" allowOverlap="1">` +
      `<wp:simplePos x="0" y="0"/>${at('H', x)}${at('V', y)}${inside}</wp:anchor>`
    );
  }
}

export const isUpright = ([left, top, right, bottom]: Box): boolean => bottom - top > right - left;
