import type { LocalContent } from '../types.ts';

export const watermark: LocalContent = {
  page: {
    title: 'Add watermark to PDF online free - text or image',
    description:
      'Add a watermark to a PDF, as text or an image, and preview it before you save. Set size, angle and opacity. Free, and nothing is uploaded.',
    h1: 'Add a watermark to a PDF',
    intro:
      'Put a word such as “Draft” or “Confidential”, your name or your logo on the pages. You see the result while you set position, size and opacity.',
    howTo: [
      'Type your text or choose an image.',
      'Set position, size and opacity. Select pages to mark only some.',
      'Click Add watermark and download.',
    ],
    faq: [
      {
        question: 'Can a watermark be removed?',
        answer:
          "Yes, by someone with a PDF editor. It's a notice, not protection. Keep your original, because you can't remove the watermark here.",
      },
      {
        question: "Why can't I see a watermark placed under the page?",
        answer:
          'Scans and pages with a coloured background cover it. Put it over the page with a lower opacity.',
      },
      {
        question: 'Which image works best for a logo?',
        answer:
          'A PNG with a transparent background. White paper around a logo can also be removed for you.',
      },
      { question: 'Is my file uploaded?', answer: 'No. The watermark is added on your device.' },
    ],
    goodToKnow: [
      'Arabic text works, with joined letters, also mixed with English and numbers.',
      'The watermark is real text. It shows up in searches and can appear in copied text.',
      'To stop people opening the file at all, protect it with a password as well.',
      'Put it under the page to keep text readable, or over it to cover images too.',
      'Pages keep their text, links and quality.',
    ],
  },
  name: 'Add watermark',
  summary: 'Add text or a logo across the pages.',
  keywords: ['stamp', 'logo', 'draft', 'confidential', 'background', 'text over', 'watermark pdf'],
  labels: {
    start: 'Add watermark',
    working: 'Adding watermark…',
    done: 'Your PDF is ready',
    options: {
      kind: { label: 'Watermark', choices: { text: 'Text', picture: 'Image' } },
      text: { label: 'Watermark text', starts: ['Draft', 'Confidential', 'Copy'] },
      bold: { label: 'Bold' },
      colour: { label: 'Colour' },
      position: {
        label: 'Position',
        choices: {
          diagonal: 'Diagonal',
          'top-left': 'Top left',
          'top-center': 'Top centre',
          'top-right': 'Top right',
          'middle-left': 'Middle left',
          'middle-center': 'Middle',
          'middle-right': 'Middle right',
          'bottom-left': 'Bottom left',
          'bottom-center': 'Bottom centre',
          'bottom-right': 'Bottom right',
        },
      },
      rotation: { label: 'Rotation in degrees, clockwise' },
      size: { label: 'Width in % of the page' },
      opacity: { label: 'Opacity in %' },
      layer: { label: 'Layer', choices: { above: 'Over the page', below: 'Under the page' } },
    },
  },
  variants: {},
};
