import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { OLD_SECRET } from '../../../../fixtures/form-looks.ts';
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

/** What is drawn in the first place of a field, and how it lies on the page. */
function lookOf(pdf: mupdf.PDFDocument, name: string) {
  const page = pdf.loadPage(0);
  const widget = page.getWidgets().find((one) => one.getName() === name);
  const look = widget?.getObject().get('AP', 'N');
  if (look?.isStream() !== true) throw new Error(`"${name}" has no drawing`);
  return {
    content: Buffer.from(look.readStream().asUint8Array()).toString('latin1'),
    box: look.get('BBox').toString(),
    matrix: look.get('Matrix').toString(),
  };
}

const drawings = new WeakMap<mupdf.PDFDocument, { stride: number; pixels: Uint8Array }>();
/** The colour at a point of the first page, as it is seen. */
function colourAt(pdf: mupdf.PDFDocument, x: number, y: number): number[] {
  let drawing = drawings.get(pdf);
  if (drawing === undefined) {
    const pixmap = pdf
      .loadPage(0)
      .toPixmap(mupdf.Matrix.scale(4, 4), mupdf.ColorSpace.DeviceRGB, false);
    drawing = { stride: pixmap.getStride(), pixels: new Uint8Array(pixmap.getPixels()) };
    pixmap.destroy();
    drawings.set(pdf, drawing);
  }
  const at = Math.floor(y * 4) * drawing.stride + Math.floor(x * 4) * 3;
  return Array.from(drawing.pixels.slice(at, at + 3));
}

/** The letters that stand in a part of the first page, one after another. */
const wordsIn = (pdf: mupdf.PDFDocument, [x, y, width, height]: FormField['box']) => {
  const letters: string[] = [];
  // Fields are read as words only once they are part of the page.
  const bytes = pdf.saveToBuffer('').asUint8Array().slice();
  const flat = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  flat?.bake(false, true);
  const page = flat?.loadPage(0);
  page?.toStructuredText('').walk({
    onChar(letter, [left, base]) {
      if (left >= x && left < x + width && base >= y && base < y + height) letters.push(letter);
    },
  });
  return letters.join('').normalize('NFKC').trim();
};

const [FRAME, GROUND] = [
  [204, 0, 0],
  [255, 255, 153],
];
const near = (one: readonly number[], other: readonly number[] = []) =>
  one.every((part, at) => Math.abs(part - (other[at] ?? 0)) < 12);

describe('frame and background stay, whatever is answered', () => {
  const styles = ['solid', 'dashed', 'beveled', 'inset', 'underline', 'older'];
  const words = { latin: 'Zoë 12', arabic: 'محمد بن علي' };

  test.each(Object.entries(words))('in every style, with an answer in %s', async (_, word) => {
    const { id, pdf } = await fill(
      'form-looks',
      Object.fromEntries(
        styles.flatMap((style): [string, string | string[]][] => [
          [style, word],
          [`${style} list`, word === words.latin ? ['ZA'] : ['QA']],
        ]),
      ),
    );
    const fields = fieldsOf(id);
    for (const name of styles.flatMap((style) => [style, `${style} list`])) {
      const [x, y, width, height] = find(fields, name).box;
      // A frame of dashes has gaps, so in more than one place.
      const edges = [0, 1, 2, 3, 4, 5].map((by) =>
        colourAt(pdf, x + 100 + 2 * by, y + height - 0.5),
      );
      const isFramed = edges.some((edge) => near(edge, FRAME));
      expect(isFramed, `${name}, edge`).toBe(true);
      // In the middle between the words and the far end nothing is written.
      const empty = word === words.latin ? x + width - 15 : x + 15;
      expect(near(colourAt(pdf, empty, y + height / 2), GROUND), `${name}, ground`).toBe(true);
      expect(engine.extractText(id, 0)).toContain('Frames');
    }
    // Only along the lower edge.
    const [x, y, width] = find(fields, 'underline').box;
    expect(near(colourAt(pdf, x + width / 2, y + 0.5), GROUND)).toBe(true);
    // Raised: light above and dark below. Sunk: dark above.
    const shades = ['beveled', 'inset'].map((name) => {
      const { box } = find(fields, name);
      return [box[1] + 3, box[1] + box[3] - 3].map(
        (at) => colourAt(pdf, box[0] + box[2] / 2, at)[2] ?? 0,
      );
    });
    const [[above = 0, below = 0] = [], [inAbove = 0, inBelow = 0] = []] = shades;
    expect(above).toBeGreaterThan(below);
    expect(inAbove).toBeLessThan(inBelow);
  });

  test('in a field that is turned, with the words along it', async () => {
    for (const word of Object.values(words)) {
      const { id, pdf } = await fill('form-looks', { 'turned 90': word, 'turned 270': word });
      for (const name of ['turned 90', 'turned 270']) {
        const { box } = find(fieldsOf(id), name);
        expect(box.slice(2)).toEqual([30, 140]);
        expect(near(colourAt(pdf, box[0] + 0.5, box[1] + 70), FRAME)).toBe(true);
        expect(near(colourAt(pdf, box[0] + 15, box[1] + 0.5), FRAME)).toBe(true);
        expect(ink(pdf, box)).toBeGreaterThan(0.08);
        expect(lookOf(pdf, name).box).toBe('[0 0 140 30]');
      }
    }
  });

  test('a place without a frame gets none', async () => {
    const { id, pdf } = await fill('form-looks', { twice: ['QA'] });
    const boxes = fieldsOf(id)
      .filter(({ name }) => name === 'twice')
      .map(({ box }) => box);
    const edges = boxes.map(([x, y]) => colourAt(pdf, x + 50, y + 0.4));
    expect(edges.map((edge) => near(edge, FRAME))).toEqual([true, false]);
    expect(near(edges[1] ?? [], [255, 255, 255])).toBe(true);
  });

  test('one letter in each cell, with lines between, in both scripts', async () => {
    for (const word of ['AB12', 'أبجد']) {
      const { id, pdf } = await fill('form-looks', { cells: word });
      const [x, y, width, height] = find(fieldsOf(id), 'cells').box;
      const cell = width / 8;
      const cellInk = Array.from({ length: 8 }, (_, at) => {
        const middle = Array.from({ length: 9 * 38 }, (_, step) =>
          colourAt(pdf, x + at * cell + 3 + (step % 38) / 2, y + 6 + Math.floor(step / 38) * 2),
        );
        return middle.some((colour) => !near(colour, GROUND));
      });
      const filled = [true, true, true, true, false, false, false, false];
      expect(cellInk, word).toEqual(word === 'AB12' ? filled : filled.toReversed());
      // Between two empty cells: near the line, whose place may differ by half a point.
      const line = [-1, -0.5, 0, 0.5, 1].map((by) =>
        colourAt(pdf, x + (word === 'AB12' ? 6 : 2) * cell + by, y + height / 2),
      );
      expect(line.some((colour) => !near(colour, GROUND))).toBe(true);
    }
  });
});

