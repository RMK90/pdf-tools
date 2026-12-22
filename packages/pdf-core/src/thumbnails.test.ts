import { describe, expect, test } from 'vitest';
import { ByteCache, ThumbnailQueue } from './thumbnails.ts';

describe('ByteCache', () => {
  const bytes = (size: number) => new Uint8Array(size);

  test('keeps entries until their total size is over the cap, then drops the oldest used', () => {
    const cache = new ByteCache(100);
    cache.set('a', bytes(40));
    cache.set('b', bytes(40));
    expect(cache.get('a')).toHaveLength(40);
    cache.set('c', bytes(40));
    expect([cache.has('a'), cache.has('b'), cache.has('c')]).toEqual([true, false, true]);
    expect(cache.size).toBe(80);
  });

  test('never keeps an entry larger than the cap', () => {
    const cache = new ByteCache(10);
    cache.set('big', bytes(11));
    expect(cache.has('big')).toBe(false);
    expect(cache.size).toBe(0);
  });

  test('forgets every entry of a document at once', () => {
    const cache = new ByteCache(100);
    cache.set('1:0', bytes(1));
    cache.set('1:1', bytes(1));
    cache.set('2:0', bytes(1));
    cache.deleteWhere((key) => key.startsWith('1:'));
    expect([cache.has('1:0'), cache.has('1:1'), cache.has('2:0')]).toEqual([false, false, true]);
    expect(cache.size).toBe(1);
  });
});

describe('ThumbnailQueue', () => {
  test('hands out the most urgent page first, each page once', () => {
    const queue = new ThumbnailQueue();
    queue.want(1, [
      { page: 5, priority: 2 },
      { page: 3, priority: 0 },
      { page: 4, priority: 1 },
    ]);
    expect([queue.next(), queue.next(), queue.next(), queue.next()]).toEqual([
      { document: 1, page: 3 },
      { document: 1, page: 4 },
      { document: 1, page: 5 },
      undefined,
    ]);
  });

  test('a new list for a document cancels the pages it no longer has', () => {
    const queue = new ThumbnailQueue();
    queue.want(1, [
      { page: 0, priority: 0 },
      { page: 1, priority: 1 },
    ]);
    // Scrolled on: page 1 is still in view, page 0 is not, and page 9 came into view.
    queue.want(1, [
      { page: 9, priority: 0 },
      { page: 1, priority: 1 },
    ]);
    expect([queue.next(), queue.next(), queue.next()]).toEqual([
      { document: 1, page: 9 },
      { document: 1, page: 1 },
      undefined,
    ]);
  });

  test('a page that was handed out is not handed out again while it stays wanted', () => {
    const queue = new ThumbnailQueue();
    queue.want(1, [{ page: 0, priority: 0 }]);
    expect(queue.next()).toEqual({ document: 1, page: 0 });
    queue.want(1, [
      { page: 0, priority: 0 },
      { page: 1, priority: 1 },
    ]);
    expect([queue.next(), queue.next()]).toEqual([{ document: 1, page: 1 }, undefined]);
  });

  test('a page wanted again after it scrolled away is handed out again', () => {
    const queue = new ThumbnailQueue();
    queue.want(1, [{ page: 0, priority: 0 }]);
    queue.next();
    queue.want(1, []);
    queue.want(1, [{ page: 0, priority: 0 }]);
    expect(queue.next()).toEqual({ document: 1, page: 0 });
  });

  test('documents are kept apart, and a closed one is forgotten', () => {
    const queue = new ThumbnailQueue();
    queue.want(1, [{ page: 0, priority: 1 }]);
    queue.want(2, [{ page: 0, priority: 0 }]);
    queue.forget(2);
    expect([queue.next(), queue.next()]).toEqual([{ document: 1, page: 0 }, undefined]);
  });
});
