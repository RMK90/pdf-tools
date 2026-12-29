import { inflateSync, unzipSync } from 'fflate';

/** The XML files of a Word or an Excel file, by name. */
export type XmlFiles = Readonly<Record<string, Uint8Array>>;
const isXml = (name: string) => /\.(xml|rels)$/.test(name);

export const xmlIn = (bytes: Uint8Array): XmlFiles =>
  unzipSync(bytes, { filter: ({ name }) => isXml(name) });

/** The end of a ZIP: 22 bytes, and a comment that no file of ours has. */
const END = 22;

/** The same of a finished file, without its pictures, which stay where they are. */
export async function xmlInFile(file: Blob): Promise<XmlFiles> {
  const read = async (from: number, length: number) =>
    new DataView(await file.slice(from, from + length).arrayBuffer());
  const end = await read(file.size - END, END);
  if (end.byteLength < END || end.getUint32(0, true) !== 0x06054b50) throw new Error('Not a ZIP');
  const list = await read(end.getUint32(16, true), end.getUint32(12, true));
  const files: Record<string, Uint8Array> = {};
  for (let at = 0; at < list.byteLength;) {
    if (list.getUint32(at, true) !== 0x02014b50) throw new Error('Not a list of files');
    const [method, packed] = [list.getUint16(at + 10, true), list.getUint32(at + 20, true)];
    const [name, extra, comment] = [28, 30, 32].map((place) =>
      list.getUint16(at + place, true),
    ) as [number, number, number];
    const own = new TextDecoder().decode(new Uint8Array(list.buffer, at + 46, name));
    const start = list.getUint32(at + 42, true);
    at += 46 + name + extra + comment;
    if (!isXml(own)) continue;
    const head = await read(start, 30);
    const from = start + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    const bytes = new Uint8Array((await read(from, packed)).buffer);
    files[own] = method === 0 ? bytes : inflateSync(bytes);
  }
  return files;
}
