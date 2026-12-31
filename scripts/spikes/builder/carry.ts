import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { bytesSource, createMupdfEngine, type Engine } from '@pdf-tools/pdf-core/node';
import { things } from '../../../packages/pdf-core/src/inspect/things.ts';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';
import { shapeText } from '../../../packages/pdf-core/src/text/shape.ts';
import { ourFonts, writePages } from './pages.ts';

/**
 * Which places in a PDF can carry what a builder needs to open it again, what our "inspect" says about
 * each, and which of our tools keep it: node scripts/spikes/builder/carry.ts
 */

/** Something that the page does not show: a price of an earlier draft. */
const SECRET = 'EarlierPrice4200';
const DATA = JSON.stringify({
  kind: 'invoice',
  lines: [{ text: 'Work', price: 3900 }],
  was: SECRET,
});

const PLACES = ['attachment', 'private', 'xmp', 'unknown', 'none'] as const;
type Place = (typeof PLACES)[number];

const fonts = ourFonts();
const textOn = (text: string) => ({
  shaped: shapeText(fonts, text, { size: 12, direction: 'auto', align: 'start' }),
  size: 12,
  x: 60,
  y: 60,
});
const plain = writePages(
  [[textOn('Invoice 17\nWork 3,900')], [textOn('Terms\nPay within 30 days')]],
  fonts,
);

function carrying(place: Place): Uint8Array {
  const document = new mupdf.PDFDocument(plain);
  const root = document.getTrailer().get('Root');
  const now = new Date(Date.UTC(2026, 11, 31));
  if (place === 'attachment') {
    const file = document.addEmbeddedFile(
      'invoice.json',
      'application/json',
      new TextEncoder().encode(DATA),
      now,
      now,
    );
    file.put('AFRelationship', document.newName('Source'));
    document.insertEmbeddedFile('invoice.json', file);
    root.put('AF', [file]);
  }
  if (place === 'private')
    root.put('PieceInfo', { Builder: { Private: document.addStream(DATA, {}) } });
  if (place === 'unknown') root.put('BuilderData', document.addStream(DATA, {}));
  if (place === 'xmp') {
    const xml = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:b="https://example.com/builder/"><b:source>${DATA.replaceAll('"', '&quot;')}</b:source></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
    root.put('Metadata', document.addStream(xml, { Type: 'Metadata', Subtype: 'XML' }));
  }
  const file = document.saveToBuffer('compress').asUint8Array().slice();
  document.destroy();
  return file;
}

const isNamed = (value: mupdf.PDFObject) => value.isStream() && textIn(value).includes(SECRET);
const textIn = (stream: mupdf.PDFObject) =>
  new TextDecoder('latin1').decode(stream.readStream().asUint8Array());

/** Where the builder would look for it, or else anywhere in the file. */
function whatIsLeft(file: Uint8Array, password?: string): string {
  const document = new mupdf.PDFDocument(file);
  if (password !== undefined) document.authenticatePassword(password);
  const root = document.getTrailer().get('Root');
  const known = [
    ...Object.values(document.getEmbeddedFiles()).map((one) => one.get('EF', 'F')),
    root.get('PieceInfo', 'Builder', 'Private'),
    root.get('BuilderData'),
    root.get('Metadata'),
  ];
  const isKept = known.some(isNamed);
  let isAnywhere = false;
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (isNamed(object) || (!object.isStream() && object.toString().includes(SECRET)))
      isAnywhere = true;
  }
  document.destroy();
  return isKept ? 'kept' : isAnywhere ? 'LEFT, OUT OF REACH' : 'gone';
}

/** All operators of the pages, to see whether a tool wrote on them. */
function drawingOf(file: Uint8Array, password?: string): string {
  const document = new mupdf.PDFDocument(file);
  if (password !== undefined) document.authenticatePassword(password);
  const pages = Array.from({ length: document.countPages() }, (_, at) => {
    const contents = document.findPage(at).get('Contents');
    if (contents.isStream()) return textIn(contents);
    return Array.from({ length: contents.length }, (_none, part) =>
      textIn(contents.get(part)),
    ).join('\n');
  });
  document.destroy();
  return pages.join('\f').replace(/\s+/g, ' ').trim();
}