test.each(['Anna', 'منى'])(
  'an answer is seen in a field for several lines that is as high as one: %s',
  async (word) => {
    const { id, pdf } = await fill('form-looks', { 'low lines': word });
    const { box } = find(fieldsOf(id), 'low lines');
    expect(wordsIn(pdf, box)).toBe(word);
    expect(ink(pdf, box)).toBeGreaterThan(0.01);
  },
);

describe('what was chosen in a list is seen', () => {
  const again = async (id: number, values: Record<string, FormValues[string]>) => {
    const fields = fieldsOf(id);
    const byKey = Object.fromEntries(
      Object.entries(values).map(([name, value]) => [find(fields, name).key, value]),
    );
    return reopen(engine.fillForm(id, byKey, { flatten: false }));
  };

  const names = { ZA: 'South Africa', QA: 'قطر', OM: 'Oman' };
  test.each(['solid list', 'twice'])(
    '"%s", at the first save and at every later one',
    async (name) => {
      let last: number | undefined;
      for (const value of ['ZA', 'ZA', 'QA', 'OM', 'ZA'] as const) {
        const answer = { [name]: [value] };
        const { id, pdf } = await (last === undefined
          ? fill('form-looks', answer)
          : again(last, answer));
        last = id;
        // The file holds what is stored, and the page shows what it is called, in every place.
        const fields = fieldsOf(id).filter((field) => field.name === name);
        for (const { box, value: stored } of fields) {
          expect(stored).toEqual([value]);
          expect(wordsIn(pdf, box)).toBe(names[value]);
        }
        expect(fields).toHaveLength(name === 'twice' ? 2 : 1);
      }
    },
  );

  test('a drop-down without a drawing of its own, as in the form of the fixtures', async () => {
    const first = await fill('forms', { country: ['Oman'] });
    expect(lookOf(first.pdf, 'country').content).toContain('(Oman) Tj');
    const second = await again(first.id, { country: ['Qatar'] });
    expect(lookOf(second.pdf, 'country').content).toContain('(Qatar) Tj');
    const none = await again(second.id, { country: [] });
    expect(lookOf(none.pdf, 'country').content).not.toContain('Tj');
  });

  test('a word of its own in a list that takes one, before and after a choice', async () => {
    const before = await fill('form-looks', { solid: 'x' });
    const own = find(fieldsOf(before.id), 'own country');
    expect(own.value).toEqual(['Peru']);
    expect(wordsIn(before.pdf, own.box)).toBe('Peru');
    const { id } = await fill('form-looks', { 'own country': ['ZA'] });
    const back = await again(id, { 'own country': ['Chile'] });
    expect(find(fieldsOf(back.id), 'own country').value).toEqual(['Chile']);
    expect(lookOf(back.pdf, 'own country').content).toContain('(Chile) Tj');
  });

  test('several at once, with their places in the list', async () => {
    const { id, pdf } = await fill('form-looks', { several: ['ZA', 'OM'] });
    expect(find(fieldsOf(id), 'several').value).toEqual(['ZA', 'OM']);
    const widget = pdf
      .loadPage(0)
      .getWidgets()
      .find((one) => one.getName() === 'several');
    expect(widget?.getObject().get('I').toString()).toBe('[0 2]');
    const words = wordsIn(pdf, find(fieldsOf(id), 'several').box);
    expect(words).toContain('South Africa');
    expect(words).toContain('Oman');
    const one = await again(id, { several: ['QA'] });
    expect(find(fieldsOf(one.id), 'several').value).toEqual(['QA']);
  });
});

