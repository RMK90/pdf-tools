import { availableParallelism, totalmem } from 'node:os';
import { Worker } from 'node:worker_threads';
import { inParallel } from '../corpus/pool.ts';
import {
  bytesOf,
  documentTasks,
  type DocumentResult,
  type DocumentTask,
  type PagePicture,
} from './plan.ts';

export interface MeasuredDocuments {
  readonly documents: readonly DocumentResult[];
  readonly pagePictures: readonly PagePicture[];
}

/** Several workers at once: the engine works on one thing at a time. */
export async function measureDocuments(): Promise<MeasuredDocuments> {
  const documents: DocumentResult[] = [];
  let pagePictures: PagePicture[] = [];
  // Each worker needs up to 1.2 GB, and half of the memory is left to the rest of the computer.
  const jobs = Math.max(1, Math.min(12, availableParallelism(), Math.floor(totalmem() / 2.4e9)));
  await inParallel<DocumentTask | 'page-pictures'>(
    [...documentTasks, 'page-pictures'],
    jobs,
    async (task) => {
      const found = await inWorker(task);
      if (task === 'page-pictures') pagePictures = found as PagePicture[];
      else documents.push(...(found as DocumentResult[]));
    },
  );
  const kinds = ['typed', 'scan', 'photos'];
  documents.sort(
    (a, b) =>
      kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
      bytesOf(a.target) - bytesOf(b.target) ||
      a.pages - b.pages,
  );
  return { documents, pagePictures };
}

function inWorker(task: DocumentTask | 'page-pictures'): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('documents-worker.ts', import.meta.url), {
      workerData: task,
    });
    worker.once('message', resolve);
    worker.once('error', reject);
  });
}
