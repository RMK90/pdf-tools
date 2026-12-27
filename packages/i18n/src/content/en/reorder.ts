import type { LocalContent } from '../types.ts';

export const reorder: LocalContent = {
  page: {
    title: 'Reorder PDF pages online free - rearrange and organize',
    description:
      'Reorder PDF pages by dragging them into place, and rotate or delete pages as you go. Free, no sign-up, and nothing is uploaded.',
    h1: 'Reorder PDF pages',
    intro:
      'Rearrange PDF pages by dragging them into a new order. You can organize a PDF in one go: rotate and delete pages here too. Nothing is uploaded.',
    howTo: [
      'Drag pages where you want them. On a phone, press and hold first.',
      'Rotate or delete pages if you need to.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: 'How do I move several pages at once?',
        answer:
          'Select them, then drag one: the rest follow in order. On a computer, Shift-click selects a range and Ctrl-click (Cmd-click on a Mac) adds single pages.',
      },
      {
        question: 'Can I undo a change?',
        answer:
          'Yes. Undo and Redo go step by step, and “Reset to original order” takes you back to the start.',
      },
      {
        question: 'Can I reorder pages with the keyboard?',
        answer:
          'Yes. Go to a page with the arrow keys, then hold Alt and press an arrow key to move it. R rotates it, Delete marks it for deletion.',
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. The pages are rearranged on your device, and it works offline once the file is open.',
      },
    ],
    goodToKnow: [
      'Links and bookmarks still lead to the right page. The bookmark list keeps its own order.',
      "If the PDF needs a password, the new file keeps it. Limits on printing or copying aren't carried over.",
      'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
    ],
  },
  name: 'Reorder pages',
  summary: 'Drag pages into a new order, and rotate or delete them.',
  keywords: [
    'arrange',
    'move',
    'sort',
    'rearrange',
    'organise',
    'organize',
    'order',
    'rearrange pdf pages',
    'organize pdf',
  ],
  labels: { start: 'Save changes', working: 'Saving…', done: 'Your PDF is ready', options: {} },
  variants: {},
};
