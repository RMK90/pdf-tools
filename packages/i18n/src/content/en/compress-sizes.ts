import { documentsAt, photoText } from '../measured/index.ts';
import type { Details, Question } from '../types.ts';

/** What a page for one size says besides its steps. */
export interface OwnText {
  /** For search engines. No two start alike: see page-heads.test.ts. */
  readonly description: string;
  readonly details: Details;
  readonly faq: readonly Question[];
  readonly goodToKnow: readonly string[];
}
type Items = readonly [typed: string, scans: string, photos: string];
type Asked = readonly [question: string, answer: string];

const scanDpi = documentsAt('en', '2mb').dpi('scan', 1);

const textOf = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `What fits in ${size}`,
    note: `Measured on our own test files, with scans at ${scanDpi} dpi and photos of ${photoText('en').megapixels} megapixels. Yours may differ.`,
    items: [
      { name: 'Typed documents', text: typed },
      { name: 'Colour scans', text: scans },
      { name: 'Phone photos, one per page', text: photos },
    ],
    next,
  },
  faq: [
    ...questions.map(([question, answer]) => ({ question, answer })),
    { question: 'Is my file uploaded?', answer: "No. It's compressed on your device." },
  ],
  goodToKnow,
});

function at100kb(): OwnText {
  const at = documentsAt('en', '100kb');
  return textOf(
    '100 KB',
    'Compress PDF to 100 KB or less for a form with a strict limit. There is usually room for one scanned page or a typed letter. Free, nothing uploaded.',
    [
      `10 typed pages were ${at.fits('typed', 10)} and needed no change. 50 pages came to ${at.misses('typed', 50)} in letters and fonts alone, and those can't shrink.`,
      `One page just fits: ${at.fits('scan', 1)} at ${at.dpi('scan', 1)} dpi, soft but readable. Two pages stopped at ${at.misses('scan', 2)}.`,
      `One photo fits at ${at.dpi('photos', 1)} dpi, two at ${at.dpi('photos', 2)}. Five didn't: they ended at ${at.misses('photos', 5)}.`,
    ],
    { text: 'Got two scanned pages? Both fit in the next size up: {page}', variant: '200kb' },
    [
      [
        'Why does my two-page scan stay above 100 KB?',
        `A scanned page is one large image, and ours needed about ${at.leastPage('scan')} even at the lowest resolution. Remove a page, or scan again in black and white.`,
      ],
      [
        'Can people still read a scan this small?',
        'Headings and normal text, yes. Footnotes and stamps may be lost, so check the first page before you send it.',
      ],
    ],
    "Typed text stays perfectly sharp at any size, because it isn't an image.",
    'Black and white scans are much smaller than colour ones from the start.',
  );
}

function at200kb(): OwnText {
  const at = documentsAt('en', '200kb');
  return textOf(
    '200 KB',
    'Shrink a PDF to 200 KB or less, for a certificate or an ID card in an online form. One scanned page usually stays clear. Free, and nothing is uploaded.',
    [
      `A 50-page report is ${at.fits('typed', 50)} with its fonts, so it needs no change. 200 pages are too many, at ${at.misses('typed', 200)}.`,
      `One page keeps ${at.dpi('scan', 1)} dpi, which is clear on screen. Two pages drop to ${at.dpi('scan', 2)}. Five stopped at ${at.misses('scan', 5)}.`,
      `One photo keeps ${at.dpi('photos', 1)} dpi, two keep ${at.dpi('photos', 2)}, and five just fit at ${at.dpi('photos', 5)}. Ten ended at ${at.misses('photos', 10)}.`,
    ],
    {
      text: 'Two scanned pages with small print read better with more room: {page}',
      variant: '300kb',
    },
    [
      [
        'Is 200 KB enough for a certificate or an ID card?',
        `Yes, for one page in colour: ours came to ${at.fits('scan', 1)}. Put both sides of a card on the same page before you scan.`,
      ],
      [
        'I have five scanned pages. What can I do?',
        "Send only the pages you're asked for, split them over two files, or scan them again in black and white.",
      ],
    ],
    'Every extra page adds its paper to the file, and the paper takes up more than the words.',
    `Images never go below ${at.dpi('scan', 2)} dpi, so a long scan can stay above the limit.`,
  );
}

