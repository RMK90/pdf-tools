import { formatOf, photoText } from '../measured/index.ts';
import type { PageContent } from '../types.ts';

/** The pages for a pair of formats, by the id of the variant. */
type Pair = 'png-to-jpg' | 'jpg-to-png' | 'webp-to-jpg' | 'webp-to-png' | 'jfif-to-jpg';

const [jpg, png, webp] = (['jpg', 'png', 'webp'] as const).map(
  (format) => formatOf('en', format).file,
) as [string, string, string];

const note =
  `Measured on one test photo of ${photoText('en').megapixels} megapixels, saved in each format.` as const;

const uploaded = {
  question: 'Are my images uploaded?',
  answer: "No. They're converted on your device.",
} as const;

interface Own {
  readonly description: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly items: readonly (readonly [name: string, text: string])[];
  readonly next: { readonly text: string; readonly variant?: Pair };
  readonly faq: readonly (readonly [question: string, answer: string])[];
  readonly goodToKnow: readonly string[];
}

function pageOf(from: string, to: string, own: Own): PageContent {
  const { description, intro, howTo, items, next, faq, goodToKnow } = own;
  return {
    title: `${from} to ${to} converter free online - no sign-up`,
    description,
    h1: `Convert ${from} to ${to}`,
    intro,
    howTo,
    details: {
      heading: `${from} and ${to} compared`,
      note: note,
      items: items.map(([name, text]) => ({ name, text })),
      next,
    },
    faq: [...faq.map(([question, answer]) => ({ question, answer })), uploaded],
    goodToKnow,
  };
}

