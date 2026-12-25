import { connect, hasCanvasInWorkers, keepScript } from './connect.ts';
import { readPicture, THUMBNAIL_SIZE } from './decode.ts';

type Seen = Awaited<ReturnType<typeof readPicture>>;

/** Loads the worker, so that looking at a picture needs no network. Without it the page looks. */
export async function prepareLook(): Promise<void> {
  if (hasCanvasInWorkers()) await keepScript().catch(() => undefined);
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * What the list of files shows about a picture. A photograph is large as pixels, so a worker makes
 * the small version, one at a time, and the page does not stand still.
 */
export function look(file: File): Promise<Seen> {
  const seen = queue.then(async () => (await inWorker(file)) ?? (await readPicture(file)));
  queue = seen.catch(() => undefined);
  return seen;
}

/** Nothing when a worker cannot do it. The page then tries, and knows the reason if it cannot. */
async function inWorker(file: File): Promise<Seen | undefined> {
  if (!hasCanvasInWorkers()) return undefined;
  const end = new AbortController();
  try {
    const ask = await connect(end.signal, { onlyWorker: true });
    const answer = await ask({ look: file, preview: THUMBNAIL_SIZE });
    if (!('seen' in answer) || answer.seen.picture === undefined) return undefined;
    const { width, height, picture } = answer.seen;
    return { width, height, thumbnail: picture };
  } catch {
    return undefined;
  } finally {
    end.abort();
  }
}
