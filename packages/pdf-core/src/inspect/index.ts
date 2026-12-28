import type * as mupdf from 'mupdf';
import type { InspectedPages } from './things.ts';
import { lookAtPage, type PageLook } from './pages.ts';

export { cleanCopy } from './clean.ts';
export { factsOf } from './facts.ts';

/**
 * Looks at pages from one on, for about this many milliseconds. A call takes a while in some browsers,
 * and a large file should show what was found before it is done.
 */
export function lookAtPages(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  from: number,
  time: number,
  known: Map<number, PageLook>,
): InspectedPages {
  const end = performance.now() + time;
  const findings: InspectedPages['findings'][number][] = [];
  let next = from;
  do {
    const look = known.get(next) ?? lookAtPage(mu, document, next);
    known.set(next, look);
    findings.push(...look.findings);
    next++;
  } while (next < document.countPages() && performance.now() < end);
  return { findings, next };
}
