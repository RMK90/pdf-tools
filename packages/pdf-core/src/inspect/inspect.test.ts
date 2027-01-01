import * as mupdf from 'mupdf';
import { describe, expect, it } from 'vitest';
import {
  crossingPdf,
  harderCases,
  HIDDEN,
  hiddenCases,
  innocentCases,
  layerCases,
  signedPdf,
} from '../../../../fixtures/hidden.ts';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { fixture } from '../../../../fixtures/index.ts';
import { boxedCases, boxedPdf, TOPS } from '../../../../fixtures/boxed.ts';
import { whereIs, written } from '../../test/second-reader.ts';
import { bytesSource, createMupdfEngine, things, type Finding, type Thing } from '../node.ts';
import { isPageText, type PageText } from './things.ts';

const engine = createMupdfEngine();
const everything: readonly Thing[] = things;
/** What stays unless somebody asks. */
const asked = new Set<Thing>(['web-links', 'answers', 'scan-text', 'faint-text', 'tiny-text']);
const start = things.filter((thing) => !asked.has(thing));

function report(file: Uint8Array, password?: string): readonly Finding[] {
  const id = engine.open(bytesSource(file), password);
  const { findings } = engine.inspectFile(id);
  const all = [...findings];
  for (let at = 0; at < engine.pageCount(id);) {
    const { findings: more, next } = engine.inspectPages(id, at, 5);
    all.push(...more);
    at = next;
  }
  engine.close(id);
  return all;
}
const kinds = (findings: readonly Finding[]) => [...new Set(findings.map(({ thing }) => thing))];

async function clean(file: Uint8Array, choices = everything, password?: string) {
  const id = engine.open(bytesSource(file), password);
  const result = engine.cleanCopy(id, choices);
  engine.close(id);
  if (result.outcome === 'refused') return result;
  return { ...result, bytes: new Uint8Array(await result.file.arrayBuffer()) };
}
async function cleaned(file: Uint8Array, choices?: readonly Thing[], password?: string) {
  const result = await clean(file, choices, password);
  if (result.outcome === 'refused') throw new Error(`Refused: ${result.reason}`);
  return result;
}

const expected: Readonly<Record<string, Finding['thing'] | undefined>> = {
  properties: 'properties',
  xmp: 'properties',
  comment: 'comments',
  'hidden-layer': 'hidden-layers',
  'text-under-rectangle': 'covered-text',
  'text-white': 'hidden-text',
  'text-outside': 'hidden-text',
  attachment: 'attachments',
  'script-on-open': 'scripts',
  launch: 'launch',
  submit: 'submit',
  'web-link': 'web-links',
  'filled-field': 'answers',
  thumbnail: 'thumbnails',
  'earlier-version': 'versions',
  'text-under-picture': 'covered-text',
  'text-invisible': 'hidden-text',
  'text-under-other-text': 'covered-text',
  'text-in-cropped-part': 'hidden-text',
  'text-in-cropped-part-alone': 'hidden-text',
  'private-notes': 'private-notes',
  'attachment-as-comment': 'attachments',
  'layer-in-drawing': 'hidden-layers',
  'layer-of-drawing': 'hidden-layers',
  'layer-by-rule': 'hidden-layers',
  'text-almost-white': 'faint-text',
  'text-tiny': 'tiny-text',
};

