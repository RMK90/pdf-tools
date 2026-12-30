import { strToU8 } from 'fflate';
import type { DocumentBlocks } from '@pdf-tools/reading';
import { Lists } from '../write/lists.ts';
import {
  asFile,
  contentTypes,
  documentXml,
  inMemory,
  NAMES,
  relations,
  settingsXml,
} from '../write/package.ts';
import type { PictureShelf } from '../write/write.ts';
import { HEAD, mark } from '../write/xml.ts';
import { zipPieces } from '../write/zip.ts';
import { bodyOf, type PartOfFile } from './body.ts';
import { Drawings, type UsedPicture } from './drawings.ts';
import { Fonts } from './fonts.ts';
import { stylesOf } from './look.ts';
import { scaled } from './scale.ts';
import { stylesXml } from './styles.ts';

/** A Word file whose pages look like those of the document. What it does and does not keep: docs/tools/docx.md. */
export const writeLayoutDocx = (document: DocumentBlocks): Uint8Array =>
  inMemory(piecesOf(document));

/** The same as a file, with pictures from the shelf, which are then in memory at no time. */
export const writeLayoutFile = (document: DocumentBlocks, shelf: PictureShelf): Blob =>
  asFile(piecesOf(document, shelf));

function piecesOf(given: DocumentBlocks, shelf: PictureShelf = new Map()) {
  const document = scaled(given);
  const fonts = new Fonts(document);
  const styles = stylesOf(document, fonts);
  const lists = new Lists();
  const drawings = new Drawings(document.pictures);
  const { made: body, links } = drawings.during(() =>
    bodyOf(document, { fonts, styles, lists, drawings }),
  );
  const numbering = lists.xml();
  const texts = {
    '[Content_Types].xml': contentTypes([
      ...['document', 'styles', 'settings', ...(numbering === undefined ? [] : ['numbering'])],
      ...body.parts.map(({ kind, file }) => [file.replace(/\.xml$/, ''), kind] as const),
    ]),
    '_rels/.rels': relations([['document', 'officeDocument', 'word/document.xml']]),
    'word/document.xml': documentXml(body.xml),
    'word/_rels/document.xml.rels': relations([
      ['styles', 'styles', 'styles.xml'],
      ['settings', 'settings', 'settings.xml'],
      ...(numbering === undefined ? [] : [['numbering', 'numbering', 'numbering.xml'] as const]),
      ...body.parts.map(({ link, kind, file }) => [link, kind, file] as const),
      ...picturesOf(links),
    ]),
    'word/styles.xml': stylesXml(styles),
    'word/settings.xml': settingsXml(body.hasEven ? mark('evenAndOddHeaders') : ''),
    ...(numbering === undefined ? {} : { 'word/numbering.xml': numbering }),
    ...Object.fromEntries(body.parts.flatMap(partFiles)),
  };
  return zipPieces([
    ...Object.entries(texts).map(([name, text]) => ({ name, text: strToU8(text) })),
    ...drawings.all().map(({ number, file, bytes }) => ({
      name: `word/${file}`,
      packed: shelf.get(number) ?? bytes,
    })),
  ]);
}

const picturesOf = (links: readonly UsedPicture[]) =>
  links.map(({ link, file }) => [link, 'image', file] as const);

function partFiles({ kind, file, xml, pictures }: PartOfFile): (readonly [string, string])[] {
  const element = kind === 'header' ? 'hdr' : 'ftr';
  const own = [`word/${file}`, `${HEAD}<w:${element} ${NAMES}>${xml}</w:${element}>`] as const;
  if (pictures.length === 0) return [own];
  return [own, [`word/_rels/${file}.rels`, relations(picturesOf(pictures))]];
}
