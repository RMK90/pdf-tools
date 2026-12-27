import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
import { documentSizes, sizeId, type SizeUnit } from '../sizes.ts';
import type { PageContent, LocalContent } from '../types.ts';

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const en = `${String(amount)} ${unit}`;
  /** As it is typed: "500KB". */
  const closed = `${String(amount)}${unit}`;
  const own = compressSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return {
    title: `Compress PDF to ${closed} online free`,
    h1: `Compress a PDF to ${en}`,
    intro: `Need a PDF of ${en} or less? You get the best quality that fits. Text, links and bookmarks stay as they are, and nothing is uploaded.`,
    howTo: [
      `Leave the size at ${en}, or enter another.`,
      'Click Compress PDF, compare, and download.',
    ],
    ...own,
  };
};

export const compressToSize: LocalContent = {
  page: {
    title: 'Compress PDF to a specific size - 100KB to 10MB, free',
    description:
      'Compress PDFs to a specific size, such as 200 KB or 1 MB, for a form with an upload limit. Free, no sign-up, and nothing is uploaded.',
    h1: 'Compress a PDF to a specific size',
    intro:
      'Need a PDF of a certain size? Enter the limit in KB or MB and get the best quality that fits. Text stays text, and nothing is uploaded.',
    howTo: ['Enter the maximum size, in KB or MB.', 'Click Compress PDF, compare, and download.'],
    faq: [
      {
        question: 'Will I get the exact size?',
        answer:
          "You'll get a file at or below the size you enter, usually a little smaller. The limit is never exceeded without telling you.",
      },
      {
        question: "What if my PDF can't get that small?",
        answer:
          'You get the smallest version and its size. Try grayscale images, or split the PDF in two. Turning every page into an image is the last resort.',
      },
      {
        question: 'Is 1 MB counted as 1,000 or 1,024 KB?',
        answer:
          'One KB is 1,000 bytes here, and one MB is 1,000 KB. Sites that count 1,024 allow slightly more, so your file fits there too.',
      },
      {
        question: 'Is my file uploaded?',
        answer: 'No. Every version is made and measured on your device.',
      },
    ],
    goodToKnow: [
      "Up to five versions are made, and you get the best one that fits. If your file already fits, its images aren't touched.",
      "Images go down to 72 dpi at most. Text, fonts and drawings aren't reduced, so some files can't get very small.",
      "Turning pages into images removes links, comments and form fields, and text can't be selected or searched any more.",
      'A password-protected file keeps its password.',
    ],
  },
  name: 'Compress to a size',
  summary: 'Get a PDF under a limit, such as 200 KB or 1 MB.',
  keywords: [
    'reduce to',
    'smaller',
    'limit',
    '100 KB',
    '200 KB',
    '300 KB',
    '500 KB',
    '1 MB',
    '2 MB',
    'kilobytes',
    'megabytes',
    'exact size',
    'certain size',
    '3 MB',
    '5 MB',
    '10 MB',
  ],
  labels: {
    start: 'Compress PDF',
    working: 'Compressing…',
    done: 'Your PDF is ready',
    options: {
      target: { label: 'Maximum size' },
      unit: { label: 'Unit', choices: { kb: 'KB', mb: 'MB' } },
      ...extraLabels,
    },
  },
  variants: Object.fromEntries(
    documentSizes.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
  ),
};
