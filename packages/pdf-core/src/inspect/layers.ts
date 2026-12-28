import type * as mupdf from 'mupdf';
import { edited, nameOf, readOperators, type Edit } from '../redact/content.ts';
import { insideOf, isForm } from '../redact/hidden.ts';
import { bytesOf, contentOf, entriesOf, itemsOf } from '../redact/walk.ts';

type PDFObject = mupdf.PDFObject;

/** What of a file is on layers, and which of them a reader shows when it opens the file. */
export interface Layers {
  readonly shown: readonly PDFObject[];
  readonly hidden: readonly PDFObject[];
  /** For what an object or a part of a page says about its layer, or about several. */
  readonly isOff: (membership: PDFObject) => boolean;
}

export function layersOf(document: mupdf.PDFDocument): Layers {
  const root = document.getTrailer().get('Root');
  const groups = itemsOf(root.get('OCProperties', 'OCGs'));
  const start = root.get('OCProperties', 'D');
  const numbers = (key: string) =>
    new Set(start.isDictionary() ? itemsOf(start.get(key)).map((one) => one.asIndirect()) : []);
  const [on, off] = [numbers('ON'), numbers('OFF')];
  const startsOff = start.isDictionary() && start.get('BaseState').toString() === '/OFF';
  const followsView = new Set(
    (start.isDictionary() ? itemsOf(start.get('AS')) : [])
      .filter((rule) => rule.get('Event').toString() === '/View')
      .flatMap((rule) => itemsOf(rule.get('OCGs')).map((one) => one.asIndirect())),
  );
  const isHidden = (group: PDFObject) => {
    const number = group.asIndirect();
    if (followsView.has(number)) {
      const state = group.get('Usage', 'View', 'ViewState').toString();
      if (state === '/OFF' || state === '/ON') return state === '/OFF';
    }
    return startsOff ? !on.has(number) : off.has(number);
  };
  const hidden = groups.filter(isHidden);
  const gone = new Set(hidden.map((one) => one.asIndirect()));
  return {
    hidden,
    shown: groups.filter((one) => !gone.has(one.asIndirect())),
    isOff: (membership) => isOffIn(gone, membership),
  };
}

function isOffIn(off: ReadonlySet<number>, membership: PDFObject): boolean {
  if (!membership.isDictionary()) return false;
  if (membership.get('Type').toString() !== '/OCMD') return off.has(membership.asIndirect());
  const rule = membership.get('VE');
  if (rule.isArray()) return !holds(off, rule);
  const list = membership.get('OCGs');
  const groups = (list.isArray() ? itemsOf(list) : [list]).filter((one) => one.isDictionary());
  if (groups.length === 0) return false;
  const isOff = (one: PDFObject) => off.has(one.asIndirect());
  switch (membership.get('P').toString()) {
    case '/AllOn':
      return groups.some(isOff);
    case '/AnyOff':
      return !groups.some(isOff);
    case '/AllOff':
      return !groups.every(isOff);
    default:
      return groups.every(isOff);
  }
}

/**
 * MuPDF reads some rules about several layers wrongly, such as "only if all are on". So each gets one
 * layer that says the same, or else the picture of the page would not be the one that readers show.
 */
export function settleRules(document: mupdf.PDFDocument): void {
  const { hidden, shown, isOff } = layersOf(document);
  if (hidden.length === 0) return;
  for (let at = 1; at < document.countObjects(); at++) {
    const rule = document.newIndirect(at);
    if (!rule.isDictionary() || rule.get('Type').toString() !== '/OCMD') continue;
    const layer = isOff(rule) ? hidden[0] : shown[0];
    if (layer === undefined) continue;
    for (const key of ['VE', 'P']) rule.delete(key);
    rule.put('OCGs', layer);
  }
}

