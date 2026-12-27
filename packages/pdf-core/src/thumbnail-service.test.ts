import { expect, test } from 'vitest';
import type { Served } from './remote.ts';
import { connectThumbnails, serveThumbnails, THUMBNAIL_SIZE } from './thumbnail-service.ts';

/** Both ends of a worker's port, in one place. Messages arrive in a later task, as in a browser. */
function pair() {
  const sides = [new EventTarget(), new EventTarget()] as const;
  const end = (from: number) => ({
    postMessage: (data: unknown) => {
      setTimeout(() => sides[1 - from]?.dispatchEvent(new MessageEvent('message', { data })), 0);
    },
    addEventListener: (type: string, listener: (event: Event) => void) => {
      sides[from]?.addEventListener(type, listener);
    },
  });
  return { page: end(0), worker: end(1) };
}

const tick = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 5);
  });
const notBusy: Served = { isBusy: () => false, idle: () => Promise.resolve() };

function setup(served: Served = notBusy) {
  const { page, worker } = pair();
  const drawn: string[] = [];
  const engine = Promise.resolve({
    renderThumbnail: (document: number, index: number, fit: number) => {
      drawn.push(`${String(document)}:${String(index)}${fit < THUMBNAIL_SIZE ? ' small' : ''}`);
      return new Uint8Array([document, index]);
    },
  });
  serveThumbnails(worker, engine, served, tick);
  const client = connectThumbnails(page);
  const received: string[] = [];
  client.onThumbnail((document, index, image) => {
    expect(image.type).toBe('image/jpeg');
    received.push(`${String(document)}:${String(index)}`);
  });
  return { client, drawn, received };
}

test('draws every page small first, the most urgent before the others, and then sharp', async () => {
  const { client, drawn, received } = setup();
  client.want(1, [
    { page: 2, priority: 2 },
    { page: 0, priority: 0 },
    { page: 1, priority: 1 },
  ]);
  await expect.poll(() => received).toEqual(['1:0', '1:1', '1:2', '1:0', '1:1', '1:2']);
  expect(drawn).toEqual(['1:0 small', '1:1 small', '1:2 small', '1:0', '1:1', '1:2']);
});

test('pages that scrolled away before their turn are never drawn', async () => {
  const { client, drawn, received } = setup();
  client.want(
    1,
    Array.from({ length: 50 }, (_, page) => ({ page, priority: page })),
  );
  client.want(1, [{ page: 40, priority: 0 }]);
  await expect.poll(() => received).toContain('1:40');
  await tick();
  expect(drawn.length).toBeLessThan(5);
});

test('a page drawn before comes from the cache', async () => {
  const { client, drawn, received } = setup();
  client.want(1, [{ page: 0, priority: 0 }]);
  await expect.poll(() => received).toEqual(['1:0', '1:0']);
  client.want(1, []);
  client.want(1, [{ page: 0, priority: 0 }]);
  // Sharp at once, and only once.
  await expect.poll(() => received).toEqual(['1:0', '1:0', '1:0']);
  await tick();
  await tick();
  await tick();
  expect(received).toHaveLength(3);
  expect(drawn).toEqual(['1:0 small', '1:0']);
});

test('waits while the tool has calls to answer', async () => {
  let busy = true;
  const idle = Promise.withResolvers<undefined>();
  const { client, drawn } = setup({ isBusy: () => busy, idle: () => idle.promise });
  client.want(1, [{ page: 0, priority: 0 }]);
  await tick();
  await tick();
  expect(drawn).toEqual([]);
  busy = false;
  idle.resolve(undefined);
  await expect.poll(() => drawn).toEqual(['1:0 small', '1:0']);
});
