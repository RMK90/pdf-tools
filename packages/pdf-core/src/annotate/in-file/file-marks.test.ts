import * as mupdf from 'mupdf';
import { PdfBuilder } from '../../../../../fixtures/builder.ts';
import { beforeAll, describe, expect, test } from 'vitest';
import { fixture } from '../../../../../fixtures/index.ts';
import { markAuthors, markWords } from '../../../../../fixtures/marks.ts';
import { bytesSource, type DocumentId, type Engine } from '../../engine.ts';
import { lookAgain } from '../../look-again/index.ts';
import { createMupdfEngine } from '../../node.ts';
import type { FileMarkChange } from './report.ts';

let engine: Engine;
const file = fixture('marks').make();
const open = (bytes: Uint8Array = file) => engine.open(bytesSource(bytes));
beforeAll(() => {
  engine = createMupdfEngine();
});
const kindsOn = (id: DocumentId, page = 0) => engine.marksOn(id, page).map(({ kind }) => kind);
/** A mark of the first page, by its kind. */
const markOf = (id: DocumentId, kind: string, page = 0) => {
  const found = engine.marksOn(id, page).find((one) => one.kind === kind);
  if (found === undefined) throw new Error(`No ${kind}`);
  return found;
};
const changed = async (changes: readonly FileMarkChange[], from: DocumentId) => {
  const blob = engine.save(engine.changeMarks(from, changes), { protectLike: from });
  return new Uint8Array(await blob.arrayBuffer());
};
/** The whole file with its streams unpacked, as one text. Words are found in both of their writings. */
const plainly = (bytes: Uint8Array) => {
  const pdf = new mupdf.PDFDocument(bytes);
  return new TextDecoder('latin1').decode(pdf.saveToBuffer('decompress,ascii').asUint8Array());
};
const isIn = (bytes: Uint8Array, words: string) => {
  const all = plainly(bytes);
  const wide = Buffer.from(words, 'utf16le').swap16().toString('hex');
  return all.includes(words) || all.toLowerCase().includes(wide);
};
const annotationsOn = (bytes: Uint8Array, page = 0) =>
  new mupdf.PDFDocument(bytes).loadPage(page).getAnnotations();
/** Dark and light places of a page, to compare two drawings. */
const look = (bytes: Uint8Array, page = 0) => {
  const id = open(bytes);
  return engine.renderPage(id, page, 1).pixels;
};
const differ = (one: Uint8ClampedArray, other: Uint8ClampedArray, width: number) => {
  const spots: [number, number][] = [];
  for (let at = 0; at < one.length; at += 4)
    if (
      Math.abs((one[at] ?? 0) - (other[at] ?? 0)) +
        Math.abs((one[at + 2] ?? 0) - (other[at + 2] ?? 0)) >
      20
    )
      spots.push([(at / 4) % width, Math.floor(at / 4 / width)]);
  return spots;
};

