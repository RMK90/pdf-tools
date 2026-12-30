import { blobOf } from '../../blob.ts';
import { HEAD, mark, WORD } from './xml.ts';

/** What every Word file has, whatever stands in it. */
export const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const PART = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
export const DOCX = `${PART}.document`;

/** Without a shelf, every piece is bytes. */
export function inMemory(all: readonly (Uint8Array | Blob)[]): Uint8Array {
  const pieces = all.filter((piece) => piece instanceof Uint8Array);
  const bytes = new Uint8Array(pieces.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const piece of pieces) {
    bytes.set(piece, at);
    at += piece.length;
  }
  return bytes;
}

/** Each piece by itself, since WebKit takes large blobs over on the thread of the page. */
export const asFile = (pieces: readonly (Uint8Array | Blob)[]): Blob =>
  new Blob(
    pieces.map((piece) => (piece instanceof Blob ? piece : blobOf(piece, ''))),
    { type: DOCX },
  );

/** The names that the parts with text use: Word's own, those of links to other parts, and of drawings. */
export const NAMES = `xmlns:w="${WORD}" xmlns:r="${OFFICE}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"`;
export const documentXml = (body: string): string =>
  `${HEAD}<w:document ${NAMES}><w:body>${body}</w:body></w:document>`;

/** Without the mode, Word opens the file as one of 2007 and says "Compatibility Mode". */
export const settingsXml = (more = ''): string =>
  `${HEAD}<w:settings xmlns:w="${WORD}">${mark('defaultTabStop', 720)}${more}<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;

/** Each with its name in the text, its type and its file. */
export const relations = (all: readonly (readonly [string, string, string])[]): string =>
  `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${all
    .map(
      ([id, type, target]) =>
        `<Relationship Id="${id}" Type="${OFFICE}/${type}" Target="${target}"/>`,
    )
    .join('')}</Relationships>`;

/** "document" and "styles" have a type of their name. A header has a file of another name than its type. */
export function contentTypes(parts: readonly (string | readonly [string, string])[]): string {
  const ending = (name: string, type: string) =>
    `<Default Extension="${name}" ContentType="${type}"/>`;
  const part = (name: string, type: string) =>
    `<Override PartName="/word/${name}.xml" ContentType="${PART}.${type}+xml"/>`;
  return `${HEAD}<Types xmlns="${PACKAGE}/content-types">${[
    ending('rels', 'application/vnd.openxmlformats-package.relationships+xml'),
    ending('xml', 'application/xml'),
    ending('png', 'image/png'),
    ending('jpeg', 'image/jpeg'),
    ...parts.map((own) => {
      const [name, type] = typeof own === 'string' ? [own, own] : own;
      return part(name, type === 'document' ? 'document.main' : type);
    }),
  ].join('')}</Types>`;
}