/** A rule such as "this one and not that one". */
function holds(off: ReadonlySet<number>, rule: PDFObject, depth = 0): boolean {
  if (!rule.isArray()) return !off.has(rule.asIndirect());
  if (depth > 20) return true;
  const [kind, ...parts] = itemsOf(rule);
  const each = parts.map((part) => holds(off, part, depth + 1));
  if (kind?.toString() === '/Not') return each[0] !== true;
  return kind?.toString() === '/Or' ? each.some(Boolean) : each.every(Boolean);
}

/** What puts something on the page, and what has to stand there instead. */
const PAINTS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(['Tj', 'TJ', 'Do', 'sh', 'BI', 'MP', 'DP'].map((one) => [one, ''])),
  ...Object.fromEntries(['f', 'F', 'f*', 'B', 'B*', 'b', 'b*', 'S', 's'].map((one) => [one, 'n'])),
  "'": 'T*',
  '"': 'T*',
};

/** Takes out what is drawn on layers that nobody sees, and then the layers. Returns their number. */
export function forgetHiddenLayers(
  document: mupdf.PDFDocument,
  pages: readonly PDFObject[],
): number {
  const { hidden, shown, isOff } = layersOf(document);
  if (hidden.length === 0) return 0;
  const done = new Set<number>();
  const cutForm = (form: PDFObject, resources: PDFObject) => {
    const number = form.asIndirect();
    if (number !== 0 && done.has(number)) return;
    done.add(number);
    const content = bytesOf(form);
    const clean = withoutLayers(content, resources, isOff);
    if (clean !== content) form.writeStream(clean);
  };
  for (const page of pages) {
    const resources = page.getInheritable('Resources');
    const content = contentOf(page);
    const clean = withoutLayers(content, resources, isOff);
    if (clean !== content) page.put('Contents', document.addStream(clean, {}));
    // Drawings without a list of their own use that of the page.
    const drawings = resources.isDictionary() ? entriesOf(resources.get('XObject')) : [];
    for (const [, form] of drawings)
      if (isForm(form) && !form.get('Resources').isDictionary()) cutForm(form, resources);
    const notes = itemsOf(page.get('Annots'));
    const kept = notes.filter((note) => !isOff(note.get('OC')));
    if (kept.length < notes.length) page.put('Annots', kept);
  }
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    const isPattern = object.isStream() && object.get('PatternType').isNumber();
    if ((isForm(object) || isPattern) && object.get('Resources').isDictionary())
      cutForm(object, object.get('Resources'));
  }
  const gone = new Set(hidden.map((one) => one.asIndirect()));
  forgetNames(document, isOff, gone, shown);
  const root = document.getTrailer().get('Root');
  if (shown.length === 0) {
    root.delete('OCProperties');
    return hidden.length;
  }
  const all = root.get('OCProperties');
  all.put('OCGs', [...shown]);
  for (const set of [all.get('D'), ...itemsOf(all.get('Configs'))]) {
    if (!set.isDictionary()) continue;
    // All that were off are gone.
    for (const key of ['BaseState', 'OFF']) set.delete(key);
    for (const key of ['ON', 'Order', 'Locked', 'RBGroups']) without(set.get(key), gone);
    for (const rule of itemsOf(set.get('AS'))) without(rule.get('OCGs'), gone);
  }
  return hidden.length;
}

/** Lists of layers, also those inside of lists. */
function without(list: PDFObject, gone: ReadonlySet<number>): void {
  if (!list.isArray()) return;
  for (let at = list.length - 1; at >= 0; at--) {
    const item = list.get(at);
    if (gone.has(item.asIndirect())) list.delete(at);
    else without(item, gone);
  }
}

