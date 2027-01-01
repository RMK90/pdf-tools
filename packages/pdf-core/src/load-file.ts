import { EngineError } from './engine.ts';

/**
 * How long no byte of any file may arrive before a file counts as lost, in ms. It counts from the last
 * byte and not from the start: a slow line that still brings something is not a failed one.
 */
export const QUIET_LIMIT = 15_000;
/** A line that broke off is often back after a moment. */
export const SECOND_TRY_AFTER = 1000;

/** When something arrived last, whichever file it belongs to. A server may send one after another. */
let last = 0;
export function signOfLife(): void {
  last = performance.now();
}

/** Calls back once nothing at all has arrived for too long. Returns how to end that. */
export function watchQuiet(tooQuiet: () => void): () => void {
  const start = performance.now();
  const wait = () => QUIET_LIMIT - (performance.now() - Math.max(start, last));
  const look = () => {
    const left = wait();
    if (left > 0) timer = setTimeout(look, left);
    else tooQuiet();
  };
  let timer = setTimeout(look, wait());
  return () => {
    clearTimeout(timer);
  };
}

/** Reads a body to its end, and says each time that something of it arrived. */
export async function readAll(
  body: ReadableStream<Uint8Array<ArrayBuffer>> | null,
  onBytes: (bytes: Uint8Array<ArrayBuffer>) => void,
): Promise<void> {
  const reader = body?.getReader();
  if (reader === undefined) return;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    onBytes(value);
  }
}

async function fetchOnce(
  url: string,
  cache: RequestCache,
  isWhole: ((bytes: Uint8Array<ArrayBuffer>) => boolean) | undefined,
): Promise<Blob> {
  const control = new AbortController();
  const stop = watchQuiet(() => {
    control.abort();
  });
  try {
    const response = await fetch(url, { signal: control.signal, cache });
    if (!response.ok) throw new Error('The server has no such file');
    signOfLife();
    const parts: Uint8Array<ArrayBuffer>[] = [];
    await readAll(response.body, (bytes) => {
      signOfLife();
      parts.push(bytes);
    });
    const blob = new Blob(parts, { type: response.headers.get('content-type') ?? '' });
    if (isWhole !== undefined && !isWhole(new Uint8Array(await blob.arrayBuffer())))
      throw new Error('The file is cut off');
    return blob;
  } finally {
    stop();
  }
}

/**
 * Loads a file of the tool. One that does not arrive, breaks off or is not whole is asked for once more, unless
 * nothing may be asked for any more by then. Fails as "not-loaded", which the tool says with a button to try again.
 */
export async function fetchWhole(
  url: string,
  isWhole?: (bytes: Uint8Array<ArrayBuffer>) => boolean,
  mayAskAgain: () => boolean = () => true,
): Promise<Blob> {
  try {
    return await fetchOnce(url, 'default', isWhole);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, SECOND_TRY_AFTER));
  }
  if (!mayAskAgain()) throw new EngineError('not-loaded');
  try {
    return await fetchOnce(url, 'reload', isWhole);
  } catch {
    throw new EngineError('not-loaded');
  }
}

/** Whether all the tables that a font names are in the file. One that was cut off would lack letters. */
export function isWholeFont(bytes: Uint8Array<ArrayBuffer>): boolean {
  if (bytes.length < 12) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const tables = view.getUint16(4);
  if (tables === 0 || bytes.length < 12 + tables * 16) return false;
  return Array.from({ length: tables }, (_, at) => 12 + at * 16).every(
    (entry) => view.getUint32(entry + 8) + view.getUint32(entry + 12) <= bytes.length,
  );
}