describe('what a file holds that its pages do not show', () => {
  for (const { name, make } of [...hiddenCases, ...harderCases, ...layerCases]) {
    const thing = expected[name];
    if (thing === undefined) continue;
    describe.each([false, true])(`${name}, packed: %s`, (packed) => {
      const file = make(packed);
      it('is found', () => {
        const others = kinds(report(file)).filter((one) => one !== 'shown-layers');
        expect(others).toEqual([thing]);
      });
      it('is gone from the copy, by a reader of its own', async () => {
        const { bytes, removed } = await cleaned(file);
        expect(removed).toEqual({ [thing]: 1 });
        expect(whereIs(bytes, HIDDEN)).toEqual([]);
        expect(kinds(report(bytes)).filter((one) => one !== 'shown-layers')).toEqual([]);
        const traces = things.filter((one): one is Exclude<Thing, PageText> => !isPageText(one));
        const promised = { without: traces };
        expect(await engine.lookAgain([{ source: bytesSource(bytes), promised }])).toEqual([]);
      });
    });
  }

  it('gives the words, their place and who wrote them', () => {
    const file = (name: string) =>
      [...hiddenCases, ...harderCases].find((one) => one.name === name)?.make() ?? new Uint8Array();
    const [text] = report(file('text-under-rectangle'));
    expect(text).toMatchObject({ text: HIDDEN, page: 0 });
    const [box] = text?.boxes ?? [];
    expect(box?.x).toBeCloseTo(60 / 595, 1);
    expect(box?.y).toBeCloseTo((842 - 612) / 842, 1);
    expect(report(file('comment'))[0]).toMatchObject({ text: HIDDEN, name: 'Text', page: 0 });
    expect(report(file('properties'))[0]).toMatchObject({ text: HIDDEN, name: 'Author' });
    expect(report(file('xmp'))[0]).toMatchObject({ text: HIDDEN, name: 'who' });
    expect(report(file('web-link'))[0]).toMatchObject({ text: `https://example.com/${HIDDEN}` });
    expect(report(file('launch'))[0]).toMatchObject({ text: `${HIDDEN}.exe` });
    expect(report(file('attachment'))[0]).toMatchObject({ text: 'notes.txt' });
    expect(report(file('earlier-version'))[0]).toMatchObject({ count: 1 });
  });

  it('finds text under a black comment before the comment goes', async () => {
    const file = harderCases.find(({ name }) => name === 'text-under-comment')?.make();
    expect(kinds(report(file ?? new Uint8Array()))).toEqual(['comments', 'covered-text']);
    const { bytes } = await cleaned(file ?? new Uint8Array(), start);
    expect(whereIs(bytes, HIDDEN)).toEqual([]);
  });

  it('keeps text that is hard to see, and says so apart', async () => {
    for (const [name, thing] of [
      ['text-almost-white', 'faint-text'],
      ['text-tiny', 'tiny-text'],
    ] as const) {
      const file = harderCases.find((one) => one.name === name)?.make() ?? new Uint8Array();
      expect(kinds(report(file))).toEqual([thing]);
      const { bytes } = await cleaned(file, start);
      expect(whereIs(bytes, HIDDEN)).not.toEqual([]);
    }
  });

  it('finds a comment on a hidden layer', async () => {
    const file = layerCases.find(({ name }) => name === 'layer-of-comment')?.make();
    const { bytes } = await cleaned(file ?? new Uint8Array(), ['hidden-layers']);
    expect(whereIs(bytes, HIDDEN)).toEqual([]);
  });
});

describe('text under a box that fits it tightly', () => {
  it.each(boxedCases.map((one) => [one.name, one] as const))('%s', async (_, one) => {
    const { bytes, space } = boxedPdf(one);
    const found = report(bytes);
    // Whole words, in every line of every page, and nothing "very pale".
    expect(kinds(found)).toEqual(['covered-text']);
    expect(found.map(({ text }) => text.split('\n'))).toEqual(
      Array.from({ length: 4 }, () => TOPS.map(() => one.text)),
    );
    const { bytes: copy } = await cleaned(bytes, start);
    expect(written(bytes).length).toBeGreaterThan(500);
    expect(written(copy).replaceAll(space, '').trim()).toBe('');
    expect(report(copy)).toEqual([]);
  });

  const line = (box: string) => {
    const pdf = new PdfBuilder();
    pdf.addPage({ content: `BT /F 11 Tf 72 700 Td (Peter Secret Lastname) Tj ET ${box} re f` });
    return pdf.build();
  };

  it('a box over the first words takes them and nothing else', async () => {
    const file = line('70 697 31 12');
    expect(report(file).map(({ thing, text }) => [thing, text])).toEqual([
      ['covered-text', 'Peter'],
    ]);
    const { bytes } = await cleaned(file, start);
    expect(whereIs(bytes, 'Peter')).toEqual([]);
    expect(written(bytes)).toContain('Secret');
    expect(written(bytes)).toContain('Lastname');
  });

  it('a word that a box covers for the most part is named whole, and what is seen of it stays', async () => {
    // Up to the middle of the "e" in "Secret".
    const file = line('70 697 63 12');
    expect(report(file).map(({ text }) => text)).toEqual(['Peter Secret']);
    const { bytes } = await cleaned(file, start);
    expect(whereIs(bytes, 'Secr')).toEqual([]);
    expect(written(bytes)).toContain('Lastname');
  });
});

