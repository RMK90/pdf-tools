import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { fixture } from '../../../fixtures/index.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';

/**
 * Two faults of our own "Fill in a PDF form" that the study found (docs/studies/forms.md): a drop-down that had a
 * look keeps its old one, and a code word is saved in plain letters. Both are mended since S47, and this shows that.
 * node scripts/spikes/forms/our-looks.ts [<made/kinds-en.pdf>]
 */
type Change = (field: { readonly name: string }) => string | undefined;

async function fill(bytes: Uint8Array, change: Change): Promise<Uint8Array> {
  const engine = createMupdfEngine();
  engine.useFonts({
    arabic: bytesSource(readFileSync(fontFiles.arabic)),
    latin: bytesSource(readFileSync(fontFiles.latin)),
  });
  const id = engine.open(bytesSource(bytes));
  const values: Record<string, string | string[]> = {};
  for (const field of engine.formFields(id).fields) {
    const value = change(field);
    if (value !== undefined) values[field.key] = field.type === 'choice' ? [value] : value;
  }
  const filled = engine.fillForm(id, values, { flatten: false });
  return new Uint8Array(await engine.save(filled).arrayBuffer());
}

function show(title: string, bytes: Uint8Array, names: readonly string[]): void {
  const document = new mupdf.PDFDocument(bytes);
  const page = document.loadPage(0);
  for (const widget of page.getWidgets()) {
    if (!names.includes(widget.getName())) continue;
    const look = widget.getObject().get('AP', 'N');
    const drawn = look.isStream() ? look.readStream().asString() : undefined;
    const words =
      drawn === undefined
        ? 'no drawing at all'
        : [...drawn.matchAll(/\(([^)]*)\) Tj/g)].map(([, word]) => word).join(' ');
    console.log(
      `${title}: ${widget.getName()} is ${widget.getObject().get('V').toString()}, and shows "${words}"`,
    );
  }
}

// The form of the fixtures is saved twice, as somebody does who corrects an answer.
const once = await fill(fixture('forms').make(), ({ name }) =>
  name === 'country' ? 'Oman' : undefined,
);
show('first time', once, ['country']);
show('second time', await fill(once, ({ name }) => (name === 'country' ? 'Qatar' : undefined)), [
  'country',
]);
const own = process.argv[2];
if (own !== undefined)
  show(
    'our form',
    await fill(new Uint8Array(readFileSync(own)), ({ name }) =>
      name === 'Country' ? 'Germany' : name === 'Code word' ? 'geheim' : undefined,
    ),
    ['Country', 'Code word'],
  );
