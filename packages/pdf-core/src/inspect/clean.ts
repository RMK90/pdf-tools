import type * as mupdf from 'mupdf';
import { blobOf } from '../blob.ts';
import { differentAreas, withLooks } from '../compare/pictures.ts';
import type { OnProgress, ShareBox } from '../engine.ts';
import { forgetPrivateNotes, forgetProperties } from '../properties.ts';
import {
  forgetSignatures,
  forgetUnused,
  HOLDERS,
  insideOf,
  ownResources,
  pagesOf,
} from '../redact/hidden.ts';
import { keepingParts } from '../redact/parts.ts';
import { contentOf, entriesOf, itemsOf } from '../redact/walk.ts';
import type { Area } from '../redact/shapes.ts';
import { actionIn, factsOf } from './facts.ts';
import { forgetHiddenLayers, settleRules, withoutIdleLabels } from './layers.ts';
import { lookAtPage, type PageLook } from './pages.ts';
import { isPageText, type CleanCopy, type PageText, type Removed, type Thing } from './things.ts';

type PDFObject = mupdf.PDFObject;

export interface CleanInput {
  /** Opens a copy of its own each time. */
  readonly open: () => mupdf.PDFDocument;
  readonly reopen: (bytes: Uint8Array) => mupdf.PDFDocument;
  /** How to save, with the password of the file. */
  readonly saveOptions: string;
  /** What was seen when the pages were looked at before. */
  readonly known: ReadonlyMap<number, PageLook>;
}

const PDF_TYPE = 'application/pdf';
/** Shares of the work: looking for text, taking it out. The rest is comparing. */
const [LOOK, CUT] = [0.35, 0.2];

/**
 * A copy without the things that were chosen. Nothing is handed over before the saved file was opened
 * again: every page has to look as before, but where a note was taken out (docs/tools/inspect.md).
 */
export function cleanCopy(
  mu: typeof mupdf,
  { open, reopen, saveOptions, known }: CleanInput,
  choices: readonly Thing[],
  onProgress: OnProgress = () => undefined,
): CleanCopy {
  const chosen = new Set(choices);
  const before = open();
  const document = open();
  try {
    settleRules(before);
    const count = document.countPages();
    const hidden = new Map<number, readonly Area[]>();
    /** Text that people could just see, where the page looks different without it. */
    const paled = new Map<number, readonly Area[]>();
    const texts: Partial<Record<PageText, number>> = {};
    const onPage = new Map<number, Thing[]>();
    if (choices.some(isPageText))
      for (let at = 0; at < count; at++) {
        // Before a comment goes that covers them.
        const look = known.get(at) ?? lookAtPage(mu, before, at);
        const places: Area[] = [];
        const inks: Area[] = [];
        for (const [thing, letters] of Object.entries(look.going)) {
          if (!isPageText(thing) || !chosen.has(thing)) continue;
          texts[thing] = (texts[thing] ?? 0) + 1;
          onPage.set(at, [...(onPage.get(at) ?? []), thing]);
          places.push(...letters.map(({ spot }) => spot));
          // What was left to see of them goes too.
          inks.push(...letters.flatMap(({ ink }) => (ink === undefined ? [] : [ink])));
        }
        if (places.length > 0) hidden.set(at, places);
        if (inks.length > 0) paled.set(at, inks);
        onProgress(((at + 1) / count) * LOOK);
      }
    const facts = factsOf(before);
    const pages = pagesOf(document);
    const isCut = chosen.has('hidden-layers') || hidden.size > 0;
    if (isCut) ownResources(pages);
    if (chosen.has('hidden-layers')) forgetHiddenLayers(document, pages);
    let done = 0;
    for (const [at, places] of hidden) {
      forgetText(mu, document, pages[at], at, places);
      onProgress(LOOK + (++done / hidden.size) * CUT);
    }
    const changed = forgetNotes(pages, chosen);
    forgetEntries(document, pages, chosen);
    if (chosen.has('answers')) forgetAnswers(document, pages, changed);
    if (isCut) forgetUnused(document, pages);
    forgetSignature(document, pages, changed);
    // Packed at once, the file would still hold what nothing uses: the engine clears up too late.
    const loose = reopen(saved(document, `garbage,${saveOptions}`));
    let bytes: Uint8Array;
    try {
      bytes = saved(loose, `garbage,compress,objstms,${saveOptions}`);
    } finally {
      loose.destroy();
    }

    /** What was taken out of the drawing of a page, and so can be the reason. */
    const kindsOn = (at: number): Thing[] =>
      onPage.get(at) ??
      (facts.findings.some(({ thing }) => thing === 'hidden-layers') && chosen.has('hidden-layers')
        ? ['hidden-layers']
        : []);
    const after = reopen(bytes);
    try {
      if (after.countPages() !== count) return { outcome: 'refused', reason: 'changed' };
      for (let at = 0; at < count; at++) {
        if (!looksSame(mu, before, after, at, changed.get(at) ?? [], paled.get(at)))
          return { outcome: 'refused', reason: 'changed', page: at, kinds: kindsOn(at) };
        if (hidden.has(at)) {
          const look = lookAtPage(mu, after, at);
          if (look.findings.some(({ thing }) => isPageText(thing) && chosen.has(thing)))
            return { outcome: 'refused', reason: 'left', page: at, kinds: kindsOn(at) };
        }
        onProgress(LOOK + CUT + ((at + 1) / count) * (1 - LOOK - CUT));
      }
    } finally {
      after.destroy();
    }
    const removed: Partial<Record<Thing, number>> = { ...texts };
    for (const { thing, count: often = 1 } of facts.findings)
      if (isThing(thing, chosen)) removed[thing] = (removed[thing] ?? 0) + often;
    for (const [thing, more = 0] of Object.entries(facts.more))
      if (isThing(thing, chosen)) removed[thing] = (removed[thing] ?? 0) + more;
    return {
      outcome: 'done',
      file: blobOf(bytes, PDF_TYPE),
      removed: removed satisfies Removed,
      wasSigned: facts.isSigned,
    };
  } finally {
    document.destroy();
    before.destroy();
  }
}

