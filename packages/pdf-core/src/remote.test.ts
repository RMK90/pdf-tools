import { afterEach, expect, test } from 'vitest';
import { EngineError, type EngineCalls } from './engine.ts';
import { connectEngine, serveEngine } from './remote.ts';

let channel: MessageChannel | undefined;
afterEach(() => {
  channel?.port1.close();
  channel?.port2.close();
});

function connect(engine: Partial<EngineCalls>) {
  channel = new MessageChannel();
  const { port1, port2 } = channel;
  serveEngine(port2, engine as EngineCalls);
  port1.start();
  port2.start();
  return { remote: connectEngine(port1), port1 };
}

test('passes arguments and results through', async () => {
  const { remote } = connect({
    renderPage: (id, index, scale) => ({
      width: id,
      height: index,
      pixels: new Uint8ClampedArray([Number(scale)]),
    }),
  });
  expect(await remote.renderPage(4, 5, 6)).toEqual({
    width: 4,
    height: 5,
    pixels: new Uint8ClampedArray([6]),
  });
});

test('matches each answer to its call', async () => {
  const { remote } = connect({ pageCount: (id) => id * 2 });
  expect(await Promise.all([1, 2, 3].map((id) => remote.pageCount(id)))).toEqual([2, 4, 6]);
});

test('passes on the code of an engine error', async () => {
  const { remote } = connect({
    pageCount: () => {
      throw new EngineError('too-large');
    },
  });
  await expect(remote.pageCount(1)).rejects.toMatchObject({ code: 'too-large' });
});

test('hides the text of any other error, which could quote the document', async () => {
  const { remote } = connect({
    pageCount: () => {
      throw new Error('cannot parse "Quarterly report"');
    },
  });
  await expect(remote.pageCount(1)).rejects.toMatchObject({
    code: 'engine-failure',
    message: 'engine-failure',
  });
});

test('fails every open call when the worker dies', async () => {
  const { remote, port1 } = connect({
    pageCount: () => new Promise<never>(() => undefined) as never,
  });
  const call = remote.pageCount(1);
  port1.dispatchEvent(new Event('error'));
  await expect(call).rejects.toMatchObject({ code: 'engine-failure' });
});

test('fails every call, also later ones, when a file of the tool did not arrive', async () => {
  const { remote, port1 } = connect({
    pageCount: () => new Promise<never>(() => undefined) as never,
  });
  const call = remote.pageCount(1);
  port1.dispatchEvent(new Event('not-loaded'));
  await expect(call).rejects.toMatchObject({ code: 'not-loaded' });
  await expect(remote.pageCount(1)).rejects.toMatchObject({ code: 'not-loaded' });
});

test('passes progress to the caller before the result', async () => {
  const { remote } = connect({
    merge: (_ids, _options, onProgress) => {
      onProgress?.(0.5);
      onProgress?.(1);
      return 7;
    },
  });
  const seen: unknown[] = [];
  seen.push(await remote.merge([1], { outline: 'keep' }, (share) => seen.push(share)));
  expect(seen).toEqual([0.5, 1, 7]);
  expect(await remote.merge([1])).toBe(7);
});

test('says a share once for every percent, however often the work reports it', async () => {
  const pages = 2000;
  const { remote } = connect({
    merge: (_ids, _options, onProgress) => {
      // Two rounds over all pages, since some work reads a file twice.
      for (let page = 1; page <= 2 * pages; page++) onProgress?.(((page - 1) % pages) / pages);
      onProgress?.(1);
      return 7;
    },
  });
  const seen: number[] = [];
  await remote.merge([1], { outline: 'keep' }, (share) => seen.push(share));
  expect(seen).toHaveLength(201);
  expect(seen.at(-1)).toBe(1);
});
