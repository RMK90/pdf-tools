import { EngineError, type EngineSession } from '@pdf-tools/pdf-core';
import { pagesToLookAt } from './kind.ts';

/** "text" stands for everything that the editor opens, also a file that asks for its password there. */
export type PdfKind = 'text' | 'scan' | 'damaged' | 'not-loaded';

/**
 * Whether a PDF is a scan: its pages are pictures, and none of those that are looked at has text. One page with text
 * is enough for the editor, which is also right for a page that is empty.
 */
export async function pdfKind({ engine }: EngineSession, file: File): Promise<PdfKind> {
  try {
    const id = await engine.open(file);
    try {
      let isScan = false;
      for (const page of pagesToLookAt(await engine.pageCount(id))) {
        const found = await engine.textLines(id, page);
        if (found.lines.length > 0) return 'text';
        isScan ||= found.isScan;
      }
      return isScan ? 'scan' : 'text';
    } finally {
      void engine.close(id).catch(() => undefined);
    }
  } catch (error) {
    const code = error instanceof EngineError ? error.code : undefined;
    if (code === 'not-loaded') return 'not-loaded';
    return code === 'corrupt' ? 'damaged' : 'text';
  }
}
