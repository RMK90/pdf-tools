import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { bytesSource, type Engine, type FormField, type FormValues } from '../engine.ts';
import { createMupdfEngine } from '../mupdf-engine.ts';
import { fontFiles } from '../text/font-files.ts';

let engine: Engine;
beforeAll(() => {
  engine = createMupdfEngine();
  engine.useFonts({
    arabic: bytesSource(readFileSync(fontFiles.arabic)),
    latin: bytesSource(readFileSync(fontFiles.latin)),
  });
});

const open = (name: string) => engine.open(bytesSource(fixture(name).make()));
const fieldsOf = (id: number) => engine.formFields(id).fields;
const find = (fields: readonly FormField[], name: string) => {
  const field = fields.find((candidate) => candidate.name === name);
  if (field === undefined) throw new Error(`No field "${name}"`);
  return field;
};

async function reopen(id: number): Promise<{ id: number; pdf: mupdf.PDFDocument }> {
  const bytes = new Uint8Array(await engine.save(id).arrayBuffer());
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return { id: engine.open(bytesSource(bytes)), pdf };
}

/** Fills in by name, saves, and opens the result. */
async function fill(name: string, values: Record<string, FormValues[string]>, flatten = false) {
  const id = open(name);
  const fields = fieldsOf(id);
  const byKey = Object.fromEntries(
    Object.entries(values).map(([field, value]) => [find(fields, field).key, value]),
  );
  return reopen(engine.fillForm(id, byKey, { flatten }));
}

/** How dark a part of the first page is, from 0 to 1. The box is as people see the page. */
function ink(pdf: mupdf.PDFDocument, [x, y, width, height]: FormField['box']): number {
  const page = pdf.loadPage(0);
  const pixmap = page.toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceGray, false);
  const [stride, pixels] = [pixmap.getWidth(), pixmap.getPixels()];
  let sum = 0;
  for (let row = Math.round(y * 2); row < (y + height) * 2; row++) {
    for (let column = Math.round(x * 2); column < (x + width) * 2; column++) {
      sum += 255 - (pixels[row * stride + column] ?? 255);
    }
  }
  return sum / (255 * width * height * 4);
}

/**
 * The engine's fields point to their page and do not keep it. A page that nobody holds goes when the browser
 * clears its memory, which WebKit does while a file is read: "annotation not bound to any page".
 */
describe('a page stays open while its fields are used, and is closed then', () => {
  test.each([
    ['reading', (id: number) => engine.formFields(id)],
    ['filling in', (id: number) => engine.fillForm(id, {}, { flatten: false })],
    ['making permanent', (id: number) => engine.fillForm(id, {}, { flatten: true })],
  ])('%s', (_, work) => {
    const id = open('forms');
    const spies = {
      open: vi.spyOn(mupdf.PDFPage.prototype, 'getWidgets'),
      used: vi.spyOn(mupdf.PDFWidget.prototype, 'getFieldType'),
      closed: vi.spyOn(mupdf.PDFPage.prototype, 'destroy'),
    };
    work(id);
    const said = Object.entries(spies)
      .flatMap(([what, { mock }]) => mock.invocationCallOrder.map((at) => ({ what, at })))
      .sort((one, other) => one.at - other.at)
      .map(({ what }) => what);
    for (const spy of Object.values(spies)) spy.mockRestore();
    expect(said.join(' ')).toMatch(/^(open( used)+ closed ?)+$/);
  });
});