describe('what a file holds', () => {
  test('every mark is there once, and links, fields and films are none', () => {
    const id = open();
    expect(kindsOn(id)).toEqual([
      ...['highlight', 'box', 'note', 'caret', 'text', 'stamp', 'stamp', 'ink', 'note', 'arrow'],
    ]);
    expect(kindsOn(id, 1)).toEqual(['oval', 'note']);
  });

  test('with its words, its author and date, and the replies in their order', () => {
    const mark = markOf(open(), 'highlight');
    expect(mark).toMatchObject({
      text: markWords.highlight,
      author: markAuthors.first,
      date: '2024-05-17T09:30:00+02:00',
      replies: [
        { text: markWords.reply, author: markAuthors.second },
        { text: markWords.second, author: markAuthors.first },
      ],
      isHidden: false,
      isInk: true,
      areas: [{ x: 48, y: 50, width: 112, height: 14 }],
    });
  });

  test('two that are one thing are one, and a hidden one says so', () => {
    const id = open();
    const pair = markOf(id, 'caret');
    expect(pair.text).toBe(markWords.pair);
    expect(pair.box.x).toBeLessThanOrEqual(100);
    expect(pair.box.x + pair.box.width).toBeGreaterThanOrEqual(262);
    expect(engine.marksOn(id, 0).filter(({ isHidden }) => isHidden)).toMatchObject([
      { text: markWords.hidden },
    ]);
  });

  test('says which changes leave the rest of a mark as it is', () => {
    const can = Object.fromEntries(
      engine
        .marksOn(open(), 0)
        .map(({ kind, can }) => [
          kind,
          (['move', 'recolour', 'note'] as const).filter((name) => can[name]).join(' '),
        ]),
    );
    expect(can).toEqual({
      highlight: 'recolour note',
      box: 'move recolour note',
      note: 'move recolour note',
      caret: '',
      text: '',
      stamp: 'move',
      ink: 'move recolour note',
      arrow: 'move recolour note',
    });
  });

  test('can have a picture that needs nothing, or none', () => {
    const pdf = new PdfBuilder();
    const annots = pdf.add('');
    const page = pdf.addPage({ text: ['A page'], entries: `/Annots ${annots}` });
    const plain = pdf.add(
      '/Type /XObject /Subtype /Form /BBox [0 0 20 20]',
      Buffer.from('1 0 0 RG 1 1 18 18 re S'),
    );
    const look = '/Rect [50 50 70 70] /C [1 0 0]';
    pdf.set(
      annots,
      `[<< /Type /Annot /Subtype /Square ${look} /P ${page} /AP << /N ${plain} >> >> << /Subtype /Square ${look} >> << /Subtype /Square /AP << >> >>]`,
    );
    const id = open(pdf.build());
    const marks = engine.marksOn(id, 0);
    expect(marks.map(({ can }) => can.recolour)).toEqual([true, true, false]);
    expect(engine.drawMarks(id, 0, [{ page: 0, id: 0 }], 1)).toHaveLength(1);
  });

  test('stays where it is and as it is, if it mixes with the page in a way of its own', () => {
    const pdf = new PdfBuilder();
    const annots = pdf.add('');
    pdf.addPage({ text: ['A page'], entries: `/Annots ${annots}` });
    const box = '/Subtype /Square /C [1 0 0] /Rect [50 50 70 70]';
    const look = (mode: string) =>
      pdf.add(
        `/Type /XObject /Subtype /Form /BBox [0 0 20 20] /Resources << /ExtGState << /G << /BM ${mode} >> >> >>`,
        Buffer.from('/G gs 1 0 0 RG 1 1 18 18 re S'),
      );
    const looks = ['/Multiply', '/Normal', '/Difference', '[/Darken /Multiply]'].map(look);
    pdf.set(
      annots,
      `[${looks.map((form) => `<< ${box} /AP << /N ${form} >> >>`).join(' ')} << ${box} /BM /Exclusion >>]`,
    );
    const marks = engine.marksOn(open(pdf.build()), 0);
    expect(marks.map(({ isInk, can }) => [isInk, can.move, can.recolour, can.note])).toEqual([
      [true, true, true, true],
      [false, true, true, true],
      [false, false, false, true],
      [false, false, false, true],
      [false, false, false, true],
    ]);
  });

  test('can be far larger than its page, or nothing at all', () => {
    const pdf = new PdfBuilder();
    const annots = pdf.add('');
    pdf.addPage({ text: ['A page'], entries: `/Annots ${annots}` });
    pdf.set(
      annots,
      `[<< /Subtype /Highlight /C [1 1 0] /Rect [0 0 9 9] /QuadPoints [-300000 300000 300000 300000 -300000 -300000 300000 -300000] >> << /Subtype /Ink /C [1 0 0] /Rect [0 0 0 0] /InkList [] >>]`,
    );
    const id = open(pdf.build());
    const [large, none] = engine.marksOn(id, 0);
    // As far as it can be seen, also after it was moved.
    expect(large?.box).toEqual({ x: -595, y: -842, width: 1785, height: 2526 });
    expect(none).toMatchObject({ box: { width: 0, height: 0 }, can: { move: false } });
    const pictures = engine.drawMarks(
      id,
      0,
      [0, 1].map((one) => ({ page: 0, id: one })),
      0.5,
    );
    expect(pictures.map((one) => one.id)).toEqual([0]);
  });

  test('is read page by page, in parts', () => {
    const id = open();
    const first = engine.marksFrom(id, 0, 0);
    expect(first.next).toBe(1);
    const { pages, next } = engine.marksFrom(id, first.next, 1000);
    expect(next).toBe(3);
    expect(pages.map(({ page, marks }) => [page, marks.length])).toEqual([
      [1, 2],
      [2, 1],
    ]);
  });
});

