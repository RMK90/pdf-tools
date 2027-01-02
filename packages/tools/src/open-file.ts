/**
 * What the card "Open a file" of the home page offers for each kind of file, the best first. A PDF with text has no
 * line here: it opens in the editor at once (docs/tools/open-file.md). The frame takes what its build and its language
 * have. Plain data, with no tool behind it, since the frame reads it as well.
 */
export const openChoices = {
  scan: ['ocr', 'scan-to-word', 'compress', 'edit-pdf', 'crop', 'pdf-to-images', 'rotate'],
  image: [
    'compress-image',
    'convert-image',
    'resize-image',
    'crop-image',
    'id-photo',
    'images-to-pdf',
  ],
  images: ['images-to-pdf', 'compress-image', 'convert-image'],
  // "Compress PDF" takes one file.
  pdfs: ['merge', 'zip'],
  archive: ['unzip'],
  damaged: ['repair'],
  /** One that no other tool opens, or several of different kinds. */
  other: ['zip'],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type OpenKind = keyof typeof openChoices;

/** The tool that shows every PDF with text. */
export const OPENS_PDF = 'edit-pdf';

interface OpenVariant {
  readonly tool: string;
  readonly variant: string;
  /** Under the name of the page, and not of its tool. */
  readonly isNamed?: true;
}
/** What stands for a page of a tool: a message to the page around the frame can name no address. */
export const openVariants: Readonly<Record<string, OpenVariant>> = {
  'id-photo': { tool: 'crop-image', variant: 'id-photo', isNamed: true },
  // It loads the language of the page first, and reads the file then.
  'scan-to-word': { tool: 'pdf-to-word', variant: 'scan' },
};

/** Everything that can follow the card, by the id that the frame says. */
export const openIds: readonly string[] = [
  ...new Set([OPENS_PDF, ...Object.values(openChoices).flat()]),
];