const PASSWORD = 'pw';
const withFonts = () => {
  const engine = createMupdfEngine();
  engine.useFonts({
    arabic: bytesSource(readFileSync(fontFiles.arabic)),
    latin: bytesSource(readFileSync(fontFiles.latin)),
  });
  return engine;
};
const line = {
  contents: [
    { type: 'text', text: 'Signed', color: [0, 0, 0], size: 12, direction: 'ltr', align: 'start' },
  ],
  places: [{ content: 0, page: 0, at: [60, 300] }],
} as const;

/** The call of the engine that stands behind each tool, as in apps/tool-frame/src/operations.ts. */
const tools: Readonly<Record<string, (engine: Engine, id: number) => Blob | undefined>> = {
  compress: (engine, id) => engine.compress(id, { preset: 'balanced' }).file,
  'compress, properties removed': (engine, id) =>
    engine.compress(id, { preset: 'balanced', stripMetadata: true }).file,
  'merge, as the first file': (engine, id) =>
    engine.save(engine.merge([id, engine.open(bytesSource(plain))]), { pack: true }),
  'sign, add-text, watermark, page-numbers': (engine, id) =>
    engine.save(engine.stamp(id, line.contents, line.places), { protectLike: id }),
  'edit-pdf, text and a turned page': (engine, id) =>
    engine.save(engine.turn(engine.stamp(id, line.contents, line.places), [{ page: 1, by: 90 }]), {
      protectLike: id,
    }),
  'edit-pdf with a moved page, reorder, rotate, delete-pages, extract-pages': (engine, id) =>
    engine.save(
      engine.assemble([
        { document: id, page: 1 },
        { document: id, page: 0 },
      ]),
      { protectLike: id },
    ),
  split: (engine, id) => engine.assembleEach(id, [[0], [1]])[0],
  protect: (engine, id) =>
    engine.protect(id, { password: PASSWORD, forbid: { print: false, copy: false, edit: false } }),
  unlock: (engine, id) => engine.unlock(id).file,
  crop: (engine, id) =>
    engine.save(engine.crop(id, [{ page: 0, box: [20, 20, 500, 700] }]), { protectLike: id }),
  flatten: (engine, id) =>
    engine.save(engine.flatten(id, { forms: true, annotations: true }), { protectLike: id }),
  'metadata, other title': (engine, id) =>
    engine.save(
      engine.setProperties(id, { title: 'Invoice', author: '', subject: '', keywords: '' }),
      { protectLike: id },
    ),
  'metadata, remove everything': (engine, id) =>
    engine.save(engine.setProperties(id, 'remove'), { protectLike: id }),
  redact: (engine, id) => {
    const result = engine.redact(
      id,
      [{ page: 1, box: { x: 0.05, y: 0.05, width: 0.5, height: 0.1 } }],
      { colour: 'black' },
    );
    return result.outcome === 'done' ? result.file : undefined;
  },
  'inspect, as it is chosen from the start': (engine, id) => {
    const result = engine.cleanCopy(
      id,
      things.filter(
        (thing) =>
          !['scan-text', 'web-links', 'answers', 'faint-text', 'tiny-text'].includes(thing),
      ),
    );
    return result.outcome === 'done' ? result.file : undefined;
  },
};

console.log(`Plain file: ${String(plain.length)} bytes, data: ${String(DATA.length)} bytes\n`);
for (const place of PLACES) {
  const file = carrying(place);
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(file));
  const { findings } = engine.inspectFile(id);
  const said = findings.map(
    ({ thing, name = '', text }) => `${thing} [${name}] "${text.slice(0, 60)}"`,
  );
  console.log(
    `\n== ${place}: ${String(file.length)} bytes\n  inspect: ${said.join(' | ') || 'nothing'}`,
  );
  engine.closeAll();
}

console.log(`\nTool | ${PLACES.slice(0, -1).join(' | ')} | the drawing of the pages`);
for (const [name, run] of Object.entries(tools)) {
  const cells: string[] = [];
  let drawing = '';
  for (const place of PLACES) {
    const engine = withFonts();
    try {
      const file = run(engine, engine.open(bytesSource(carrying(place))));
      if (file === undefined) cells.push('no file');
      else {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const password = name === 'protect' ? PASSWORD : undefined;
        if (place === 'none')
          drawing = drawingOf(bytes, password) === drawingOf(plain) ? 'the same' : 'changed';
        else cells.push(whatIsLeft(bytes, password));
      }
    } catch (error) {
      cells.push(`failed: ${error instanceof Error ? error.message : 'unknown'}`);
    } finally {
      engine.closeAll();
    }
  }
  console.log(`${name} | ${cells.join(' | ')} | ${drawing}`);
}