describe('a code word is never written into the file', () => {
  const WORD = 'geheim-9';
  /** Everything that a file holds: its bytes, every stream taken apart, and every object as it is written. */
  function contentOf(bytes: Uint8Array): Buffer[] {
    const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
    if (pdf === null) throw new Error('Not a PDF');
    const parts = [Buffer.from(bytes)];
    for (let at = 1; at < pdf.countObjects(); at++) {
      const object = pdf.newIndirect(at);
      const resolved = object.resolve();
      if (object.isStream()) parts.push(Buffer.from(object.readStream().asUint8Array()));
      parts.push(Buffer.from(resolved.toString()));
    }
    return parts;
  }
  /** As it could be written: one byte a letter, two bytes a letter, and the digits of both. */
  const spellings = (word: string) => {
    const wide = Buffer.from(word, 'utf16le').swap16();
    const narrow = Buffer.from(word, 'latin1');
    const digits = [narrow, wide].flatMap((bytes) => {
      const hex = bytes.toString('hex');
      return [Buffer.from(hex), Buffer.from(hex.toUpperCase())];
    });
    return [narrow, wide, Buffer.from(word, 'utf16le'), ...digits];
  };
  const holds = (bytes: Uint8Array, word: string) =>
    contentOf(bytes).some((part) => spellings(word).some((spelling) => part.includes(spelling)));
  const answer = async (id: number, word: string | undefined, flatten: boolean) => {
    const secret = find(fieldsOf(id), 'code word');
    const other = find(fieldsOf(id), 'solid');
    const values = { [other.key]: 'seen', ...(word === undefined ? {} : { [secret.key]: word }) };
    const filled = engine.fillForm(id, values, { flatten });
    return new Uint8Array(await engine.save(filled).arrayBuffer());
  };

  test('the search finds one that is there, in the value and in the drawing', async () => {
    expect(holds(fixture('form-looks').make(), OLD_SECRET)).toBe(true);
    const { pdf } = await fill('form-looks', { solid: WORD });
    expect(holds(new Uint8Array(pdf.saveToBuffer('compress').asUint8Array()), WORD)).toBe(true);
  });

  test.each([
    [WORD, false],
    [WORD, true],
    ['سرّي-٩', false],
    ['سرّي-٩', true],
  ])('not "%s", made permanent: %s', async (word, flatten) => {
    const bytes = await answer(open('form-looks'), word, flatten);
    expect(holds(bytes, word)).toBe(false);
    expect(holds(bytes, '*'.repeat(3))).toBe(false);
    // Nor the one that was there, in any of its four places.
    expect(holds(bytes, OLD_SECRET)).toBe(false);
  });

  test('the one that the file had goes, also when nobody touched the field', async () => {
    const bytes = await answer(open('form-looks'), undefined, false);
    expect(holds(bytes, OLD_SECRET)).toBe(false);
    const id = engine.open(bytesSource(bytes));
    expect(find(fieldsOf(id), 'code word')).toMatchObject({ value: '', isSecret: true });
  });

  test('its frame stays, and nothing is drawn in it', async () => {
    for (const flatten of [false, true]) {
      const bytes = await answer(open('form-looks'), WORD, flatten);
      const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
      if (pdf === null) throw new Error('Not a PDF');
      const [x, y] = find(fieldsOf(open('form-looks')), 'code word').box;
      expect(near(colourAt(pdf, x + 20, y + 0.5), FRAME)).toBe(true);
      const inside = Array.from({ length: 60 }, (_, at) => colourAt(pdf, x + 4 + at, y + 17));
      expect(inside.every((colour) => near(colour, GROUND))).toBe(true);
    }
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
