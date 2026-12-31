import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Edit PDF online free - no sign up, nothing uploaded',
    description:
      "Edit a PDF online: add text, sign it, fill in forms, and move, rotate or delete pages. Free, no sign-up, and your file isn't uploaded.",
    h1: 'Edit a PDF',
    intro:
      'Add text to a PDF, sign it, fill in forms and arrange the pages, then save it all as one file.',
    howTo: [
      'Click the page or a field and type.',
      'Sign under “Sign”, and move, rotate or delete pages under “Pages”.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: 'Can I change text that is already in the PDF?',
        answer:
          'No. You can add text, but the words and images that are already in the file stay as they are. To change a word, edit the original document and save it as a PDF again.',
      },
      {
        question: 'What happens to what I added when I move its page?',
        answer:
          'It moves with the page and stays in the same spot. If you rotate the page, the text rotates with it. Text you add afterwards is upright.',
      },
      {
        question: 'Can I take back a step?',
        answer:
          'Yes. “Undo” takes back the last thing you did, and “Redo” brings it back. You can go back up to 100 steps.',
      },
      {
        question: 'Is this a digital signature?',
        answer:
          "No, it's a visual one, like ink on paper, without a certificate. It's gone when you choose another file or close the page.",
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. All the work happens on your device. What you added is gone when you close the page, so save first.',
      },
    ],
    goodToKnow: [
      'Moving or deleting a page drops attachments, the title and author, and the tags for screen readers. All other changes keep them.',
      'Links, bookmarks and form fields still work after a move. Those of a deleted page go with it.',
      'If the PDF needs a password, the new file opens with the same one. A digital signature in the file is no longer valid after a change.',
      "Signature fields stay empty, and totals in a form aren't calculated. Enter those yourself.",
      'Up to 500 texts and marks per file, and 1,000 characters per text box.',
    ],
  },
  name: 'Edit PDF',
  summary: 'Add text to a PDF, sign it and arrange its pages.',
  keywords: [
    'pdf editor',
    'edit',
    'change pdf',
    'modify',
    'write on pdf',
    'type',
    'move pages',
    'rotate and delete pages',
    'sign and edit',
    'edit pdf online',
  ],
  labels: {
    start: 'Save changes',
    working: 'Saving…',
    done: 'Your PDF is ready',
    options: {},
    says: {
      tabs: 'What do you want to do?',
      tabText: 'Text',
      tabSign: 'Sign',
      pages: 'Pages',
      only: "Words that are already in the file can't be changed.",
      keys: 'Arrow keys go from page to page, and Enter opens one. Alt with an arrow key moves the page, R rotates it right, Shift+R left, and Delete deletes it.',
      needsOne: 'Change something first.',
      tabForm: 'Form',
      formHow: 'You can also type anywhere beside the fields.',
      formNone: 'This PDF has no fields to fill in. With “Text” you can type anywhere on the page.',
      formKeys: 'In a form, Tab goes to the next field and Space ticks a box.',
      permanent: 'Make answers permanent',
      readerView: 'View',
      readerSearch: 'Search',
      readerSearchFor: 'Search this PDF',
      readerPrevious: 'Previous match',
      readerNext: 'Next match',
      readerFound: '{at} of {count}',
      readerSearching: 'Searching…',
      readerNone: 'Not in the text of this PDF',
      readerNoText: 'This PDF has no text to search. It may be a scan.',
      readerContents: 'Contents',
      readerNoContents: 'This PDF has no table of contents.',
      readerGoTo: 'Go to page {page}',
      readerLink: 'Link',
      readerAddress: 'Link to {address}',
      readerAddressHow: 'This link leads out of the PDF. Copy it and open it in a new tab.',
      readerCopy: 'Copy link',
      readerHelp:
        'Drag over words to copy them. Ctrl+F searches, and Ctrl with plus, minus or 0 zooms. Page Up and Page Down scroll, and Home and End go to the first and last page. To print, save the file and print it from there.',
    },
  },
  variants: {},
};