function at300kb(): OwnText {
  const at = documentsAt('en', '300kb');
  return textOf(
    '300 KB',
    'Reduce a PDF to 300 KB or less for a form that limits uploads. One or two scanned pages usually stay easy to read. Free, and nothing is uploaded.',
    [
      `Letters, contracts and reports pass unchanged: 50 pages took ${at.fits('typed', 50)}. 200 pages stayed at ${at.misses('typed', 200)}.`,
      `One page at ${at.dpi('scan', 1)} dpi looks close to the paper, and two share the room at ${at.dpi('scan', 2)}. About ${at.most('scan')} pages is the limit.`,
      `Two photos keep ${at.dpi('photos', 2)} dpi and five keep ${at.dpi('photos', 5)}. Ten are too many, at ${at.misses('photos', 10)}.`,
    ],
    { text: 'Five scanned pages fit in the next size: {page}', variant: '500kb' },
    [
      [
        'Why is my result well below 300 KB?',
        `Image quality goes down in fixed steps, and you get the best one that fits. Our five photos ended at ${at.fits('photos', 5)}, because one step better was too large.`,
      ],
      [
        'Should I send two scanned pages as one file?',
        `Two files are sharper. Alone, our page kept ${at.dpi('scan', 1)} dpi. Together with a second one, each kept ${at.dpi('scan', 2)}.`,
      ],
    ],
    '300 KB is a maximum, not a size to fill.',
    `Five scanned pages missed it at ${at.misses('scan', 5)}, so leave out any you don't need.`,
  );
}

function at500kb(): OwnText {
  const at = documentsAt('en', '500kb');
  return textOf(
    '500 KB',
    'Compress your PDF to 500 KB or less, for an application with a few scanned pages. Get the best quality that fits. Free, and nothing is uploaded.',
    [
      `A whole book fits. Our 200 pages were ${at.fits('typed', 200)} with fonts, and needed no change.`,
      `One page keeps ${at.dpi('scan', 1)} dpi, two keep ${at.dpi('scan', 2)}, and five just fit at ${at.dpi('scan', 5)}. Ten were still ${at.misses('scan', 10)}.`,
      `Five photos fill it at ${at.dpi('photos', 5)} dpi. Ten fit at ${at.dpi('photos', 10)}, fine to look at but not to print.`,
    ],
    { text: 'For ten scanned pages, take this one: {page}', variant: '1mb' },
    [
      [
        'Can I print a scan after this?',
        `A single page, yes: at ${at.dpi('scan', 1)} dpi, letters have clean edges on paper. Five pages look blurred in print, so keep the original.`,
      ],
      [
        'How many pages of a contract fit in 500 KB?',
        `200 pages if it was saved from a word processor, but only about ${at.most('scan')} if it was scanned in colour.`,
      ],
    ],
    'For a signed contract, keep the typed file and add only the signature page as a scan. That saves most of the space.',
    `Two scanned pages at ${at.dpi('scan', 2)} dpi are fine to read on screen.`,
  );
}

function at1mb(): OwnText {
  const at = documentsAt('en', '1mb');
  return textOf(
    '1 MB',
    'Reduce PDF size to 1 MB or less, for several documents in one upload. About five scanned pages usually stay clear on screen. Free, nothing uploaded.',
    [
      `Rarely a problem: 200 pages used less than half of it. Only 1,000 pages of pure text went over, at ${at.misses('typed', 1000)}.`,
      `One page keeps ${at.dpi('scan', 1)} dpi, five keep ${at.dpi('scan', 5)} and are clear on screen, and ten turn soft at ${at.dpi('scan', 10)}. Twenty stopped at ${at.misses('scan', 20)}.`,
      `Five photos at ${at.dpi('photos', 5)} dpi, ten at ${at.dpi('photos', 10)}, or twenty at ${at.dpi('photos', 20)}.`,
    ],
    { text: 'More than ten scanned pages? The next size holds twenty: {page}', variant: '2mb' },
    [
      [
        'How can a file lose most of its size?',
        `Scanners store more detail than you can see. Our ten scanned pages went from ${at.before('scan', 10)} to ${at.fits('scan', 10)} when their images dropped from ${scanDpi} to ${at.dpi('scan', 10)} dpi.`,
      ],
      [
        'Can I put several documents in one 1 MB file?',
        'Yes. About five scanned pages fit well. Closer to ten, small print suffers.',
      ],
    ],
    'Add typed documents from their original files, not as scanned printouts. They take almost no space and leave more for the scans.',
  );
}

function at2mb(): OwnText {
  const at = documentsAt('en', '2mb');
  return textOf(
    '2 MB',
    'Compress any PDF to 2 MB or less for a portal that limits uploads. Short scans are usually still good enough to print. Free, and nothing is uploaded.',
    [
      `Nearly all pass unchanged. 200 pages took ${at.fits('typed', 200)}, and only 1,000 pages went slightly over, at ${at.misses('typed', 1000)}.`,
      `One page passes exactly as scanned. Five keep ${at.dpi('scan', 5)} dpi, ten keep ${at.dpi('scan', 10)} and twenty keep ${at.dpi('scan', 20)}.`,
      `One photo keeps ${at.dpi('photos', 1)} dpi, enough for a good print. Five keep ${at.dpi('photos', 5)}, ten ${at.dpi('photos', 10)} and twenty ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'If ten scanned pages have to stay crisp, allow a little more: {page}',
      variant: '3mb',
    },
    [
      [
        'Will my scan lose quality at 2 MB?',
        `Not if it's below the limit already: our single page was ${at.before('scan', 1)} and came back unchanged. Five pages are reduced to ${at.dpi('scan', 5)} dpi, which still prints well.`,
      ],
      [
        'How many scanned pages fit in 2 MB?',
        `About ${at.most('scan')} in colour, at the lowest resolution. With fewer pages, each one keeps more detail.`,
      ],
    ],
    'For a long scan, split the PDF in two and send both parts. Each page keeps more detail that way.',
  );
}

