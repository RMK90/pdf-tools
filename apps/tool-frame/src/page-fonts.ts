import { boldTextFonts } from '@pdf-tools/pdf-core/browser';

const FACES = [
  ['latin', 'Page Latin', '400'],
  ['arabic', 'Page Arabic', '400'],
  ['latinBold', 'Page Latin', '700'],
  ['arabicBold', 'Page Arabic', '700'],
] as const;
let shown: Promise<unknown> | undefined;

/**
 * The fonts that the engine writes with, also for the box people type in, so that text looks there
 * as it will in the file. They are taken from the files that are already here: a font named in a
 * style sheet would only be asked for with the first letter, while a document is open.
 */
export async function pageFonts(): ReturnType<typeof boldTextFonts> {
  const files = await boldTextFonts();
  shown ??= Promise.all(
    FACES.map(async ([name, family, weight]) => {
      const font = new FontFace(family, await files[name].arrayBuffer(), { weight });
      document.fonts.add(await font.load());
    }),
  );
  // Tried again with the next start of the engine.
  shown.catch(() => (shown = undefined));
  await shown;
  return files;
}
