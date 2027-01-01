import type { RecognisedPage } from '@pdf-tools/reading';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { connectReader } from './connect.ts';
import type { ReaderAnswer, ReaderStart } from './messages.ts';
import { PageTakesTooLong } from './pool.ts';
import type { PageToRead } from './read-page.ts';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const start = {} as ReaderStart;
const wanted = (): PageToRead => ({
  page: 3,
  size: [1, 1],
  drawn: { width: 1, height: 1, pixels: new Uint8ClampedArray(4) },
});

/** A worker that answers when the test says so. */
function connected() {
  const events = new EventTarget();
  const sent: unknown[] = [];
  let isEnded = false;
  const reader = connectReader(
    {
      postMessage: (message) => sent.push(message),
      addEventListener: (type, listener) => {
        events.addEventListener(type, listener);
      },
      terminate: () => {
        isEnded = true;
      },
    },
    start,
  );
  return {
    reader,
    sent,
    isEnded: () => isEnded,
    says: (data: ReaderAnswer) => events.dispatchEvent(new MessageEvent('message', { data })),
    breaks: () => events.dispatchEvent(new Event('error')),
  };
}
const failure = { name: 'EngineError', code: 'engine-failure' };
const minutes = (count: number) => vi.advanceTimersByTimeAsync(count * 60_000);

test('sends what the engine needs first, then a page, and gives what comes back', async () => {
  const { reader, sent, says } = connected();
  const reading = reader.read(wanted());
  expect(sent).toHaveLength(2);
  expect(sent[0]).toBe(start);
  says({ type: 'ready' });
  await reader.ready;
  const page = { page: 3 } as RecognisedPage;
  says({ type: 'page', page });
  await expect(reading).resolves.toBe(page);
});

test('a worker that breaks, or says that it failed, is an error code and is freed', async () => {
  for (const how of ['breaks', 'says'] as const) {
    const worker = connected();
    const reading = expect(worker.reader.read(wanted())).rejects.toMatchObject(failure);
    if (how === 'breaks') worker.breaks();
    else worker.says({ type: 'failed' });
    await reading;
    await expect(worker.reader.ready).rejects.toMatchObject(failure);
    await expect(worker.reader.read(wanted())).rejects.toMatchObject(failure);
    expect(worker.isEnded()).toBe(true);
  }
});

test('a worker that is gone without a word is an error after two minutes, not a hang', async () => {
  const { reader, says, isEnded } = connected();
  const reading = reader.read(wanted());
  const failed = expect(reading).rejects.toMatchObject(failure);
  await minutes(1.5);
  // A page that takes long is no failure while the engine says that it works.
  says({ type: 'alive' });
  await minutes(1.5);
  expect(isEnded()).toBe(false);
  await minutes(1);
  await failed;
  expect(isEnded()).toBe(true);
});

test('a page that takes too long is given up alone, as soon as it may not take longer', async () => {
  const { reader, says, isEnded } = connected();
  let most = Infinity;
  const failed = expect(reader.read(wanted(), () => most)).rejects.toBeInstanceOf(PageTakesTooLong);
  // Getting ready is no part of the page.
  await minutes(1.5);
  says({ type: 'ready' });
  for (let at = 0; at < 20; at++) {
    await minutes(1);
    says({ type: 'alive' });
  }
  expect(isEnded()).toBe(false);
  most = 20.5 * 60_000;
  await minutes(1);
  await failed;
  expect(isEnded()).toBe(true);
});

test('a page on which the engine says nothing for two minutes is given up alone', async () => {
  const { reader, says } = connected();
  says({ type: 'ready' });
  const failed = expect(reader.read(wanted())).rejects.toBeInstanceOf(PageTakesTooLong);
  await minutes(2.5);
  await failed;
});

test('one that has nothing to do may be silent', async () => {
  const { says, isEnded } = connected();
  says({ type: 'ready' });
  await minutes(60);
  expect(isEnded()).toBe(false);
});

test('ending it frees it at once, and what it was reading fails', async () => {
  const { reader, isEnded } = connected();
  const reading = expect(reader.read(wanted())).rejects.toMatchObject(failure);
  reader.end();
  expect(isEnded()).toBe(true);
  await reading;
});
