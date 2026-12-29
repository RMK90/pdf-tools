import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { fontFiles } from './text/font-files.ts';
import { readFileSync } from 'node:fs';
import {
  fetchWhole,
  isWholeFont,
  QUIET_LIMIT,
  SECOND_TRY_AFTER,
  signOfLife,
  watchQuiet,
} from './load-file.ts';

/** A file whose bytes the test sends when it wants, and the tries to fetch it. */
let tries: {
  readonly url: string;
  readonly cache: RequestCache | undefined;
  readonly send: (text: string) => void;
  readonly end: () => void;
  readonly breakOff: () => void;
  readonly answer: (status: number) => void;
  readonly isAborted: () => boolean;
}[];

// One clock for all of them, as the module remembers when something arrived last.
beforeAll(() => {
  vi.useFakeTimers();
});
afterAll(() => {
  vi.useRealTimers();
});
beforeEach(() => {
  tries = [];
  vi.stubGlobal('fetch', (url: string, { signal, cache }: RequestInit) => {
    let body: ReadableStreamDefaultController<Uint8Array> | undefined;
    const stream = new ReadableStream<Uint8Array>({ start: (control) => void (body = control) });
    const answered = Promise.withResolvers<Response>();
    signal?.addEventListener('abort', () => {
      answered.reject(new DOMException('', 'AbortError'));
      try {
        body?.error(new DOMException('', 'AbortError'));
      } catch {
        // It had ended.
      }
    });
    let isAnswered = false;
    const answer = (status: number) => {
      if (!isAnswered) answered.resolve(new Response(stream, { status }));
      isAnswered = true;
    };
    tries.push({
      url,
      cache,
      answer,
      send: (text) => {
        answer(200);
        body?.enqueue(new TextEncoder().encode(text));
      },
      end: () => body?.close(),
      breakOff: () => body?.error(new TypeError('network error')),
      isAborted: () => signal?.aborted === true,
    });
    return answered.promise;
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const after = (time: number) => vi.advanceTimersByTimeAsync(time);
/** What came of it, without a complaint of Node about a failure nobody has looked at yet. */
function load(isWhole?: (bytes: Uint8Array) => boolean) {
  const result = { text: undefined as string | undefined, code: undefined as unknown };
  void fetchWhole('/file', isWhole).then(
    async (blob) => (result.text = await blob.text()),
    (error: unknown) => (result.code = (error as { code: unknown }).code),
  );
  return result;
}

test('a file that arrives slowly is not a failed one', async () => {
  const result = load();
  for (const letter of 'slow') {
    await after(QUIET_LIMIT - 100);
    tries[0]?.send(letter);
    await after(0);
  }
  await after(QUIET_LIMIT - 100);
  tries[0]?.end();
  await after(0);
  expect(result).toEqual({ text: 'slow', code: undefined });
  expect(tries).toHaveLength(1);
});

test('a file that never arrives is asked for once more, and then given up', async () => {
  const result = load();
  await after(QUIET_LIMIT);
  expect(tries[0]?.isAborted()).toBe(true);
  await after(SECOND_TRY_AFTER);
  expect(tries.map(({ url, cache }) => [url, cache])).toEqual([
    ['/file', 'default'],
    // Whatever the browser kept of the first try is not used.
    ['/file', 'reload'],
  ]);
  expect(result.code).toBeUndefined();
  await after(QUIET_LIMIT);
  expect(result.code).toBe('not-loaded');
  expect(tries).toHaveLength(2);
});

test('a file that stops in the middle, breaks off or comes with an error is asked for again', async () => {
  const stops = load();
  tries[0]?.send('ha');
  await after(QUIET_LIMIT + SECOND_TRY_AFTER);
  tries[1]?.send('whole');
  tries[1]?.end();
  await after(0);
  expect(stops.text).toBe('whole');

  const breaks = load();
  tries[2]?.send('ha');
  await after(0);
  tries[2]?.breakOff();
  await after(SECOND_TRY_AFTER);
  tries[3]?.answer(503);
  await after(0);
  expect(breaks.code).toBe('not-loaded');
});

test('a file that is not whole is asked for again', async () => {
  const result = load((bytes) => bytes.length === 5);
  tries[0]?.send('who');
  tries[0]?.end();
  await after(SECOND_TRY_AFTER);
  tries[1]?.send('whole');
  tries[1]?.end();
  await after(0);
  expect(result.text).toBe('whole');
});

test('bytes of any file count for all, since a server may send one after another', async () => {
  const tooQuiet = vi.fn();
  const stop = watchQuiet(tooQuiet);
  for (let at = 0; at < 3; at++) {
    await after(QUIET_LIMIT - 100);
    signOfLife();
  }
  await after(QUIET_LIMIT - 1);
  expect(tooQuiet).not.toHaveBeenCalled();
  await after(1);
  expect(tooQuiet).toHaveBeenCalledOnce();
  stop();

  const stopped = vi.fn();
  watchQuiet(stopped)();
  await after(QUIET_LIMIT * 2);
  expect(stopped).not.toHaveBeenCalled();
});

test('a font that was cut off is told from a whole one', () => {
  for (const file of Object.values(fontFiles)) {
    const bytes = new Uint8Array(readFileSync(file));
    expect(isWholeFont(bytes)).toBe(true);
    for (const share of [0, 0.0001, 0.5, 0.99])
      expect(isWholeFont(bytes.slice(0, Math.floor(bytes.length * share)))).toBe(false);
  }
});
