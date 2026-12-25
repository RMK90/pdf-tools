import { EngineError } from '@pdf-tools/pdf-core';
import type { OptionValues, PictureReport } from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import type { LocalOperation, NamedBlob } from '../workspace.ts';
import { maxPixels } from './decode.ts';
import type { MadePicture, PictureAnswer, PictureRequest } from './make.ts';
import { outputFormats, qualities, type PictureWork } from './picture-plan.ts';
import workerUrl from './worker.ts?worker&url';

/** Kept once it is loaded, so that the tool goes on without a network. */
let script: Promise<string> | undefined;

/** Loads what the work needs. A picture is ready only after this. */
export async function prepare(): Promise<void> {
  // Also where a worker does the work: it is the second try for pictures that a worker cannot read.
  await Promise.all([import('./on-page.ts'), hasCanvasInWorkers() ? keepScript() : undefined]);
}

const hasCanvasInWorkers = () => typeof OffscreenCanvas !== 'undefined';

function keepScript(): Promise<string> {
  script ??= import.meta.env.DEV
    ? Promise.resolve(workerUrl)
    : fetch(workerUrl)
        .then((response) => response.blob())
        .then(
          (blob) => URL.createObjectURL(blob),
          (error: unknown) => {
            script = undefined;
            throw error;
          },
        );
  return script;
}

/** Longest side of the pictures before and after, in pixels. */
const PREVIEW_SIZE = 240;

export const convertImage: LocalOperation = (task, onProgress, signal) =>
  each(task, onProgress, signal, {
    work: { type: 'convert', format: oneOf(outputFormats, task.options['format']) },
    suffix: '',
    archive: 'converted-images.zip',
  });

export const compressImage: LocalOperation = (task, onProgress, signal) =>
  each(task, onProgress, signal, {
    work: { type: 'compress', quality: oneOf(qualities, task.options['quality'], 'medium') },
    suffix: '-compressed',
    archive: 'compressed-images.zip',
  });

const oneOf = <Value extends string>(
  values: readonly [Value, ...Value[]],
  value: OptionValues[string] | undefined,
  otherwise: Value = values[0],
) => values.find((known) => known === value) ?? otherwise;

/** One picture after another, so that only one at a time is in memory as pixels. */
async function each(
  { files }: Parameters<LocalOperation>[0],
  onProgress: Parameters<LocalOperation>[1],
  signal: AbortSignal,
  how: { readonly work: PictureWork; readonly suffix: string; readonly archive: string },
): ReturnType<LocalOperation> {
  const ask = await connect(signal);
  const isOne = files.length === 1;
  const parts: (NamedBlob & { readonly before: number })[] = [];
  for (const file of files) {
    const answer = await ask({
      picture: {
        file,
        work: how.work,
        maxPixels: maxPixels(),
        ...(isOne ? { preview: PREVIEW_SIZE } : {}),
      },
    });
    if (!('made' in answer)) throw new EngineError('engine-failure');
    const { made } = answer;
    const name = resultName(file.name, `${how.suffix}.${made.format}`);
    if (isOne) return { name, blob: toSave(made), report: reportOf(file, made) };
    const note = made.note === undefined ? {} : { note: made.note };
    parts.push({ name, blob: toSave(made), before: file.size, ...note });
    onProgress((parts.length / files.length) * 0.95);
  }
  const answer = await ask({ zip: parts });
  if (!('zipped' in answer)) throw new EngineError('engine-failure');
  const sum = (sizes: readonly number[]) => sizes.reduce((total, size) => total + size, 0);
  return {
    parts,
    archive: {
      name: how.archive,
      blob: answer.zipped,
      ...(how.work.type === 'compress'
        ? {
            report: {
              type: 'pictures',
              before: sum(parts.map(({ before }) => before)),
              after: sum(parts.map(({ blob }) => blob.size)),
            },
          }
        : {}),
    },
  };
}

/** Firefox opens a WebP in a new tab instead of only saving it, so it is not told what it is. */
const toSave = ({ blob, format }: MadePicture): Blob =>
  format === 'webp' ? new Blob([blob], { type: 'application/octet-stream' }) : blob;

function reportOf(file: File, { before, after, note }: MadePicture): PictureReport {
  return {
    type: 'picture',
    before: { ...before, bytes: file.size },
    after,
    scaled: false,
    ...(note === undefined ? {} : { note }),
  };
}

type Ask = (request: PictureRequest) => Promise<PictureAnswer>;

/** Asks the worker, or the page where a worker cannot do it. The worker ends with the job. */
async function connect(signal: AbortSignal): Promise<Ask> {
  const { answerOnPage } = await import('./on-page.ts');
  const checked = (answer: PictureAnswer) => {
    if ('error' in answer) throw new EngineError(answer.error);
    return answer;
  };
  if (!hasCanvasInWorkers()) return async (request) => checked(await answerOnPage(request));

  const worker = new Worker(await keepScript(), { type: 'module' });
  signal.addEventListener('abort', () => {
    worker.terminate();
  });
  return async (request) => {
    const answer = await new Promise<PictureAnswer>((resolve) => {
      worker.onmessage = ({ data }: MessageEvent<PictureAnswer>) => {
        resolve(data);
      };
      worker.onerror = () => {
        resolve({ error: 'engine-failure' });
      };
      worker.postMessage(request);
    });
    // The page may read more kinds of pictures than a worker, and has shown each of them already.
    const isUnread =
      'error' in answer && (answer.error === 'corrupt' || answer.error === 'unsupported-file');
    return checked(isUnread ? await answerOnPage(request) : answer);
  };
}
