import type * as mupdf from 'mupdf';
import { edited, nameOf, numberOf, readOperators, type Edit, type Token } from './content.ts';
import { joinedStrings, lettersApart } from './strings.ts';
import { bytesOf, contentOf, entriesOf } from './walk.ts';

type PDFObject = mupdf.PDFObject;

/**
 * Settings that a reused part (a form) takes over from where it is drawn, by the operator that makes
 * them, with what they are on a new page: spacing of letters and words, width, space between lines, way
 * of painting and height of text; width, ends, corners and points of lines.
 */
const USUAL = { Tc: 0, Tw: 0, Tz: 100, TL: 0, Tr: 0, Ts: 0, w: 1, J: 0, j: 0, M: 10 } as const;
type Setting = keyof typeof USUAL;
type Settings = Readonly<Record<Setting, number>>;
const isSetting = (operator: string): operator is Setting => Object.hasOwn(USUAL, operator);
const settings = Object.keys(USUAL) as Setting[];
/** The same in a list of settings, which "gs" takes. */
const IN_LIST = { w: 'LW', J: 'LC', j: 'LJ', M: 'ML' } as const;

/** Parts can draw parts. Files that go round in circles exist. */
const DEEPEST = 12;

/** Where a part is drawn, and with which settings. */
interface Use {
  readonly name: Token;
  readonly part: PDFObject;
  readonly at: Settings;
}

function usesOf(content: Uint8Array, resources: PDFObject, start: Settings): Use[] {
  const uses: Use[] = [];
  const saved: Settings[] = [];
  let now = start;
  readOperators(content, (operator, operands) => {
    const [first, second] = operands;
    const set = (setting: Setting, value: number) => {
      now = { ...now, [setting]: value };
    };
    if (isSetting(operator)) set(operator, numberOf(content, first));
    else if (operator === 'q') saved.push(now);
    else if (operator === 'Q') now = saved.pop() ?? now;
    else if (operator === 'TD') set('TL', -numberOf(content, second));
    else if (operator === '"') {
      set('Tw', numberOf(content, first));
      set('Tc', numberOf(content, second));
    } else if (operator === 'gs' && first?.kind === 'name') {
      const list = resources.get('ExtGState', nameOf(content, first));
      if (!list.isDictionary()) return;
      for (const [setting, key] of Object.entries(IN_LIST)) {
        const value = list.get(key);
        if (value.isNumber()) set(setting as Setting, value.asNumber());
      }
    } else if (operator === 'Do' && first?.kind === 'name') {
      const part = resources.get('XObject', nameOf(content, first));
      if (part.isStream() && part.get('Subtype').toString() === '/Form')
        uses.push({ name: first, part, at: now });
    }
  });
  return uses;
}

/** Whatever these settings have that a new page has not, as operators. */
const written = (at: Settings, value: (setting: Setting) => number): string =>
  settings
    .filter((setting) => at[setting] !== USUAL[setting])
    .map((setting) => `${String(value(setting))} ${setting}\n`)
    .join('');
const before = (text: string, content: Uint8Array) =>
  text === '' ? content : edited(content, [{ start: 0, end: 0, text }]);

const resourcesOf = (part: PDFObject, holder: PDFObject): PDFObject =>
  part.get('Resources').isDictionary() ? part.get('Resources') : holder;

/**
 * The engine writes a page anew when it takes something out of it, with a copy of each part for each
 * use. It takes every part for one that begins with the usual settings, and leaves out of the page and
 * of the part what sets them so. The part is then drawn with those of the text before it. So before the
 * work each part says itself with which settings it begins, and after it each part sets back what the
 * new page leaves behind. Each letter stands alone meanwhile, see strings.ts.
 */
export function keepingParts(document: mupdf.PDFDocument, page: PDFObject, work: () => void): void {
  const resources = page.getInheritable('Resources');
  if (!resources.isDictionary()) {
    work();
    return;
  }
  const added: (() => void)[] = [];
  const content = contentOf(page);
  const spoken = withOwnSettings({ document, added }, content, resources, USUAL, 0);
  if (spoken !== content) page.put('Contents', document.addStream(spoken, {}));
  work();
  // Nothing may go on naming them: they hold what was taken out.
  for (const forget of added) forget();
  const made = contentOf(page);
  setBack(made, page.getInheritable('Resources'), 0);
  const joined = joinedStrings(made);
  if (joined !== made) page.put('Contents', document.addStream(joined, {}));
}

interface Rewriting {
  readonly document: mupdf.PDFDocument;
  /** Takes the names of the copies out of the lists again. */
  readonly added: (() => void)[];
}

/** The content with other names for parts that got their settings. The same content if none did. */
function withOwnSettings(
  rewriting: Rewriting,
  content: Uint8Array,
  resources: PDFObject,
  start: Settings,
  depth: number,
): Uint8Array {
  if (depth > DEEPEST) return content;
  const { document, added } = rewriting;
  const edits: Edit[] = [];
  for (const { name, part, at } of usesOf(content, resources, start)) {
    const own = bytesOf(part);
    const inner = resourcesOf(part, resources);
    const spoken = before(
      written(at, (setting) => at[setting]),
      withOwnSettings(rewriting, own, inner, at, depth + 1),
    );
    if (spoken === own) continue;
    const entries = entriesOf(part).filter(
      ([key]) => !['Length', 'Filter', 'DecodeParms'].includes(key),
    );
    const copy = document.addStream(spoken, Object.fromEntries(entries));
    const parts = resources.get('XObject');
    const copyName = `Own${String(copy.asIndirect())}`;
    parts.put(copyName, copy);
    added.push(() => {
      parts.delete(copyName);
    });
    edits.push({ start: name.start, end: name.end, text: `/${copyName}` });
  }
  const renamed = edits.length === 0 ? content : edited(content, edits);
  return lettersApart(renamed, resources);
}

function setBack(content: Uint8Array, resources: PDFObject, depth: number): void {
  if (depth > DEEPEST || !resources.isDictionary()) return;
  for (const { part, at } of usesOf(content, resources, USUAL)) {
    const own = bytesOf(part);
    setBack(own, resourcesOf(part, resources), depth + 1);
    const text = written(at, (setting) => USUAL[setting]);
    const whole = before(text, joinedStrings(own));
    if (whole !== own) part.writeStream(whole);
  }
}
