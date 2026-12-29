import { readPages } from '@pdf-tools/reading';
import type * as mupdf from 'mupdf';
import { walkPage } from '../redact/walk.ts';
import { lettersOf } from '../text/letters.ts';
import { codesIn } from './labels.ts';
import { isArabic } from './letters.ts';
import { writeTables, type FontPlan } from './plan.ts';
import type { ArabicExample } from './report.ts';
import { writeTable, type Letters } from './table.ts';

const MOST_EXAMPLES = 5;
/** A page with so many repaired letters has enough words. */
const ENOUGH = 60;
/** Pages that are looked at to find one. */
const MOST_PAGES = 40;

/**
 * Words of one page as they come out before and after. Chrome turns two letters of one sign round when it
 * reads from right to left, which our own reader does not, so they are turned before the page is read:
 * people should see what they get when they copy.
 */
export function examplesOf(
  open: () => mupdf.PDFDocument,
  plans: readonly FontPlan[],
): ArabicExample[] {
  const documents: mupdf.PDFDocument[] = [];
  const openCopy = () => {
    const document = open();
    documents.push(document);
    return document;
  };
  try {
    const [before, after] = [openCopy(), openCopy()];
    const isLabelled = plans.some(({ labelled }) => labelled.size > 0);
    const page = bestPage(before, plans);
    if (page === undefined) return [];
    writeTables(before, plans, (plan) => plan.before && copied(plan.before, plan.size));
    writeTables(after, plans, (plan) => copied(plan.after, plan.size));
    const words = wordsOn(before, page);
    if (isLabelled) {
      const marked = openCopy();
      writeTables(marked, plans, (plan) => copied(withMarks(plan), plan.size));
      const marks = wordsOn(marked, page);
      // The same signs in the same places, so the same words.
      for (const [at, { text }] of marks.entries()) {
        const word = words[at];
        if (word !== undefined && text.endsWith(MARK) && marks.length === words.length)
          words[at] = { ...word, text: turned(word.text) };
      }
    }
    return differentWords(words, wordsOn(after, page)).map((both) => ({ ...both, page }));
  } finally {
    for (const document of documents) document.destroy();
  }
}

const copied = (letters: Letters, size: 1 | 2) =>
  writeTable(
    new Map(
      [...letters].map(([code, text]) => [code, isArabic(text) ? turned(text) : text] as const),
    ),
    size,
  );
const turned = (text: string) => Array.from(text).reverse().join('');

/** A letter that no file has, for each sign with a label that goes. */
const MARK = '\u08A0';
/** Chrome turns a word round when its last letter has a label (docs/studies/arabic-printed.md). */
const withMarks = ({ after, labelled }: FontPlan): Letters =>
  new Map([...after].map(([code, text]) => [code, labelled.has(code) ? MARK : text] as const));

function bestPage(document: mupdf.PDFDocument, plans: readonly FontPlan[]): number | undefined {
  const byFont = new Map(plans.map((plan) => [plan.font, plan]));
  const pages = [...new Set(plans.flatMap((plan) => plan.pages))].sort((a, b) => a - b);
  let best: { readonly page: number; readonly often: number } | undefined;
  for (const page of pages.slice(0, MOST_PAGES)) {
    let often = 0;
    walkPage(document.findPage(page), {
      onText(font, bytes) {
        const plan = byFont.get(font.asIndirect());
        if (plan === undefined) return;
        for (const code of codesIn(bytes, plan.size)) if (plan.isChanged(code)) often++;
      },
    });
    if (often > (best?.often ?? 0)) best = { page, often };
    if (often >= ENOUGH) break;
  }
  return best?.page;
}

interface Word {
  readonly text: string;
  readonly box: readonly [number, number, number, number];
}

function wordsOn(document: mupdf.PDFDocument, at: number): Word[] {
  const page = document.loadPage(at);
  try {
    return readPages([lettersOf(page)]).flatMap(({ lines }) =>
      lines.flatMap(({ cells }) => cells.flat().map(({ text, box }) => ({ text, box }))),
    );
  } finally {
    page.destroy();
  }
}

/** Words of the second list that the first one has otherwise, each once, the longer ones first. */
function differentWords(before: readonly Word[], after: readonly Word[]) {
  const found = new Map<string, { readonly before: string; readonly after: string }>();
  for (const { text, box } of after) {
    if (!isArabic(text.normalize('NFKC')) || !/^[\p{L}\p{M}]+$/u.test(text)) continue;
    const [x0, y0, x1, y1] = box;
    // What was one word can have been two, with a space where a letter was not known.
    const parts = before.filter(({ box: [left, top, right, bottom] }) => {
      const [x, y] = [(left + right) / 2, (top + bottom) / 2];
      return x > x0 && x < x1 && y > y0 && y < y1;
    });
    const old = parts.map((part) => part.text).join(' ');
    if (parts.length === 0 || old === text || found.has(text)) continue;
    found.set(text, { before: old, after: text });
  }
  // A word of two letters shows little, and one of twenty is often several.
  const all = [...found.values()];
  const isGood = ({ after: { length } }: { readonly after: string }) => length >= 4 && length <= 12;
  return [...all.filter(isGood), ...all.filter((word) => !isGood(word))].slice(0, MOST_EXAMPLES);
}
