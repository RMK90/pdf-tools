import { EngineError } from '@pdf-tools/pdf-core';
import {
  cropTarget,
  type OptionValues,
  type PhotoWork,
  type PictureReport,
  type WorkInput,
} from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import type { LocalOperation, NamedBlob } from '../workspace.ts';
import { maxPixels } from './decode.ts';
import { connect, keepEncoder } from './connect.ts';
import type { MadePicture } from './make.ts';
import { outputFormats, qualities, type PictureWork } from './picture-plan.ts';

type Box = NonNullable<WorkInput['crop']>;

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

export const cropImage: LocalOperation = (task, onProgress, signal) => {
  const box = task.input.crop;
  if (box === undefined) throw new Error('Cropping needs a box');
  const { photo } = task.input;
  if (photo !== undefined) return cropForDocument(box, photo, task, onProgress, signal);
  const { isRound, size, dpi } = cropTarget(task.options);
  const format = (['jpg', 'png'] as const).find((known) => known === task.options['format']);
  return each(task, onProgress, signal, {
    work: {
      type: 'crop',
      box,
      isRound,
      ...(size === undefined ? {} : { size }),
      ...(dpi === undefined ? {} : { dpi }),
      ...(format === undefined ? {} : { format }),
    },
    suffix: '-cropped',
    archive: 'cropped-images.zip',
  });
};

/** For an office or a form, which take a JPG in one size, and often within limits. */
function cropForDocument(
  box: Box,
  { size, dpi, kilobytes: { from, to } }: PhotoWork,
  ...[task, onProgress, signal]: Parameters<LocalOperation>
): ReturnType<LocalOperation> {
  const KILO = 1000;
  return each(task, onProgress, signal, {
    work: {
      type: 'crop',
      box,
      isRound: false,
      format: 'jpg',
      ...(size === undefined ? {} : { size }),
      ...(dpi === undefined ? {} : { dpi }),
      ...(from === undefined && to === undefined
        ? {}
        : {
            fits: {
              ...(from === undefined ? {} : { from: from * KILO }),
              ...(to === undefined ? {} : { to: to * KILO }),
            },
          }),
    },
    suffix: '-cropped',
    archive: 'cropped-images.zip',
  });
}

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
  const encoder = how.work.type === 'compress' ? undefined : await keepEncoder();
  const isOne = files.length === 1;
  const parts: (NamedBlob & { readonly before: number })[] = [];
  for (const file of files) {
    const answer = await ask({
      picture: {
        file,
        work: how.work,
        maxPixels: maxPixels(),
        ...(encoder === undefined ? {} : { encoder }),
        ...(isOne ? { preview: PREVIEW_SIZE } : {}),
      },
    });
    if (!('made' in answer)) throw new EngineError('engine-failure');
    const { made } = answer;
    const name = resultName(file.name, `${how.suffix}.${made.format}`);
    if (isOne) return { name, blob: made.blob, report: reportOf(file, made) };
    const note = made.note === undefined ? {} : { note: made.note };
    parts.push({ name, blob: made.blob, before: file.size, ...note });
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

function reportOf(file: File, { before, after, note }: MadePicture): PictureReport {
  return {
    type: 'picture',
    before: { ...before, bytes: file.size },
    after,
    scaled: false,
    ...(note === undefined ? {} : { note }),
  };
}