describe('reading a form', () => {
  test('every kind of field, with what it holds and where it is', () => {
    const { kind, fields } = engine.formFields(open('forms'));
    expect(kind).toBe('fields');
    expect(fields.map(({ name, type }) => [name, type])).toEqual([
      ['name', 'text'],
      ['الاسم', 'text'],
      ['agree', 'check'],
      ['size', 'radio'],
      ['size', 'radio'],
      ['country', 'choice'],
      ['colours', 'choice'],
    ]);
    expect(find(fields, 'name')).toMatchObject({
      page: 0,
      box: [100, 158, 200, 24],
      value: 'Sample value',
      isMultiline: false,
      isReadOnly: false,
    });
    expect(find(fields, 'agree')).toMatchObject({ option: 'Yes', value: 'Yes' });
    const sizes = fields.filter(({ name }) => name === 'size');
    expect(sizes.map((field) => field.type === 'radio' && field.option)).toEqual([
      'Small',
      'Large',
    ]);
    expect(new Set(sizes.map(({ key }) => key)).size).toBe(1);
    expect(find(fields, 'country')).toMatchObject({
      value: ['Oman'],
      options: [
        { value: 'Oman', label: 'Oman' },
        { value: 'Qatar', label: 'Qatar' },
      ],
      isMultiple: false,
    });
  });

  test('limits, names for people, and boxes on a turned page', () => {
    const fields = fieldsOf(open('form-detailed'));
    expect(fields.map(({ name }) => name)).toEqual([
      'notes',
      'code',
      'email',
      'days',
      'city',
      'city',
      'fixed',
    ]);
    expect(find(fields, 'notes')).toMatchObject({ isMultiline: true });
    expect(find(fields, 'code')).toMatchObject({ maxLength: 5 });
    expect(find(fields, 'email')).toMatchObject({ label: 'Your address', isRequired: true });
    expect(find(fields, 'fixed')).toMatchObject({ isReadOnly: true });
    expect(find(fields, 'days')).toMatchObject({
      isMultiple: true,
      options: [{ value: 'mo', label: 'Monday' }, { label: 'الثلاثاء' }, { value: 'we' }],
    });
    // Turned clockwise: what was near the bottom left is near the top left.
    expect(find(fields, 'code').box).toEqual([600, 100, 24, 200]);
  });

  test.each([
    ['plain', 'none'],
    ['form-xfa', 'fields'],
    ['form-xfa-only', 'xfa'],
  ])('%s is a form of the kind "%s"', (name, kind) => {
    expect(engine.formFields(open(name)).kind).toBe(kind);
  });
});

describe('filling in', () => {
  const values = {
    name: 'Zoë – 12 €',
    الاسم: 'محمد بن علي',
    agree: '',
    size: 'Large',
    country: ['Qatar'],
    colours: ['Red'],
  };

  test('stores every value, and the form can still be filled in', async () => {
    const { id, pdf } = await fill('forms', values);
    const fields = fieldsOf(id);
    for (const [name, value] of Object.entries(values)) {
      expect(find(fields, name).value).toEqual(value);
    }
    const states = fields.filter(({ type }) => type === 'radio').length;
    expect(states).toBe(2);
    expect(pdf.getTrailer().get('Root', 'AcroForm', 'NeedAppearances').isNull()).toBe(true);
  });

  test.each([false, true])('shows every value, flattened: %s', async (flatten) => {
    const boxes = fieldsOf(open('forms'));
    const { pdf } = await fill('forms', values, flatten);
    for (const name of ['name', 'الاسم', 'country', 'colours']) {
      expect(ink(pdf, find(boxes, name).box), name).toBeGreaterThan(0.01);
    }
    // The small box is only a frame now, and the large one is full.
    const [small, large] = boxes
      .filter(({ type }) => type === 'radio')
      .map(({ box }) => ink(pdf, box));
    expect(large).toBeGreaterThan((small ?? 1) * 3);
  });

  test('flattened, nothing is left to fill in, and Arabic can be found', async () => {
    const { id, pdf } = await fill('forms', values, true);
    expect(engine.formFields(id).kind).toBe('none');
    expect(pdf.getTrailer().get('Root', 'AcroForm').isNull()).toBe(true);
    const text = engine.extractText(id, 0);
    expect(text).toContain('محمد بن علي');
    expect(text).toContain('Qatar');
    // Not a mark of the engine in the field for a signature.
    expect(ink(pdf, [100, 438, 200, 24])).toBe(0);
  });

  test('a field shown twice shows the value twice', async () => {
    const boxes = fieldsOf(open('form-detailed')).filter(({ name }) => name === 'city');
    for (const value of ['Doha', 'الدوحة']) {
      const { pdf } = await fill('form-detailed', { city: value });
      const [one = 0, other = 0] = boxes.map(({ box }) => ink(pdf, box));
      expect(one).toBeGreaterThan(0.005);
      expect(other).toBeCloseTo(one, 2);
    }
  });

  test('several lines, wrapped to the width of the field', async () => {
    const long = 'كلمات كثيرة لا تتسع في سطر واحد من هذا الحقل الصغير\nسطر ثان';
    const { id, pdf } = await fill('form-detailed', { notes: long }, true);
    expect(engine.extractText(id, 0).trim().split('\n').length).toBeGreaterThan(3);
    // Nothing next to the field, where text that is not wrapped would go.
    expect(ink(pdf, [640, 302, 80, 100])).toBe(0);
  });

  test('several choices at once, stored by value and shown by label', async () => {
    const { id } = await fill('form-detailed', { days: ['tu', 'we'] });
    expect(find(fieldsOf(id), 'days').value).toEqual(['tu', 'we']);
    const flat = await fill('form-detailed', { days: ['tu', 'we'] }, true);
    const text = engine.extractText(flat.id, 0);
    expect(text).toContain('Wednesday');
    expect(text).toContain('الثلاثاء');
    expect(text).not.toContain('Monday');
  });

  test('keeps to the limit of a field, and leaves one that may not be changed', async () => {
    const { id } = await fill('form-detailed', { code: '1234567', fixed: 'changed' });
    expect(find(fieldsOf(id), 'code').value).toBe('12345');
    expect(find(fieldsOf(id), 'fixed').value).toBe('Do not change');
  });

  test('takes the other form out of a file that has both, since it would show old values', async () => {
    const { id, pdf } = await fill('form-xfa', { name: 'new' });
    expect(pdf.getTrailer().get('Root', 'AcroForm', 'XFA').isNull()).toBe(true);
    expect(find(fieldsOf(id), 'name').value).toBe('new');
  });

  test('says so when a value has letters that cannot be written', () => {
    const id = open('forms');
    const { key } = find(fieldsOf(id), 'name');
    expect(() => engine.fillForm(id, { [key]: '日本' }, { flatten: false })).toThrow(
      'unsupported-text',
    );
  });
});