export const convertImagePages: Readonly<Record<Pair, PageContent>> = {
  'png-to-jpg': pageOf('PNG', 'JPG', {
    description:
      'Turn PNG images into JPG files that are far smaller for photos and open everywhere. Several at once, free, and nothing is ever uploaded.',
    intro:
      'A photo saved as PNG is many times larger than it needs to be. Save it as JPG, one image or a whole folder at once.',
    howTo: ['Add your PNG images.', 'Click Convert images, then download each one or a ZIP.'],
    items: [
      ['File size', `Our photo was ${png} as PNG and ${jpg} as JPG.`],
      [
        'Transparent areas',
        'They turn white, so a logo without a background gets a white box around it.',
      ],
      ['Sharp edges', 'Letters and thin lines can get faint smudges. Keep screenshots as PNG.'],
    ],
    next: { text: 'Need to go the other way? {page}', variant: 'jpg-to-png' },
    faq: [
      [
        'Why did my screenshot hardly get smaller?',
        'PNG is already small for large areas of one colour. JPG saves space on photos, where every pixel is a little different.',
      ],
      [
        'Can I put another colour than white behind my logo?',
        'Not here. Place the logo on the background you want in a drawing program first, then convert it.',
      ],
    ],
    goodToKnow: [
      'JPG is saved at high quality, and on a photo you see no difference at normal size.',
      'Nearly every upload form and print shop accepts JPG. Fewer accept PNG.',
      'Keep the PNG if you plan to edit the image again.',
    ],
  }),
  'jpg-to-png': pageOf('JPG', 'PNG', {
    description:
      'Save JPG photos as PNG for programs and forms that accept nothing else. Works on many files at once, free, and nothing is uploaded.',
    intro:
      "Some programs, printers and games ask for PNG. Convert your JPG without losing anything more. The background isn't removed.",
    howTo: ['Add your JPG photos.', 'Click Convert images, then download each one or a ZIP.'],
    items: [
      ['File size', `It grows: ${jpg} as JPG became ${png} as PNG.`],
      ['Quality', 'Unchanged. PNG keeps every pixel of the JPG, including any smudges it had.'],
      ['Background', "Unchanged. PNG can hold transparent areas, but converting doesn't make any."],
    ],
    next: {
      text: 'Is the file now too large? Go back with this page: {page}',
      variant: 'png-to-jpg',
    },
    faq: [
      [
        'Does a JPG look better as a PNG?',
        "No. What the JPG lost doesn't come back. But nothing more is lost when you edit the PNG and save it again.",
      ],
      [
        'Will I get a transparent background?',
        'No, white stays white. For that you need a program that cuts out the subject.',
      ],
    ],
    goodToKnow: [
      'Location and camera details in the photo are removed.',
      'Photos taken sideways come out the right way up.',
      "If a form only complains about the file size, compress the JPG instead. PNG won't help.",
    ],
  }),
  'webp-to-jpg': pageOf('WebP', 'JPG', {
    description:
      "Got a WebP from a website that your program won't open? Change it to JPG here, one or many. Free, no sign-up, and the files stay with you.",
    intro:
      'Websites like WebP because it is small, but older programs, printers and upload forms often refuse it. As a JPG, the same image opens practically anywhere.',
    howTo: ['Add your WebP files.', 'Click Convert images, then download each one or a ZIP.'],
    items: [
      ['File size', `Our test photo grew from ${webp} as WebP to ${jpg} as JPG.`],
      ['Quality', "It's saved again at high quality. You shouldn't see a difference on a photo."],
      ['Animation', "A JPG can't move. You get the first frame of an animated WebP."],
    ],
    next: {
      text: 'For a logo or a drawing with transparent areas: {page}',
      variant: 'webp-to-png',
    },
    faq: [
      [
        'Why do images I save from websites end in .webp?',
        'The site sends that format so its pages load faster, and your browser saves what it was sent. Nothing is wrong with the image.',
      ],
      [
        'Can I just rename the file to .jpg?',
        "No. The name changes, but the content doesn't, and some programs still refuse it.",
      ],
    ],
    goodToKnow: [
      'Transparent areas turn white.',
      'Location and camera details, if there are any, are removed.',
      "Need it in a document? You don't have to convert first: WebP can go straight into a PDF.",
    ],
  }),
  'webp-to-png': pageOf('WebP', 'PNG', {
    description:
      'Make a PNG from a WebP and keep its transparent areas, for logos, stickers and drawings. Free for any number of files, and nothing is uploaded.',
    intro:
      "PNG is the safe choice for a logo, a sticker or a drawing: transparent areas stay transparent and edges stay clean. A photo's background isn't removed.",
    howTo: ['Add your WebP images.', 'Click Convert images, then download each one or a ZIP.'],
    items: [
      ['Transparent areas', 'They stay transparent. A solid background stays too.'],
      ['Quality', 'Every pixel you see in the WebP is in the PNG.'],
      [
        'File size',
        `Small for flat colours, large for photos: our test photo went from ${webp} to ${png}.`,
      ],
    ],
    next: {
      text: 'For photos, this pair gives much smaller files: {page}',
      variant: 'webp-to-jpg',
    },
    faq: [
      [
        'My sticker is animated. What happens to it?',
        "The PNG shows its first frame and doesn't move.",
      ],
      [
        'Can I edit the PNG afterwards?',
        'Yes, in nearly every drawing program, and saving it again costs no quality.',
      ],
    ],
    goodToKnow: [
      "If the WebP already had smudges from being compressed, they're in the PNG too.",
      'Older office programs open PNG but not WebP.',
      'For a website, keep the WebP. It loads faster.',
      'Location and camera details, if there are any, are removed.',
    ],
  }),
  'jfif-to-jpg': pageOf('JFIF', 'JPG', {
    description:
      "Change JFIF to JPG with no loss at all: it's the same kind of image with another ending. Convert a whole batch for free, with nothing uploaded.",
    intro:
      'Windows sometimes saves images from the web with the ending .jfif, and forms refuse them. Inside, they are ordinary JPG files. Give them the ending that everything knows.',
    howTo: ['Add the .jfif files.', "Click Convert images. There's nothing to set."],
    items: [
      ['What changes', 'Only the ending of the name.'],
      ['What it costs', 'Nothing. No pixel changes, and the file size stays exactly the same.'],
      [
        'What stays inside',
        'Everything, including a location or a date if the file has one. Resize the image to remove those.',
      ],
    ],
    next: { text: 'For other formats, use the main page: {page}' },
    faq: [
      [
        'What is a JFIF file?',
        'JFIF is the standard way to store a JPG, and practically every JPG follows it. The ending only shows up because of a Windows setting.',
      ],
      [
        'Could I just rename it myself?',
        "Yes, the result is the same. This saves time with many files, or on a phone or work computer that won't let you change the ending.",
      ],
    ],
    goodToKnow: [
      'JPG, JPEG, JFIF and JPE are four endings for the same format.',
      "Because the image isn't saved again, you can do this as often as you like.",
      'To avoid .jfif when you save an image, type .jpg at the end of the name yourself.',
    ],
  }),
};
