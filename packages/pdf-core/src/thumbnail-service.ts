import type { DocumentId, EngineCalls } from './engine.ts';
import type { Served } from './remote.ts';
import { ByteCache, ThumbnailQueue, type WantedPage } from './thumbnails.ts';

/**
 * Longest side of a thumbnail in pixels: sharp at one and a half times the size of a cell of the
 * page grid. More would take longer to draw than it is worth.
 */
export const THUMBNAIL_SIZE = 360;
/**
 * Of the picture that comes first. Nearly all of the time goes into the JPEG, so that this one takes a
 * quarter of it. Every page in view can be recognised before the first one is sharp.
 */
const SMALL_SIZE = 160;
/** About two thousand thumbnails. Each one is a JPEG of 10 to 20 KB. */
const CACHE_BYTES = 32 * 1024 * 1024;

/** From the page: the pages of a document that it would like to show now, most urgent first. */
export interface ThumbnailWish {
  readonly thumbnails: { readonly document: DocumentId; readonly wanted: readonly WantedPage[] };
}

/** To the page: one thumbnail. */
export interface ThumbnailMade {
  readonly thumbnail: {
    readonly document: DocumentId;
    readonly page: number;
    readonly bytes: Uint8Array<ArrayBuffer>;
  };
}

interface Port {
  postMessage: (message: unknown, transfer: Transferable[]) => void;
  addEventListener: (type: string, listener: (event: Event) => void) => void;
}

export function isThumbnailWish(data: unknown): data is ThumbnailWish {
  return typeof data === 'object' && data !== null && 'thumbnails' in data;
}

/**
 * Draws thumbnails in the worker between the calls of the tool, which always go first. Pages are
 * drawn one at a time, most urgent first, and the worker listens for new wishes after each one.
 */
export function serveThumbnails(
  port: Port,
  engine: Promise<Pick<EngineCalls, 'renderThumbnail'>>,
  served: Served,
  pause: () => Promise<void>,
): void {
  const small = new ThumbnailQueue();
  const sharp = new ThumbnailQueue();
  const cache = new ByteCache(CACHE_BYTES);
  let isRunning = false;

  const pump = async () => {
    if (isRunning) return;
    isRunning = true;
    try {
      const calls = await engine;
      for (;;) {
        await pause();
        if (served.isBusy()) {
          await served.idle();
          continue;
        }
        const first = small.next();
        const next = first ?? sharp.next();
        if (next === undefined) break;
        const { document, page } = next;
        const key = `${String(document)}:${String(page)}`;
        let bytes = cache.get(key);
        // Drawn before: sharp at once, and not again.
        if (bytes !== undefined && first !== undefined) sharp.skip(document, page);
        try {
          bytes ??= calls.renderThumbnail(
            document,
            page,
            first === undefined ? THUMBNAIL_SIZE : SMALL_SIZE,
          );
        } catch {
          // A page that cannot be drawn keeps its placeholder.
          sharp.skip(document, page);
          continue;
        }
        if (first === undefined) cache.set(key, bytes);
        // A copy, so that the cached bytes stay here.
        const copy = new Uint8Array(bytes);
        port.postMessage({ thumbnail: { document, page, bytes: copy } } satisfies ThumbnailMade, [
          copy.buffer,
        ]);
      }
    } finally {
      isRunning = false;
    }
  };

  port.addEventListener('message', (event) => {
    const { data } = event as MessageEvent<unknown>;
    if (!isThumbnailWish(data)) return;
    const { document, wanted } = data.thumbnails;
    for (const queue of [small, sharp]) {
      if (wanted.length === 0) queue.forget(document);
      else queue.want(document, wanted);
    }
    void pump();
  });
}

/** The page's side: asks for thumbnails and receives them as JPEG images. */
export interface ThumbnailClient {
  /** Replaces the list of pages wanted for a document. An empty list cancels all of them. */
  want(document: DocumentId, wanted: readonly WantedPage[]): void;
  /** Returns a function that stops listening. */
  onThumbnail(listener: (document: DocumentId, page: number, image: Blob) => void): () => void;
}

export function connectThumbnails(port: Port): ThumbnailClient {
  const listeners = new Set<(document: DocumentId, page: number, image: Blob) => void>();
  port.addEventListener('message', (event) => {
    const { data } = event as MessageEvent<Partial<ThumbnailMade>>;
    if (data.thumbnail === undefined) return;
    const { document, page, bytes } = data.thumbnail;
    const image = new Blob([bytes], { type: 'image/jpeg' });
    for (const listener of listeners) listener(document, page, image);
  });
  return {
    want(document, wanted) {
      port.postMessage({ thumbnails: { document, wanted } } satisfies ThumbnailWish, []);
    },
    onThumbnail(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