describe('a mark that is removed', () => {
  test('is gone with its popup, its replies and its label, and nothing else changes', async () => {
    const id = open();
    const { id: mark, box } = markOf(id, 'highlight');
    const changes = [{ page: 0, id: mark, isRemoved: true }];
    const saved = await changed(changes, id);
    for (const words of [
      ...[markWords.highlight, markWords.reply, markWords.second, markWords.label],
      ...['0.819611', 'Popup', '/Thumb'],
    ])
      expect([words, isIn(saved, words)]).toEqual([words, false]);
    for (const words of [markWords.box, markWords.note, markWords.hidden, markWords.pair])
      expect([words, isIn(saved, words)]).toEqual([words, true]);
    const spots = differ(look(file), look(saved), 595);
    expect(spots.length).toBeGreaterThan(500);
    for (const [x, y] of spots) {
      expect(x).toBeGreaterThanOrEqual(box.x - 1);
      expect(x).toBeLessThanOrEqual(box.x + box.width + 1);
      expect(y).toBeGreaterThanOrEqual(box.y - 1);
      expect(y).toBeLessThanOrEqual(box.y + box.height + 1);
    }
    expect(await lookAgain(saved, undefined, { marks: gone(id, changes) })).toEqual([]);
  });

  test('takes the other half of a pair with it, and leaves a picture that another one has', async () => {
    const id = open();
    const changes = ['caret', 'stamp'].map((kind) => ({
      ...{ page: 0, id: markOf(id, kind).id, isRemoved: true },
    }));
    const saved = await changed(changes, id);
    const kinds = annotationsOn(saved).map((one) => one.getType());
    expect(kinds).not.toContain('StrikeOut');
    expect(kinds.filter((kind) => kind === 'Stamp')).toHaveLength(1);
    expect(differ(look(saved), look(file), 595).some(([x, y]) => x >= 142 && y > 300)).toBe(false);
  });

  test('stays on another page that shows the same one', async () => {
    const id = open();
    const saved = await changed([{ page: 1, id: markOf(id, 'oval', 1).id, isRemoved: true }], id);
    expect(annotationsOn(saved, 1).map((one) => one.getType())).toEqual(['Text']);
    expect(annotationsOn(saved, 2).map((one) => one.getType())).toEqual(['Circle']);
    expect(differ(look(saved, 2), look(file, 2), 595)).toEqual([]);
  });

  test('is gone with an older copy of it that no page shows', async () => {
    const pdf = new PdfBuilder();
    const [annots, root, element] = [pdf.add(''), pdf.add(''), pdf.add('')];
    pdf.addPage({ text: ['A page'], entries: `/Annots ${annots}` });
    const note = '/Type /Annot /Subtype /Text /Rect [50 50 70 70] /NM (one) /C [1 1 0]';
    const other = pdf.add('<< /Type /Annot /Subtype /Text /Rect [9 9 29 29] /NM (two) >>');
    // An editor left the one before it in the tree for screen readers.
    const old = pdf.add(`<< ${note} /Contents (As it was) >>`);
    pdf.set(annots, `[<< ${note} /Contents (As it is) >> ${other}]`);
    pdf.set(root, `<< /Type /StructTreeRoot /K ${element} >>`);
    pdf.set(
      element,
      `<< /Type /StructElem /S /Annot /P ${root} /K << /Type /OBJR /Obj ${old} >> >>`,
    );
    pdf.catalogue.push(`/StructTreeRoot ${root}`);
    const id = open(pdf.build());
    const gone = await changed([{ page: 0, id: 0, isRemoved: true }], id);
    expect(isIn(gone, 'As it')).toBe(false);
    expect(annotationsOn(gone)).toHaveLength(1);
    const told = await changed([{ page: 0, id: 0, text: 'Other words' }], id);
    expect(isIn(told, 'As it')).toBe(false);
  });

  test('can have empty places beside it in the list', async () => {
    const pdf = new PdfBuilder();
    const box = '/Subtype /Square /C [1 0 0] /Rect [50 50 70 70]';
    pdf.addPage({ text: ['A page'], entries: `/Annots [null << ${box} >> null]` });
    const id = open(pdf.build());
    const [mark] = engine.marksOn(id, 0);
    const saved = await changed([{ page: 0, id: mark?.id ?? -1, isRemoved: true }], id);
    expect(annotationsOn(saved)).toEqual([]);
  });

  test('can stand in the list itself, and links and fields stay', async () => {
    const id = open();
    const saved = await changed([{ page: 0, id: markOf(id, 'arrow').id, isRemoved: true }], id);
    expect(annotationsOn(saved).map((one) => one.getType())).not.toContain('Line');
    const page = new mupdf.PDFDocument(saved).loadPage(0);
    expect(page.getLinks()).toHaveLength(1);
    expect(page.getWidgets()).toHaveLength(1);
  });
});

