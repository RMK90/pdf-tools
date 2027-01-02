// Declarations of the files the build resolves, for every program that reads this file.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- they declare modules, so there is nothing to import
/// <reference path="./assets.d.ts" />
import workerUrl from './worker-lines.ts?worker&url';
import sansRegular from './lines/fonts/sans-regular.ttf?url';
import sansBold from './lines/fonts/sans-bold.ttf?url';
import sansItalic from './lines/fonts/sans-italic.ttf?url';
import sansBoldItalic from './lines/fonts/sans-bold-italic.ttf?url';
import serifRegular from './lines/fonts/serif-regular.ttf?url';
import serifBold from './lines/fonts/serif-bold.ttf?url';
import serifItalic from './lines/fonts/serif-italic.ttf?url';
import serifBoldItalic from './lines/fonts/serif-bold-italic.ttf?url';
import { startEngine } from './browser.ts';
import { fetchWhole, isWholeFont } from './load-file.ts';
import type { LineFontSet } from './text/line-font-set.ts';

/**
 * The engine for the tool "Edit PDF". Its address stands apart from the others, so that a build without the tool
 * does not hold the file.
 */
export const startLinesEngine = () => startEngine({ worker: workerUrl });

const files: LineFontSet<string> = {
  sansRegular,
  sansBold,
  sansItalic,
  sansBoldItalic,
  serifRegular,
  serifBold,
  serifItalic,
  serifBoldItalic,
};

/**
 * The fonts for "useLineFonts", 206 KB in all. Nothing waits for them, and nothing of them is asked for again once
 * a file is there.
 */
export function lineFonts(mayAskAgain: () => boolean): Promise<LineFontSet<Blob>> {
  if (kept !== undefined) return kept;
  const loading = loadLineFonts(mayAskAgain);
  kept = loading;
  loading.catch(() => (kept = undefined));
  return loading;
}

/** The card "Open a file" loads them before the editor starts, which then finds them here. */
let kept: Promise<LineFontSet<Blob>> | undefined;

async function loadLineFonts(mayAskAgain: () => boolean): Promise<LineFontSet<Blob>> {
  const loaded = await Promise.all(
    Object.entries(files).map(
      async ([name, url]: [string, string]) =>
        [name, await fetchWhole(url, isWholeFont, mayAskAgain)] as const,
    ),
  );
  return Object.fromEntries(loaded) as unknown as LineFontSet<Blob>;
}
