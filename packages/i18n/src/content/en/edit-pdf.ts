import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Edit PDF online free - text, signature and pages',
    description:
      "Edit a PDF online: type on its pages, sign it, and move, rotate or delete pages. Free, no sign-up, and your file isn't uploaded.",
    h1: 'Edit a PDF',
    intro:
      'Write on a PDF, sign it and sort its pages, then save it all as one file. What you add stays on its page when you move or rotate the page.',
    howTo: [
      'Click the page and type, or choose a tick, cross or date.',
      'Sign under “Sign”, and move, rotate or delete pages under “Pages”.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: "What can't I change here?",
        answer:
          'Words and images that are already in the file. To change a word, edit the original document and save it as a PDF again.',
      },
      {
        question: 'What happens to my text when I move its page?',
        answer:
          'It moves with the page and stays in the same spot. If you rotate the page, the text rotates with it. Text you add afterwards is upright.',
      },
      {
        question: 'Can I take back a step?',
        answer:
          'Yes. “Undo” takes back the last thing you did, whatever it was, and “Redo” brings it back. You can go back up to 100 steps.',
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
      'Moving or deleting a page drops attachments, the title and author, and the tags for screen readers. Adding text or a signature and rotating pages keep them.',
      'Links and bookmarks still lead to the right page. Those to a deleted page go with it.',
      'If the PDF needs a password, the new file opens with the same one.',
      'A digital signature that is already in the file is no longer valid after a change.',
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
      needsOne: 'Add something or change a page first.',
    },
  },
  variants: {},
};
