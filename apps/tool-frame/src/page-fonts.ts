import { textFonts } from '@pdf-tools/pdf-core/browser';

const FAMILIES = { arabic: 'Page Arabic', latin: 'Page Latin' } as const;

/**
 * The fonts that the engine writes with, also for the box people type in, so that text looks there
 * as it will in the file. They are taken from the files that are already here: a font named in a
 * style sheet would only be asked for with the first letter, while a document is open.
 */
export async function pageFonts(): ReturnType<typeof textFonts> {
  const files = await textFonts();
  for (const script of ['latin', 'arabic'] as const) {
    if ([...document.fonts].some(({ family }) => family.includes(FAMILIES[script]))) continue;
    const font = new FontFace(FAMILIES[script], await files[script].arrayBuffer());
    document.fonts.add(await font.load());
  }
  return files;
}
