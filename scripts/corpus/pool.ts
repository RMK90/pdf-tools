import { availableParallelism, totalmem } from 'node:os';
import { Worker } from 'node:worker_threads';
import type { Message, Task } from './worker.ts';

export type Ending = 'finished' | 'timeout' | 'crashed';

/** Runs one task in a worker of its own. Always settles, whatever the file does to the engine. */
export function runTask(
  task: Task,
  timeoutMs: number,
  onMessage: (message: Message) => void,
): Promise<Ending> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('worker.ts', import.meta.url), {
      workerData: task,
      stdout: true,
      stderr: true,
    });
    // The engine prints warnings that can quote the document, so its output is thrown away.
    worker.stdout.resume();
    worker.stderr.resume();

    let ending: Ending = 'finished';
    const timer = setTimeout(() => {
      ending = 'timeout';
      void worker.terminate();
    }, timeoutMs);
    worker.on('message', (message: Message) => {
      if (ending === 'finished') onMessage(message);
    });
    worker.on('error', () => {
      if (ending === 'finished') ending = 'crashed';
    });
    worker.on('exit', () => {
      clearTimeout(timer);
      resolve(ending);
    });
  });
}

/** Each worker can need up to 4 GB together with its input and output. */
export const defaultJobs = Math.max(
  1,
  Math.min(4, Math.floor(availableParallelism() / 2), Math.floor(totalmem() / 4e9)),
);

/** Works through the items in order, a few at a time. */
export async function inParallel<Item>(
  items: readonly Item[],
  jobs: number,
  work: (item: Item) => Promise<void>,
): Promise<void> {
  const queue = items.values();
  const lane = async () => {
    for (const item of queue) await work(item);
  };
  await Promise.all(Array.from({ length: jobs }, lane));
}