describe('a mark that is changed', () => {
  test('moves with its picture, its points and its replies', async () => {
    const id = open();
    const box = markOf(id, 'box');
    const ink = markOf(id, 'ink');
    const arrow = markOf(id, 'arrow');
    const saved = await changed(
      [box, ink, arrow].map((mark) => ({ page: 0, id: mark.id, by: [-20, 30] as const })),
      id,
    );
    const after = open(saved);
    for (const [kind, before] of [
      ['box', box],
      ['ink', ink],
      ['arrow', arrow],
    ] as const) {
      const now = markOf(after, kind);
      expect(now.box.x).toBeCloseTo(before.box.x - 20, 1);
      expect(now.box.y).toBeCloseTo(before.box.y + 30, 1);
      expect(now.lines?.[0]?.[0]?.[0]).toBe(
        before.lines?.[0]?.[0] === undefined ? undefined : before.lines[0][0][0] - 20,
      );
    }
    expect(markOf(after, 'box')).toMatchObject({ author: markAuthors.second, text: markWords.box });
  });

  test('moves as it is seen, on a turned page', async () => {
    const id = open();
    const note = markOf(id, 'note', 1);
    const saved = await changed([{ page: 1, id: note.id, by: [15, 40] }], id);
    const now = markOf(open(saved), 'note', 1);
    expect([now.box.x - note.box.x, now.box.y - note.box.y].map(Math.round)).toEqual([15, 40]);
  });

  test('gets another colour and keeps its dashes, its fill and how it is seen through', async () => {
    const id = open();
    const blue = [0.1, 0.2, 0.9] as const;
    const saved = await changed(
      [markOf(id, 'box'), markOf(id, 'highlight'), markOf(id, 'ink')].map((mark) => ({
        ...{ page: 0, id: mark.id, color: blue },
      })),
      id,
    );
    const all = plainly(saved);
    expect(all).toContain('0.9 0.9 1 rg 0.1 0.2 0.9 RG 2 w [6 3] 0 d');
    expect(all).toContain('0.1 0.2 0.9 rg 48 778 112 14 re f');
    expect(all).not.toContain('0.898');
    expect(all).not.toContain('0.819611');
    const after = open(saved);
    expect(markOf(after, 'highlight')).toMatchObject({ isInk: true, text: markWords.highlight });
    expect(markOf(after, 'ink').color?.map((part) => Math.round(part * 10))).toEqual([1, 2, 9]);
  });

  test('has no private copy of itself as it was before', async () => {
    const pdf = new PdfBuilder();
    const annots = pdf.add('');
    pdf.addPage({ text: ['A page'], entries: `/Annots ${annots}` });
    // As one program writes its marks, for itself.
    const box = '/Subtype /Square /C [1 0 0] /Rect [50 50 70 70]';
    pdf.set(
      annots,
      `[<< ${box} /AAPL:AKExtras << /AAPL:AKPDFAnnotationDictionary << ${box} >> >> >>]`,
    );
    const id = open(pdf.build());
    for (const change of [
      { by: [5, 5] as const },
      { color: [0, 0, 1] as const },
      { text: 'New' },
    ]) {
      const changes = [{ page: 0, id: 0, ...change }];
      const saved = await changed(changes, id);
      expect(isIn(saved, 'AAPL')).toBe(false);
      expect(await lookAgain(saved, undefined, { marks: gone(id, changes) })).toEqual([]);
    }
  });

  test('says other words under nobody’s name, and only those', async () => {
    const id = open();
    const changes = [{ page: 0, id: markOf(id, 'highlight').id, text: 'Ja, سليم' }];
    const saved = await changed(changes, id);
    expect(isIn(saved, markWords.highlight)).toBe(false);
    const now = markOf(open(saved), 'highlight');
    expect(now).toMatchObject({ text: 'Ja, سليم', replies: [{ author: markAuthors.second }, {}] });
    expect(now).not.toHaveProperty('author');
    expect(now).not.toHaveProperty('date');
    expect(await lookAgain(saved, undefined, { marks: gone(id, changes) })).toEqual([]);
    // Without any words it is only a mark.
    const empty = await changed([{ page: 0, id: markOf(id, 'highlight').id, text: '' }], id);
    expect(markOf(open(empty), 'highlight').text).toBe('');
  });
});

