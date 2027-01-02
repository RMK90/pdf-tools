import { EngineError, type EngineErrorCode, type EngineSession } from '@pdf-tools/pdf-core';
import { expect, test } from 'vitest';
import { pdfKind } from './look.ts';

interface FakePage {
  readonly lines: number;
  readonly isScan: boolean;
}
const typed: FakePage = { lines: 3, isScan: false };
const scanned: FakePage = { lines: 0, isScan: true };
const empty: FakePage = { lines: 0, isScan: false };

/** An engine with a file of these pages, or one that refuses to open it. */
function sessionWith(pages: readonly FakePage[] | EngineErrorCode) {
  const closed: number[] = [];
  const engine = {
    open: () =>
      typeof pages === 'string' ? Promise.reject(new EngineError(pages)) : Promise.resolve(7),
    pageCount: () => Promise.resolve(pages.length),
    textLines: (_: number, page: number) => {
      const own = (pages as readonly FakePage[])[page] ?? empty;
      return Promise.resolve({ lines: Array(own.lines).fill({}), isScan: own.isScan });
    },
    close: (id: number) => {
      closed.push(id);
      return Promise.resolve();
    },
  };
  return { session: { engine } as unknown as EngineSession, closed };
}
const file = new File(['%PDF-'], 'a.pdf');
const kindWith = (pages: readonly FakePage[] | EngineErrorCode) =>
  pdfKind(sessionWith(pages).session, file);

test('a PDF is a scan when its pages are pictures and none of them has text', async () => {
  expect(await kindWith([scanned, scanned])).toBe('scan');
  expect(await kindWith([scanned, empty])).toBe('scan');
  expect(await kindWith([typed, scanned, scanned])).toBe('text');
  expect(await kindWith([scanned, scanned, typed])).toBe('text');
});

test('a PDF with empty pages opens in the editor, and so does one that asks for its password', async () => {
  expect(await kindWith([empty])).toBe('text');
  expect(await kindWith('encrypted-needs-password')).toBe('text');
});

test('a broken file is told from an engine that did not load', async () => {
  expect(await kindWith('corrupt')).toBe('damaged');
  expect(await kindWith('not-loaded')).toBe('not-loaded');
});

test('the file is closed again', async () => {
  const { session, closed } = sessionWith([typed]);
  await pdfKind(session, file);
  expect(closed).toEqual([7]);
});
