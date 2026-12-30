import type { LocalContent } from '../types.ts';

export const inspect: LocalContent = {
  page: {
    title: 'Sanitize PDF online free - find and remove hidden data',
    description:
      'Check a PDF for metadata, comments, hidden text, attachments and scripts, and remove hidden information before you send it. Nothing is uploaded.',
    h1: 'Find and remove hidden data in a PDF',
    intro:
      'See what a PDF contains beyond its pages: metadata, comments, hidden text, attachments and scripts. Then save a copy without them.',
    howTo: [
      'Choose a PDF and read the report.',
      'Untick what you want to keep, then click Save a clean copy.',
    ],
    faq: [
      {
        question: 'Are the words under a black box still in the file?',
        answer:
          "You can check that here. If a file still holds words under a box or image, the report lists them. It can't find words inside images, or words that are only partly covered.",
        next: { text: 'To delete words permanently, not just cover them: {page}', tool: 'redact' },
      },
      {
        question: 'What can a hidden text finder for PDFs miss?',
        answer:
          'Words inside images, the content of attached files, words that are only partly covered, and images under a box. The report lists what it looked for. Anything else can still be there.',
      },
      {
        question: 'Can I check a PDF for a virus here?',
        answer:
          "No, this isn't a virus check. It shows what a file contains and can do, such as scripts and links, but not whether they do harm. Nothing leaves your device.",
      },
      {
        question: 'How do I remove names that everyone can see?',
        answer: 'This tool leaves the visible words alone.',
        next: { text: 'To remove them permanently: {page}', tool: 'redact' },
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. The PDF metadata viewer reads it on your device, and the report stays there too.',
      },
    ],
    goodToKnow: [
      'Hidden text in a PDF can be white, covered, outside the page or on one of its hidden layers. Click the words to see where.',
      'Pages look the same afterwards, except where comments, form answers or pale text were removed. If anything else would change, you get no file.',
      'Bookmarks and screen reader tags stay. They can repeat words from the pages.',
      'Web links, form answers and the searchable text of scans stay unless you tick them.',
      'A digital signature is always removed, because the copy is no longer the signed file.',
    ],
  },
  name: 'Find hidden data',
  summary: 'Find and remove hidden data in a PDF.',
  keywords: [
    'sanitize pdf',
    'pdf metadata viewer',
    'pdf hidden text finder',
    'pdf hidden layers',
    'remove hidden information pdf',
    'check pdf for metadata',
    'comments',
    'attachments',
    'scripts',
    'inspect',
  ],
  labels: {
    start: 'Save a clean copy',
    working: 'Removing and checking…',
    done: 'Your copy is ready',
    options: {
      'covered-text': { label: 'Text under a box or image' },
      'hidden-text': { label: 'Hidden text' },
      'scan-text': { label: 'Searchable text of scanned pages' },
      'hidden-layers': { label: 'Hidden layers' },
      comments: { label: 'Comments' },
      properties: { label: 'Properties' },
      attachments: { label: 'Attachments' },
      scripts: { label: 'Scripts' },
      launch: { label: 'Starting other programs' },
      submit: { label: 'Sending form data' },
      'web-links': { label: 'Web links' },
      thumbnails: { label: 'Thumbnails' },
      'private-notes': { label: 'Data left by programs' },
      answers: { label: 'Answers in form fields' },
      'faint-text': { label: 'Very pale text' },
      'tiny-text': { label: 'Very small text' },
    },
  },
  variants: {},
};