describe('how a changed mark looks', () => {
  test('the page is drawn without it, and as before the next time', () => {
    const id = open();
    const { width, pixels } = engine.renderPage(id, 0, 1);
    const box = markOf(id, 'box');
    const without = engine.renderPage(id, 0, 1, [box.id]).pixels;
    const spots = differ(pixels, without, width);
    expect(spots.length).toBeGreaterThan(1000);
    for (const [x, y] of spots) {
      expect(x).toBeGreaterThanOrEqual(299);
      expect(y).toBeGreaterThanOrEqual(842 - 661);
    }
    expect(engine.renderPage(id, 0, 1).pixels).toEqual(pixels);
  });

  test('it is drawn alone in its new colour, and the file keeps the old one', () => {
    const id = open();
    const before = [engine.marksOn(id, 0), engine.renderPage(id, 0, 1).pixels];
    const [picture] = engine.drawMarks(
      ...([id, 0, [{ page: 0, id: markOf(id, 'ink').id, color: [1, 0, 0] as const }], 2] as const),
    );
    if (picture === undefined) throw new Error('No picture');
    expect(picture.width).toBeGreaterThan(190);
    let seen = 0;
    for (let at = 0; at < picture.pixels.length; at += 4) {
      if (picture.pixels[at + 3] !== 255) continue;
      seen++;
      expect([...picture.pixels.slice(at, at + 3)]).toEqual([255, 0, 0]);
    }
    expect(seen).toBeGreaterThan(300);
    expect([engine.marksOn(id, 0), engine.renderPage(id, 0, 1).pixels]).toEqual(before);
  });
});

describe('the look at the finished file', () => {
  test('finds a mark that is still there, and its words in a popup', async () => {
    const id = open();
    const changes = [{ page: 0, id: markOf(id, 'highlight').id, isRemoved: true }];
    const marks = gone(id, changes);
    expect(marks.length).toBeGreaterThan(4);
    for (const one of marks.filter(({ type }) => type !== 'label'))
      expect(await lookAgain(file, undefined, { marks: [one] })).toEqual(['marks']);
  });

  test('finds what was said of a mark that is gone', async () => {
    const id = open();
    const marks = gone(id, [{ page: 0, id: markOf(id, 'highlight').id, isRemoved: true }]);
    const label = marks.filter(({ type }) => type === 'label');
    expect(label).toMatchObject([{ text: markWords.label }]);
    const pdf = new mupdf.PDFDocument(file);
    const list = pdf.findPage(0).get('Annots');
    const own = list.get(0);
    list.delete(0);
    pdf.deleteObject(own);
    const bytes = pdf.saveToBuffer('garbage').asUint8Array().slice();
    expect(await lookAgain(bytes, undefined, { marks: label })).toEqual(['marks']);
  });

  test('lets a twin stay that nobody removed', async () => {
    const id = open();
    const changes = [{ page: 0, id: markOf(id, 'note').id, isRemoved: true }];
    const marks = gone(id, changes);
    expect(marks.filter(({ text }) => text === markWords.note)).toMatchObject([{ most: 1 }]);
    expect(await lookAgain(await changed(changes, id), undefined, { marks })).toEqual([]);
    expect(await lookAgain(file, undefined, { marks })).toEqual(['marks']);
  });
});

function gone(id: DocumentId, changes: readonly FileMarkChange[]) {
  const traces = engine.marksGone(id, changes);
  const twins = engine.markTwins(id, changes, traces);
  return traces.map((trace, at) => ({ ...trace, most: twins[at] ?? 0 }));
}