describe('files with nothing hidden', () => {
  const alike: Readonly<Record<string, string>> = {
    'scan-with-text-layer': 'scan-text',
    'layer-that-is-shown': 'shown-layers',
  };
  it.each(innocentCases.map(({ name, make }) => [name, make] as const))('%s', (name, make) => {
    const thing = alike[name];
    expect(kinds(report(make()))).toEqual(thing === undefined ? [] : [thing]);
  });

  it('leaves alone what it does not report', async () => {
    const file = innocentCases.find(({ name }) => name === 'two-letters-under-box')?.make();
    const { bytes, removed } = await cleaned(file ?? new Uint8Array());
    expect(removed).toEqual({});
    expect(whereIs(bytes, 'no')).not.toEqual([]);
  });

  it('keeps the text that makes a scan searchable, unless it is asked for', async () => {
    const file = innocentCases.find(({ name }) => name === 'scan-with-text-layer')?.make();
    const kept = await cleaned(file ?? new Uint8Array(), start);
    expect(kept.removed).toEqual({});
    expect(whereIs(kept.bytes, 'Read by a scanner')).not.toEqual([]);
    const gone = await cleaned(file ?? new Uint8Array());
    expect(gone.removed).toEqual({ 'scan-text': 1 });
    expect(whereIs(gone.bytes, 'Read by a scanner')).toEqual([]);
  });
});

describe('a copy', () => {
  it('takes out only what was chosen', async () => {
    for (const { name, make } of hiddenCases) {
      const thing = expected[name] as Thing;
      // Saving writes one version, whatever was chosen.
      if (thing === 'versions') continue;
      const { bytes, removed } = await cleaned(
        make(),
        everything.filter((one) => one !== thing),
      );
      expect(removed, name).toEqual({});
      expect(kinds(report(bytes)), name).toEqual([thing]);
    }
  });

  it('names the kind that would change a page, and works without it', async () => {
    const file = crossingPdf();
    expect(await clean(file, start)).toEqual({
      outcome: 'refused',
      reason: 'changed',
      page: 0,
      kinds: ['hidden-text'],
    });
    const { bytes } = await cleaned(
      file,
      start.filter((thing) => thing !== 'hidden-text'),
    );
    expect(whereIs(bytes, 'Miriam')).toEqual([]);
  });

  it('is not signed any more, and says so', async () => {
    for (const packed of [false, true]) {
      const { bytes, wasSigned } = await cleaned(signedPdf(packed), start);
      expect(wasSigned).toBe(true);
      expect(whereIs(bytes, 'ByteRange')).toEqual([]);
    }
  });

  it('keeps the password of the file', async () => {
    const make = hiddenCases.find(({ name }) => name === 'text-white')?.make;
    const id = engine.open(bytesSource(make?.() ?? new Uint8Array()));
    const locked = new Uint8Array(
      await engine
        .protect(id, { password: 'سرّ', forbid: { print: false, copy: false, edit: false } })
        .arrayBuffer(),
    );
    engine.close(id);
    expect(kinds(report(locked, 'سرّ'))).toEqual(['hidden-text']);
    const { bytes } = await cleaned(locked, start, 'سرّ');
    expect(() => engine.open(bytesSource(bytes))).toThrow();
    expect(report(bytes, 'سرّ')).toEqual([]);
  });

  it('reads Arabic text under a box in the order in which people read it', async () => {
    const document = mupdf.Document.openDocument(
      fixture('text-arabic').make(),
      'application/pdf',
    ).asPDF() as mupdf.PDFDocument;
    const page = document.findPage(0);
    const own = page.get('Contents');
    const cover = document.addStream('q 1 1 1 rg 0 0 2000 2000 re f Q', {});
    page.put('Contents', [...(own.isArray() ? [own.get(0)] : [own]), cover]);
    const file = document.saveToBuffer('').asUint8Array().slice();
    const hidden = report(file).filter(({ thing }) => thing === 'hidden-text');
    expect(hidden[0]?.text.split('\n')).toEqual(fixture('text-arabic').text?.split('\n'));
    const { bytes } = await cleaned(file, start);
    expect(report(bytes).filter(({ thing }) => thing === 'hidden-text')).toEqual([]);
  });
});
