import { maxPixels } from '../pictures/decode.ts';
import { pictureKind } from '../pictures/kind.ts';
import { qualities } from '../pictures/picture-plan.ts';
import { checked } from '../checked.ts';
import type { Without } from './clean.ts';
import { codeOf, isPdf, type Engines } from './engines.ts';
import { moves } from './picture-notes.ts';

/** Makes one file smaller, always from the file as it was. The smallest it gets, if that is not enough. */
export type Smaller = (target: number) => Promise<Blob>;

/** Under this, there is nothing to gain. */
const LEAST = 20_000;

/** How a file can be made smaller. Undefined for those that stay as they are. */
export async function smallerOf(
  file: Blob,
  /** What was taken out before and may not come back. */
  without: Without | undefined,
  engines: Engines,
): Promise<Smaller | undefined> {
  if (file.size < LEAST) return undefined;
  if (await isPdf(file)) return smallerPdf(file, without, engines);
  const head = new Uint8Array(await file.slice(0, 65_536).arrayBuffer());
  const kind = pictureKind(head);
  const isKnown =
    kind === 'jpeg' || kind === 'png' || kind === 'webp-photo' || kind === 'webp-exact';
  return isKnown && !moves(head) ? smallerPicture(file, engines) : undefined;
}

/** The three levels of "compress-image", from the best on. Its pixels stay as many as they are. */
function smallerPicture(file: Blob, engines: Engines): Smaller {
  const made = new Map<string, Blob>();
  return async (target) => {
    let least = file;
    for (const quality of qualities) {
      const known = made.get(quality) ?? (await compressed(file, quality, engines));
      made.set(quality, known);
      if (known.size < least.size) least = known;
      if (least.size <= target) break;
    }
    return least;
  };
}

async function compressed(
  file: Blob,
  quality: (typeof qualities)[number],
  engines: Engines,
): Promise<Blob> {
  try {
    const ask = await engines.pictures();
    const answer = await ask({
      picture: { file, work: { type: 'compress', quality }, maxPixels: maxPixels() },
    });
    // With fewer pixels it would not be the same picture.
    if ('made' in answer && answer.made.note !== 'fewer-pixels') return answer.made.blob;
  } catch (error) {
    if (codeOf(error) === 'not-loaded') throw error;
  }
  return file;
}

/** Signed files and those with a password stay as they are. */
async function smallerPdf(
  file: Blob,
  without: Without | undefined,
  engines: Engines,
): Promise<Smaller | undefined> {
  try {
    const id = await engines.pdf.open(file);
    if ((await engines.pdf.inspectFile(id)).isSigned) return undefined;
  } catch (error) {
    if (codeOf(error) === 'not-loaded') throw error;
    return undefined;
  } finally {
    engines.endPdf();
  }
  let least: Blob | undefined;
  return async (target) => {
    // It would not get any smaller than that.
    if (least !== undefined && least.size > target) return least;
    try {
      const engine = engines.pdf;
      const id = await engine.open(file);
      const settings = { grayscale: false, stripMetadata: without !== undefined };
      const result = await engine.compressToSize(id, { target: Math.max(1, target), ...settings });
      if (without !== undefined) await checked(engine, result.file, { without }, id);
      if (result.file.size > target) least = result.file;
      return result.file.size < file.size ? result.file : file;
    } catch (error) {
      if (codeOf(error) === 'not-loaded') throw error;
      return file;
    } finally {
      engines.endPdf();
    }
  };
}
