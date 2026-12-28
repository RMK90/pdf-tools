import type { LocalContent } from '../types.ts';

export const redact: LocalContent = {
  page: {
    title: 'Redact PDF online free - black out text permanently',
    description:
      "Black out text, names and images in a PDF for good. What's under a box is removed from the file, not just covered. Nothing is uploaded.",
    h1: 'Redact a PDF',
    intro:
      'Remove text from a PDF for good, and images too. Draw boxes over what nobody should read. Everything under them is deleted, not just hidden, and the result is checked before you get it.',
    howTo: [
      'Draw a box over everything that should go, a little wider than the words.',
      'Click Redact PDF, then check each page and the list of repeated words.',
      'Download, and keep the original somewhere private.',
    ],
    faq: [
      {
        question: 'Is the text really gone?',
        answer:
          "Yes. To hide text in a PDF, many programs only draw a box over it. Here it's removed, and if anything is left under a box, you get no file.",
      },
      {
        question: 'Is the same name removed on other pages too?',
        answer:
          "Only what you mark. Afterwards, you see where else the same words appear and can mark them too. Images can't be searched, and other spellings aren't found.",
        next: {
          text: 'To check a file for text under boxes, comments and attachments: {page}',
          tool: 'inspect',
        },
      },
      {
        question: 'Can someone guess what was there?',
        answer:
          'Sometimes. The length of a box hints at the length of a word. Draw boxes wider than the words, or over the whole line.',
      },
      {
        question: 'Does it work on scans?',
        answer:
          'Yes. That part of the image is wiped, along with any searchable text under the box. Look for repeats on other pages yourself.',
      },
      { question: 'Is my file uploaded?', answer: "No. It's redacted on your device." },
    ],
    goodToKnow: [
      'Bookmarks, attachments, scripts, properties and screen reader tags are always removed from the whole file, since words can hide there. That makes it less accessible.',
      'Digital signatures are removed. A form field that a box touches goes completely, wherever its value appears.',
      'To check a blackout PDF yourself, try to select or copy the text under a box. Nothing should be there.',
      "If something can't be removed safely, you get no file. Convert the pages to images, make a PDF of them and redact that.",
    ],
  },
  name: 'Redact PDF',
  summary: 'Remove text and images for good, not just cover them.',
  keywords: [
    'blackout pdf',
    'hide text in pdf',
    'remove text from pdf',
    'black out',
    'censor',
    'names',
  ],
  labels: {
    start: 'Redact PDF',
    working: 'Redacting and checking…',
    done: 'Redacted. Check each page before you download.',
    options: { colour: { label: 'Box colour', choices: { black: 'Black', white: 'White' } } },
  },
  variants: {},
};