const isThing = (thing: string, chosen: ReadonlySet<Thing>): thing is Thing =>
  chosen.has(thing as Thing);

function saved(document: mupdf.PDFDocument, options: string): Uint8Array {
  const buffer = document.saveToBuffer(options);
  try {
    return buffer.asUint8Array().slice();
  } finally {
    buffer.destroy();
  }
}

/** Takes out the letters in which these places are, and nothing else. */
function forgetText(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  dictionary: PDFObject | undefined,
  at: number,
  places: readonly Area[],
): void {
  if (dictionary === undefined) return;
  // The engine takes the links over such a place too, and they are not hidden.
  const notes = itemsOf(dictionary.get('Annots'));
  const page = document.loadPage(at);
  try {
    const { REDACT_IMAGE_NONE, REDACT_LINE_ART_NONE, REDACT_TEXT_REMOVE } = mu.PDFPage;
    const mark = page.createAnnotation('Redact');
    mark.setQuadPoints(places.map(([a, b, c, d]): mupdf.Quad => [a, b, c, b, a, d, c, d]));
    keepingParts(document, dictionary, () => {
      page.applyRedactions(false, REDACT_IMAGE_NONE, REDACT_LINE_ART_NONE, REDACT_TEXT_REMOVE);
    });
  } finally {
    page.destroy();
  }
  if (notes.length > 0) dictionary.put('Annots', notes);
  else dictionary.delete('Annots');
  const content = contentOf(dictionary);
  const clean = withoutIdleLabels(content);
  if (clean !== content) dictionary.put('Contents', document.addStream(clean, {}));
}

/** Comments and files on pages. Returns where a page now looks different. */
function forgetNotes(
  pages: readonly PDFObject[],
  chosen: ReadonlySet<Thing>,
): Map<number, PDFObject[]> {
  const changed = new Map<number, PDFObject[]>();
  const isPart = new Set(['/Link', '/Widget']);
  for (const [at, page] of pages.entries()) {
    const notes = itemsOf(page.get('Annots'));
    const gone = new Set<PDFObject>();
    for (const note of notes) {
      const kind = note.get('Subtype').toString();
      const thing = HOLDERS.has(kind) && kind !== '/Redact' ? 'attachments' : 'comments';
      if (!isPart.has(kind) && kind !== '/Popup' && chosen.has(thing)) gone.add(note);
    }
    const numbers = new Set([...gone].map((note) => note.asIndirect()));
    numbers.delete(0);
    // The window that belongs to a comment.
    for (const note of notes)
      if (
        note.get('Subtype').toString() === '/Popup' &&
        (chosen.has('comments') || numbers.has(note.get('Parent').asIndirect()))
      )
        gone.add(note);
    if (gone.size === 0) continue;
    changed.set(at, [...gone]);
    page.put(
      'Annots',
      notes.filter((note) => !gone.has(note)),
    );
  }
  return changed;
}

function forgetEntries(
  document: mupdf.PDFDocument,
  pages: readonly PDFObject[],
  chosen: ReadonlySet<Thing>,
): void {
  if (chosen.has('properties')) forgetProperties(document);
  if (chosen.has('private-notes')) forgetPrivateNotes(document);
  if (chosen.has('thumbnails')) for (const page of pages) page.delete('Thumb');
  const root = document.getTrailer().get('Root');
  const names = root.get('Names');
  const forget = (list: PDFObject, ...keys: readonly string[]) => {
    if (list.isDictionary()) for (const key of keys) list.delete(key);
  };
  const keys: string[] = [];
  if (chosen.has('attachments')) {
    forget(names, 'EmbeddedFiles');
    forget(root, 'Collection');
    keys.push('EF', 'AF');
  }
  if (chosen.has('scripts')) {
    forget(names, 'JavaScript');
    // It can hold scripts too. The fields stay, and readers show them.
    forget(root.get('AcroForm'), 'XFA');
    keys.push('JS');
  }
  if (chosen.has('web-links')) forget(root, 'URI');
  const isBad = (value: PDFObject) => {
    const action = value.isDictionary() ? actionIn(value) : undefined;
    return action !== undefined && chosen.has(action.thing);
  };
  const visit = (list: PDFObject) => {
    for (const key of keys) list.delete(key);
    for (const [key, value] of entriesOf(list)) {
      if (isBad(value)) list.delete(key);
      else if (value.isArray())
        for (let at = value.length - 1; at >= 0; at--) if (isBad(value.get(at))) value.delete(at);
    }
    for (const inner of insideOf(list)) visit(inner);
  };
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (object.isDictionary()) visit(object);
    // Notes that only one program knows can name the file itself.
    if (
      chosen.has('attachments') &&
      object.isStream() &&
      object.get('Type').toString() === '/EmbeddedFile'
    ) {
      object.writeStream('');
      object.delete('Type');
    }
    // A list of actions with a number of its own.
    if (object.isArray())
      for (let item = object.length - 1; item >= 0; item--)
        if (isBad(object.get(item))) object.delete(item);
  }
}