describe('flattening', () => {
  const kinds = (pdf: mupdf.PDFDocument) => {
    const found: string[] = [];
    for (let page = 0; page < pdf.countPages(); page++) {
      pdf
        .findPage(page)
        .get('Annots')
        .forEach((annotation) => {
          found.push(annotation.get('Subtype').asName());
        });
    }
    return found;
  };

  test('forms only, comments only, or both. Links always stay', async () => {
    const before = kinds((await reopen(open('structure'))).pdf);
    const comments = before.filter((kind) => !['Widget', 'Link'].includes(kind));
    expect(comments.length).toBeGreaterThan(0);
    const after = async (forms: boolean, annotations: boolean) =>
      kinds((await reopen(engine.flatten(open('structure'), { forms, annotations }))).pdf);
    expect(await after(true, false)).toEqual(before.filter((kind) => kind !== 'Widget'));
    expect(await after(false, true)).toEqual(before.filter((kind) => !comments.includes(kind)));
    expect(await after(true, true)).toEqual(before.filter((kind) => kind === 'Link'));
  });

  test('the page looks as before', async () => {
    const id = open('forms');
    const boxes = fieldsOf(id);
    const { pdf } = await reopen(engine.flatten(id, { forms: true, annotations: true }));
    for (const name of ['name', 'الاسم', 'country']) {
      expect(ink(pdf, find(boxes, name).box), name).toBeGreaterThan(0.01);
    }
  });
});

test('flattening does not bring out what the file hides', async () => {
  const texts = ['Hidden field', 'Hidden comment', 'Seen comment'];
  const document = new mupdf.PDFDocument();
  document.insertPage(-1, document.addPage([0, 0, 300, 300], 0, {}, ''));
  const page = document.loadPage(0);
  for (const [at, text] of texts.entries()) {
    const comment = page.createAnnotation('FreeText');
    comment.setRect([20, 20 + at * 60, 250, 60 + at * 60]);
    comment.setContents(text);
    if (text.startsWith('Hidden')) comment.setFlags(2);
    comment.update();
  }
  page.update();
  const id = engine.open(bytesSource(new Uint8Array(document.saveToBuffer('').asUint8Array())));
  const { pdf } = await reopen(engine.flatten(id, { forms: true, annotations: true }));
  const shown = pdf.loadPage(0).toStructuredText('').asText();
  expect(shown).toContain('Seen comment');
  expect(shown).not.toContain('Hidden');
  // Also not left behind in the file.
  expect(pdf.loadPage(0).getAnnotations()).toEqual([]);
});

test('what flattening takes out is not left in the saved file', async () => {
  const document = new mupdf.PDFDocument();
  document.insertPage(-1, document.addPage([0, 0, 300, 300], 0, {}, ''));
  const note = document.loadPage(0).createAnnotation('Text');
  note.setRect([20, 20, 40, 40]);
  note.setContents('Only for my colleagues');
  note.update();
  const id = engine.open(bytesSource(new Uint8Array(document.saveToBuffer('').asUint8Array())));
  const flat = engine.flatten(id, { forms: false, annotations: true });
  const saved = await engine.save(flat, { protectLike: id }).text();
  expect(saved).not.toContain('Only for my colleagues');
});