/** A name in a list keeps its layer in the file. What is shown whatever happens needs no rule. */
function forgetNames(
  document: mupdf.PDFDocument,
  isOff: Layers['isOff'],
  gone: ReadonlySet<number>,
  shown: readonly PDFObject[],
): void {
  const names = (value: PDFObject): boolean =>
    value.isArray() ? itemsOf(value).some(names) : gone.has(value.asIndirect());
  const visit = (object: PDFObject) => {
    const properties = object.get('Properties');
    if (properties.isDictionary())
      for (const [name, layer] of entriesOf(properties)) if (isOff(layer)) properties.delete(name);
    if (object.get('Type').toString() === '/OCMD' && !isOff(object))
      if (names(object.get('OCGs')) || names(object.get('VE'))) {
        const groups = object.get('OCGs');
        const own = (groups.isArray() ? itemsOf(groups) : [groups]).filter(
          (one) => one.isIndirect() && !gone.has(one.asIndirect()),
        );
        for (const key of ['VE', 'P']) object.delete(key);
        // Without any layer some readers would not show it.
        object.put('OCGs', own.length > 0 ? own : shown.slice(0, 1));
      }
    for (const inner of insideOf(object)) visit(inner);
  };
  // First the names, since a rule that loses its layers does not hide any more.
  const objects = Array.from({ length: document.countObjects() - 1 }, (_, at) =>
    document.newIndirect(at + 1),
  ).filter((object) => object.isDictionary());
  for (const object of objects) visit(object);
}

/** The same content if nothing of it is hidden. */
function withoutLayers(
  content: Uint8Array,
  resources: PDFObject,
  isOff: Layers['isOff'],
): Uint8Array {
  const named = (kind: string, name: string) =>
    resources.isDictionary() ? resources.get(kind, name) : undefined;
  const cuts: Edit[] = [];
  const marks: boolean[] = [];
  let hidden = 0;
  readOperators(content, (operator, operands, start, end) => {
    const cut = (text = '') => cuts.push({ start, end, text });
    const [first, second] = operands;
    if (operator === 'BDC' || operator === 'BMC') {
      const layer =
        operator === 'BDC' && first?.kind === 'name' && second?.kind === 'name'
          ? nameOf(content, first) === 'OC' && named('Properties', nameOf(content, second))
          : false;
      // Labels inside can repeat the words.
      const isGone = hidden > 0 || (layer !== false && layer !== undefined && isOff(layer));
      marks.push(isGone);
      if (isGone) {
        hidden++;
        cut();
      }
    } else if (operator === 'EMC') {
      if (marks.pop() !== true) return;
      hidden--;
      cut();
    } else if (hidden > 0) {
      const instead = PAINTS[operator];
      if (instead !== undefined) cut(instead);
    } else if (operator === 'Do' && first?.kind === 'name') {
      const drawn = named('XObject', nameOf(content, first));
      if (drawn?.isStream() === true && isOff(drawn.get('OC'))) cut();
    }
  });
  return cuts.length === 0 ? content : edited(content, cuts);
}

const LABEL = /^(?:ActualText|Alt|E)$/;

/** What a label says for copying and for screen readers, where the words themselves were taken out. */
export function withoutIdleLabels(content: Uint8Array): Uint8Array {
  interface Mark {
    readonly labels: Edit[];
    isDrawn: boolean;
  }
  const open: Mark[] = [];
  const cuts: Edit[] = [];
  readOperators(content, (operator, operands) => {
    if (operator === 'BDC' || operator === 'BMC') {
      const labels = operands.flatMap((token, at): Edit[] => {
        const value = operands[at + 1];
        if (token.kind !== 'name' || (value?.kind !== 'string' && value?.kind !== 'hex')) return [];
        if (!LABEL.test(nameOf(content, token))) return [];
        return [{ start: token.start, end: value.end, text: ' ' }];
      });
      open.push({ labels, isDrawn: false });
    } else if (operator === 'EMC') {
      const mark = open.pop();
      if (mark !== undefined && !mark.isDrawn) cuts.push(...mark.labels);
      const outer = open.at(-1);
      if (mark?.isDrawn === true && outer !== undefined) outer.isDrawn = true;
    } else if (operator in PAINTS) {
      const mark = open.at(-1);
      if (mark !== undefined) mark.isDrawn = true;
    }
  });
  if (cuts.length === 0) return content;
  return edited(
    content,
    cuts.sort((one, other) => one.start - other.start),
  );
}