/** Fields stay, and are empty. */
function forgetAnswers(
  document: mupdf.PDFDocument,
  pages: readonly PDFObject[],
  changed: Map<number, PDFObject[]>,
): void {
  const form = document.getTrailer().get('Root', 'AcroForm');
  if (!form.isDictionary()) return;
  form.delete('XFA');
  const emptied = new Set<number>();
  const empty = (field: PDFObject, kind: string, depth: number) => {
    if (depth > 20 || !field.isDictionary()) return;
    const own = field.get('FT').isName() ? field.get('FT').asName() : kind;
    if (own === 'Sig') return;
    for (const key of ['V', 'DV', 'RV', 'I']) field.delete(key);
    if (field.get('Rect').isArray()) {
      emptied.add(field.asIndirect());
      if (own === 'Btn') {
        if (field.get('AS').isName()) field.put('AS', document.newName('Off'));
      } else field.delete('AP');
    }
    for (const kid of itemsOf(field.get('Kids'))) empty(kid, own, depth + 1);
  };
  for (const field of itemsOf(form.get('Fields'))) empty(field, '', 0);
  for (const [at, page] of pages.entries()) {
    const own = itemsOf(page.get('Annots')).filter((note) => emptied.has(note.asIndirect()));
    if (own.length > 0) changed.set(at, [...(changed.get(at) ?? []), ...own]);
  }
}

/** Any change breaks a signature, so the copy does not say that it is signed. */
function forgetSignature(
  document: mupdf.PDFDocument,
  pages: readonly PDFObject[],
  changed: Map<number, PDFObject[]>,
): void {
  const root = document.getTrailer().get('Root');
  const form = root.get('AcroForm');
  const wasSigned = forgetSignatures(form) || root.get('Perms').isDictionary();
  if (!wasSigned) return;
  root.delete('Perms');
  for (const [at, page] of pages.entries()) {
    const signs = itemsOf(page.get('Annots')).filter(
      (note) =>
        note.isDictionary() &&
        [note.get('FT'), note.get('Parent', 'FT')].some((kind) => kind.toString() === '/Sig'),
    );
    if (signs.length > 0) changed.set(at, [...(changed.get(at) ?? []), ...signs]);
  }
  if (form.isDictionary()) form.delete('SigFlags');
}

/** Draws a page as it was and as it is. Where a note went, it may differ. */
function looksSame(
  mu: typeof mupdf,
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  at: number,
  gone: readonly PDFObject[],
  /** Letters that went, in points of the page. */
  letters: readonly Area[] = [],
): boolean {
  const pages = [before.loadPage(at), after.loadPage(at)] as const;
  try {
    const [[x0, y0, x1, y1], other] = [pages[0].getBounds(), pages[1].getBounds()];
    if ([x0, y0, x1, y1].some((side, own) => Math.abs(side - (other[own] ?? 0)) > 0.01))
      return false;
    const transform = pages[0].getTransform();
    const known = gone.map((note): ShareBox => {
      const [a = 0, b = 0, c = 0, d = 0] = itemsOf(note.get('Rect')).map((side) =>
        side.isNumber() ? side.asNumber() : 0,
      );
      const [left, top, right, bottom] = mu.Rect.transform([a, b, c, d], transform);
      const [width, height] = [x1 - x0, y1 - y0];
      // Signs of notes have a size of their own, whatever their place says.
      const ROOM = 30;
      return {
        x: (Math.min(left, right) - ROOM - x0) / width,
        y: (Math.min(top, bottom) - ROOM - y0) / height,
        width: (Math.abs(right - left) + 2 * ROOM) / width,
        height: (Math.abs(bottom - top) + 2 * ROOM) / height,
      };
    });
    for (const [left, top, right, bottom] of letters)
      known.push({
        x: (left - x0) / (x1 - x0),
        y: (top - y0) / (y1 - y0),
        width: (right - left) / (x1 - x0),
        height: (bottom - top) / (y1 - y0),
      });
    return withLooks(
      mu,
      pages,
      (one, two) => differentAreas(one, two, known, { mayMove: true }).length === 0,
    );
  } finally {
    for (const page of pages) page.destroy();
  }
}
