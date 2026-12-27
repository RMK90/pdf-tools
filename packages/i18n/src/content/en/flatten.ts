import type { LocalContent } from '../types.ts';

export const flatten: LocalContent = {
  page: {
    title: 'Flatten PDF online free - make form fields permanent',
    description:
      'Flatten a PDF so form fields and comments become a permanent part of the page. Free, no sign-up, and nothing is uploaded.',
    h1: 'Flatten a PDF',
    intro:
      'Make form fields, comments and drawings a permanent part of the page. The PDF looks and prints the same everywhere. Nothing is uploaded.',
    howTo: ['Choose form fields, comments, or both.', 'Click Flatten PDF and download.'],
    faq: [
      {
        question: 'What does flattening a PDF mean?',
        answer:
          "Form fields, comments and stamps sit on top of a page. Flattening draws them into it. They look the same, but can't be filled in, moved or deleted with a click.",
      },
      {
        question: 'Can I undo flattening?',
        answer:
          'No. Keep your original if you might want to change the form or the comments later.',
      },
      {
        question: 'Does flattening stop people from editing the PDF?',
        answer:
          'Not really. It prevents accidental changes, but a PDF editor can still change the page.',
      },
      { question: 'Is my file uploaded?', answer: "No. It's flattened on your device." },
    ],
    goodToKnow: [
      'Text inside a closed note is lost, and only its icon stays. Highlights, drawings, stamps and text boxes are kept as you see them.',
      "Links, bookmarks and selectable text stay. Pages aren't turned into images.",
      'Printers and older viewers sometimes leave out form answers. Flattening avoids that.',
      'A digital signature becomes invalid, because the file changes. Flatten first, then sign.',
      "To hide information for good, redact it. Flattening doesn't remove what's underneath.",
    ],
  },
  name: 'Flatten PDF',
  summary: 'Make form fields and comments permanent.',
  keywords: [
    'lock fields',
    'make permanent',
    'comments',
    'annotations',
    'print',
    'flatten pdf meaning',
  ],
  labels: {
    start: 'Flatten PDF',
    working: 'Flattening…',
    done: 'Your PDF is ready',
    options: {
      what: {
        label: 'What to flatten',
        choices: {
          both: 'Form fields and comments',
          forms: 'Form fields only',
          comments: 'Comments and drawings only',
        },
      },
    },
  },
  variants: {},
};
