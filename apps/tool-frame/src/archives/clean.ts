import { isPageText, type PageText, type Thing } from '@pdf-tools/pdf-core';
import { chosenThings, typeOf, type NotCleaned, type OptionValues } from '@pdf-tools/ui';
import { checked } from '../checked.ts';
import { codeOf, isPdf, type Engines } from './engines.ts';
import { withoutNotes } from './picture-notes.ts';

/** What is no page text can be looked for in the finished file by code of its own. */
export type Without = readonly Exclude<Thing, PageText>[];

export type Cleaned =
  | { readonly type: 'done'; readonly file: Blob; readonly without: Without }
  | { readonly type: 'not'; readonly why: NotCleaned }
  /** Neither PDF nor picture. Nobody looked at it. */
  | { readonly type: 'other' };

/** How long the engine looks at pages before it says what it found, in milliseconds. */
const INSPECT_TIME = 250;
/** Pictures that a browser does not know, and that hold as much about their day and place. */
const RAW = /\.(?:tiff?|dng|cr[23]|nef|arw|orf|rw2|raf|svg|psd|heic|heif|avif)$/i;

/**
 * A file without what its pages or its pixels do not show, as "inspect" does it with what it ticks by
 * itself. Checked again by code that took nothing out (D-181). What cannot be done is said, and why.
 */
export async function withoutHiddenData(
  file: File,
  engines: Engines,
  ticked: OptionValues,
): Promise<Cleaned> {
  if (await isPdf(file)) return pdf(file, engines, ticked);
  const isPicture = typeOf(file).startsWith('image/') || RAW.test(file.name);
  if (!isPicture) return { type: 'other' };
  const clean = await withoutNotes(file);
  return clean === undefined
    ? { type: 'not', why: 'kind' }
    : { type: 'done', file: clean, without: [] };
}

async function pdf(file: File, engines: Engines, ticked: OptionValues): Promise<Cleaned> {
  try {
    const engine = engines.pdf;
    const id = await engine.open(file);
    const pages = await engine.pageCount(id);
    const { findings: facts, more, isSigned } = await engine.inspectFile(id);
    // A copy is no longer what was signed. That is not for this tool to decide.
    if (isSigned) return { type: 'not', why: 'signed' };
    let findings = facts;
    for (let looked = 0; looked < pages;) {
      const found = await engine.inspectPages(id, looked, INSPECT_TIME);
      findings = [...findings, ...found.findings];
      looked = found.next;
    }
    const things = chosenThings({ findings, more, isSigned, looked: pages, pages }, ticked);
    if (things.length === 0) return { type: 'done', file, without: [] };
    const copy = await engine.cleanCopy(id, things);
    if (copy.outcome === 'refused') return { type: 'not', why: 'refused' };
    const without = things.filter((thing): thing is Exclude<Thing, PageText> => !isPageText(thing));
    await checked(engine, copy.file, { without }, id);
    return { type: 'done', file: copy.file, without };
  } catch (error) {
    const code = codeOf(error);
    if (code === 'not-loaded') throw error;
    return { type: 'not', why: code === 'encrypted-needs-password' ? 'locked' : 'refused' };
  } finally {
    engines.endPdf();
  }
}
