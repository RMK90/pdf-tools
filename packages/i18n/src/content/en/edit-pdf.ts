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
      'Sign under “Sign”, and add, move, rotate or delete pages under “Pages”.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: 'Can I change text that is already in the PDF?',
        answer:
          "Yes, one line at a time, in the font of the file. The font must have every letter you type, and the line needs room. Scans, images and Arabic text can't be changed.",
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
      'Attachments, title, author and screen reader tags are lost when you add, move or delete a page, or save only some. Other changes keep them.',
      "Links, bookmarks and form fields still work, also in added PDFs, and go with a deleted page. A field name that's already used gets a number.",
      "If the PDF needs a password, the new file opens with the same one. An added PDF's password isn't kept. Digital signatures are no longer valid.",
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
    'insert pages',
    'add pages to pdf',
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
      only: "To change text that's already in the file, choose its line under “Text”.",
      keys: 'Arrow keys go from page to page, and Enter opens one. Alt with an arrow key moves the page, R rotates it right, Shift+R left, and Delete deletes it.',
      needsOne: 'Change something first.',
      tabForm: 'Form',
      formHow: 'You can also type anywhere beside the fields.',
      formNone: 'This PDF has no fields to fill in. With “Text” you can type anywhere on the page.',
      formKeys: 'In a form, Tab goes to the next field and Space ticks a box.',
      permanent: 'Make answers permanent',
      // Lines that are in the file already.
      lines: 'Lines on this page',
      lineKeys:
        'Arrow keys go from line to line, and Enter opens one. Enter then keeps the new words, and Escape the old ones.',
      lineOther: "A line that can't be changed",
      lineField: 'New text for this line',
      lineDone: 'Done',
      lineKeep: 'Keep the old line',
      lineUnfinished: 'Finish the open line first, or keep the old one.',
      lineMissing:
        'The font of this line has no {letters}. Write it differently, or keep the old line.',
      lineLong: 'The underlined part has no room here. Shorten it, or keep the old line.',
      lineFont: "This line can't be changed, because the result couldn't be checked.",
      lineScript: 'Only lines in Latin, Greek or Cyrillic letters can be changed.',
      lineTurned: "Slanted or mirrored text can't be changed.",
      lineScan:
        "This page is an image, so its words can't be changed. “OCR PDF” makes them searchable.",
      lineSigned: "This PDF has a digital signature. It's no longer valid after a change.",
      lineLeft: {
        one: 'You can still find {words} on page {pages}.',
        other: 'You can still find {words} on pages {pages}.',
      },
      lineLeftUnseen: 'The title, a bookmark, a comment or a form field also has {words}.',
      lineRedact: 'To remove words from the whole file, use “Redact PDF”.',
      lineRefused:
        "The new lines didn't look right in the finished file. Change fewer lines, or keep the old ones.",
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
      // Pages from elsewhere, and pages as a file of their own.
      addPages: 'Add pages',
      addWhere: 'Where',
      addBefore: 'Before page {page}',
      addAfter: 'After page {page}',
      addBlank: 'Blank page',
      addFiles: 'PDF or images',
      addOut: 'Leave it out',
      addLocked: 'Enter the password of the added PDF, or leave it out.',
      addName: 'Added page, at position {position}',
      addDone: { one: '{count} page added.', other: '{count} pages added.' },
      addSave: 'Save some pages',
      addSaveHow:
        'Tick the small pages or type their numbers. They become a new PDF, with everything you added to them.',
      addSaveNow: 'Save as new PDF',
      addPick: 'Select page {page}',
    },
  },
  variants: {},
};
