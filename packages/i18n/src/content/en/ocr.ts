import type { LocalContent } from '../types.ts';

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF online free - make a scanned PDF searchable',
    description:
      'Make a scanned PDF searchable to find and copy its text, or get the text from an image. Free, no sign-up, and nothing is uploaded.',
    h1: 'Make a scanned PDF searchable',
    intro:
      'Get a copy of your PDF with text you can search, select and copy. The pages look the same.',
    howTo: [
      'Choose a scanned PDF, or images of its pages.',
      'Reading starts automatically.',
      'Download the PDF, or copy the text.',
    ],
    faq: [
      {
        question: "What can't it read?",
        answer:
          'Handwriting, old print, and poor photos: dark, blurred or taken at an angle. Arabic with all its vowel marks is read less well, and the marks are often wrong. Always check names and numbers.',
      },
      {
        question: 'Can I edit the scan afterwards?',
        answer:
          'No. Each page is still an image, with invisible text over it for searching and copying. To change the words, copy them into a text editor.',
        next: { text: 'To edit the text in Word, use {page}.', tool: 'pdf-to-word/scan' },
      },
      {
        question: 'Which languages does it read?',
        answer:
          'English, Arabic, Spanish, Portuguese, French, German and Italian. If your pages are in two of them, choose the second one before you choose the file.',
      },
      {
        question: 'Is there a limit on pages?',
        answer:
          "No, and there's no daily limit either. A file can be up to 500 MB. Long files take a while, especially on a phone.",
      },
      {
        question: 'Is my file uploaded?',
        answer:
          "No. It's read on your device. Only the language data is downloaded, before you choose a file.",
      },
    ],
    goodToKnow: [
      'Pages that already have text stay as they are.',
      'Several images become one PDF, with one page each.',
      "A page that is sideways can't be read. Rotate it first with “Rotate pages”.",
      'You can stop at any time and keep the pages read so far.',
      'A digital signature is removed, because the copy is no longer the signed file.',
    ],
  },
  name: 'OCR PDF',
  summary: 'Make a scanned PDF searchable.',
  keywords: [
    'ocr',
    'scanned pdf to text',
    'scanned pdf to searchable pdf',
    'image to text',
    'text recognition',
    'scan',
    'photo',
  ],
  labels: {
    start: 'Read text',
    working: 'Reading the text…',
    done: 'Your searchable PDF',
    options: {},
    says: {
      language: 'Language of the scan: {language} ({size})',
      languageWith:
        'Language of the scan: {language} ({size}), with {helper} ({helperSize}) for numbers and Latin letters',
      loading: 'Loading…',
      ready: 'Ready',
      failed: 'Download failed.',
      retry: 'Try again',
      second: 'Second language',
      none: 'None',
      choice: '{language} ({size})',
      hint: 'Only for scans in two languages. Other scans are read slightly worse with it.',
      digits: 'The digits ٠ to ٩ are often misread. Check every number.',
      waiting:
        'The language data is still downloading. Your file will be read as soon as it arrives.',
      lost: "The language data didn't download, so your file hasn't been read yet. Check your connection.",
      firstOnly:
        'Only the first file was added. You can choose several images together, but only one PDF at a time.',
      read: '{done} of {total} pages read',
      stop: 'Stop and keep these pages',
      added: {
        one: '{count} page can now be searched and copied.',
        other: '{count} pages can now be searched and copied.',
      },
      unread: {
        one: 'Page {pages} was hard to read. Much of it may be missing.',
        other: 'Pages {pages} were hard to read. Much of them may be missing.',
      },
      hadText: {
        one: "Page {pages} already had text and wasn't changed.",
        other: "Pages {pages} already had text and weren't changed.",
      },
      withoutWords: {
        one: 'No text was found on page {pages}.',
        other: 'No text was found on pages {pages}.',
      },
      notReached: {
        one: "Page {pages} wasn't read because you stopped.",
        other: "Pages {pages} weren't read because you stopped.",
      },
      givenUp: {
        one: 'Page {pages} would take too long to read, so it was skipped. A cleaner scan may help.',
        other:
          'Pages {pages} would take too long to read, so they were skipped. A cleaner scan may help.',
      },
      check: 'Check the text before you rely on it, especially names and numbers.',
      save: 'Save as TXT',
      hasTextTitle: 'This file already has text',
      hasText:
        'You can already search and copy the text of every page, so there was nothing to read.',
      noWordsTitle: 'No text was found',
      noWords:
        "We couldn't find any readable words. There's no copy to download, because nothing in it would be new.",
      otherLetters:
        "The pages may be in another language. Add it as the second language, then choose the file again. There's no copy to download, because nothing in it would be new.",
      turned:
        "A page seems to be sideways or upside down. Rotate it with “Rotate pages”, then choose the file again. There's no copy to download, because nothing in it would be new.",
      addLanguage: 'Add a language',
      refusedTitle: "The PDF didn't pass its check",
      refused:
        "The copy would have been different from your file, so there's no download. Your original hasn't changed. You can still copy the text.",
      refusedAt:
        "The copy failed the check on page {page}, so there's no download. Your original hasn't changed. You can still copy the text.",
    },
  },
  variants: {},
};