function at3mb(): OwnText {
  const at = documentsAt('en', '3mb');
  const less = documentsAt('en', '2mb');
  return textOf(
    '3 MB',
    'Shrink your PDF to 3 MB or less, a size that suits scans of about ten pages. Small print usually stays readable. Free, and nothing is uploaded.',
    [
      `No practical limit: even 1,000 pages of text, at ${at.fits('typed', 1000)}, needed no compression.`,
      `Ten pages keep ${at.dpi('scan', 10)} dpi, enough for small print. Twenty keep ${at.dpi('scan', 20)}, and five keep ${at.dpi('scan', 5)}.`,
      `Five photos keep ${at.dpi('photos', 5)} dpi and ten keep ${at.dpi('photos', 10)}, good on screen and on paper. Twenty keep ${at.dpi('photos', 20)}.`,
    ],
    { text: 'Twenty scanned pages keep much more detail here: {page}', variant: '5mb' },
    [
      [
        'Is 3 MB worth it over 2 MB?',
        `For ten pages, yes: scans went from ${less.dpi('scan', 10)} to ${at.dpi('scan', 10)} dpi, and photos from ${less.dpi('photos', 10)} to ${at.dpi('photos', 10)}. Five scanned pages looked the same in both.`,
      ],
      [
        'How many scanned sheets fit in 3 MB?',
        `Twenty in colour came to ${at.fits('scan', 20)}. The limit is about ${at.most('scan')}, where text loses its edges.`,
      ],
    ],
    'Scanning both sides? Leave out empty backs, since each one counts as a full page.',
  );
}

function at5mb(): OwnText {
  const at = documentsAt('en', '5mb');
  return textOf(
    '5 MB',
    'Get a PDF down to 5 MB or less, to send by email or upload to a portal. Ten scanned pages usually look almost the same. Free, and nothing is uploaded.',
    [
      'Nothing to do: 1,000 pages of text filled less than half of it. If a typed file is larger, it contains images.',
      `Five pages keep ${at.dpi('scan', 5)} dpi, ten keep ${at.dpi('scan', 10)} and twenty keep ${at.dpi('scan', 20)}. All read well, and up to ten print well.`,
      `Ten photos keep ${at.dpi('photos', 10)} dpi, enough for a printed album. Twenty keep ${at.dpi('photos', 20)}.`,
    ],
    { text: 'For a thick stack of scans or a large album, use more room: {page}', variant: '10mb' },
    [
      [
        'Will anyone notice that the file was compressed?',
        `Hardly, up to ten scanned pages: ${at.dpi('scan', 10)} dpi is as much as most screens show. For longer files, zoom in on the smallest print to check.`,
      ],
      [
        'My file is still above 5 MB. What now?',
        `It probably has more than ${at.most('scan')} scanned pages, or many drawings and fonts, which aren't reduced. Split the PDF by file size instead.`,
      ],
    ],
    'You can compare the first page before and after, side by side, before you download.',
  );
}

function at10mb(): OwnText {
  const at = documentsAt('en', '10mb');
  const less = documentsAt('en', '5mb');
  return textOf(
    '10 MB',
    'Bring a PDF to 10 MB or less, for long scans and photo albums that are too large to send. Get the best quality that fits. Free, nothing uploaded.',
    [
      'Text alone never gets this large. A typed file above 10 MB is full of images, and those can be reduced.',
      `Ten pages at ${at.dpi('scan', 10)} dpi can hardly be told from the original, and thirty keep a readable ${at.dpi('scan', 30)}. The limit is about ${at.most('scan')} pages.`,
      `Ten photos keep ${at.dpi('photos', 10)} dpi. Thirty went from ${at.before('photos', 30)} to under 10 MB at ${at.dpi('photos', 30)} dpi.`,
    ],
    { text: 'Is your limit higher? Enter any size on the main page: {page}' },
    [
      [
        "Why is my attachment refused although it's below 10 MB?",
        'Email makes attachments larger on the way, so a file close to the limit can go over it. Aim for 5 MB to be safe.',
      ],
      [
        'Should I use all 10 MB if I can?',
        `Yes, if quality matters: ten scanned pages kept ${at.dpi('scan', 10)} dpi here and ${less.dpi('scan', 10)} at 5 MB. On a phone they look the same, and the smaller file arrives faster.`,
      ],
    ],
    'For a very long document, splitting it by file size keeps more detail than squeezing it into one file.',
  );
}

/** By the id of the variant. */
export const compressSizes: Readonly<Record<string, OwnText>> = {
  '100kb': at100kb(),
  '200kb': at200kb(),
  '300kb': at300kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '3mb': at3mb(),
  '5mb': at5mb(),
  '10mb': at10mb(),
};
