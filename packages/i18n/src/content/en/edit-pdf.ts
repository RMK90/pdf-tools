import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Edit PDF online free - add text and move pages',
    description:
      "Edit a PDF online: type on its pages, add ticks and dates, and drag the pages into order. Free, no sign-up, and your file isn't uploaded.",
    h1: 'Edit a PDF',
    intro:
      'Write on the pages of a PDF and change their order, then save it all as one file. Text stays on its page when you move the page.',
    howTo: [
      'Click the page or a field and type, or choose a tick.',
      'Drag the small pages to change their order.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: "What can't I change here?",
        answer:
          'Words and images that are already in the file. You can add text, fill in form fields and move pages. To change a word, edit the original document and save it as a PDF again.',
      },
      {
        question: 'What happens to my text when I move its page?',
        answer:
          'It moves with the page and stays in the same spot. You can type first or move pages first. The result is the same.',
      },
      {
        question: 'Can I take back a step?',
        answer:
          'Yes. “Undo” takes back the last thing you did, and “Redo” brings it back. You can go back up to 100 steps.',
      },
      {
        question: 'Can I rotate or delete pages too?',
        answer: 'Not here, but another tool does both.',
        next: { text: 'To rotate or delete pages: {page}', tool: 'reorder' },
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. All the work happens on your device. What you added is gone when you close the page, so save first.',
      },
    ],
    goodToKnow: [
      'Moving a page drops attachments, the title and author, and the tags for screen readers. If no page moves, they stay.',
      'Links, bookmarks and form fields still work after a move.',
      'If the PDF needs a password, the new file opens with the same one. A digital signature is no longer valid after a change.',
      "Signature fields stay empty, and totals in a form aren't calculated. Enter those yourself.",
      'Up to 500 items per file and 1,000 characters per text box.',
    ],
  },
  name: 'Edit PDF',
  summary: 'Add text to a PDF and change the order of its pages.',
  keywords: [
    'pdf editor',
    'edit',
    'change pdf',
    'modify',
    'write on pdf',
    'type',
    'move pages',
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
      pages: 'Pages',
      only: "Words that are already in the file can't be changed.",
      keys: 'Arrow keys go from page to page, and Enter opens one. Alt with an arrow key moves the page.',
      needsOne: 'Change something first.',
      tabForm: 'Form',
      formHow: 'You can also type anywhere beside the fields.',
      formNone: 'This PDF has no fields to fill in. With “Text” you can type anywhere on the page.',
      formKeys: 'In a form, Tab goes to the next field and Space ticks a box.',
      permanent: 'Make answers permanent',
    },
  },
  variants: {},
};
