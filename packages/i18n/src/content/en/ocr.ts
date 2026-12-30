import type { LocalContent } from '../types.ts';

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF online free - make a scanned PDF searchable',
    description:
      'Turn a scanned PDF into one that you can search and copy from, or take the text out of images. Free, no sign-up, and nothing is uploaded.',
    h1: 'Make a scanned PDF searchable',
    intro:
      'Turn a scanned PDF into a searchable PDF, to find, select and copy its words. The pages look the same. You can also save a scanned PDF to text, or turn an image to text. Nothing is uploaded.',
    howTo: [
      'Choose a scanned PDF, or images of its pages.',
      'Wait. Reading starts by itself.',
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
          'No. The page stays an image, with invisible text over it to search and copy. To change the words, copy them into a text program.',
        next: { text: 'To edit the text in Word, use {page}.', tool: 'pdf-to-word/scan' },
      },
      {
        question: 'Which languages does it read?',
        answer:
          'English, Arabic, Spanish, Portuguese, French, German and Italian. If your pages hold two of them, choose the second one before you choose the file.',
      },
      {
        question: 'Is there a limit on pages?',
        answer:
          'No, and none on files per day. One file can have up to 500 MB. Long files take a while, above all on a phone.',
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. It is read on your device. Only the language is loaded, before you choose a file.',
      },
    ],
    goodToKnow: [
      'Pages that have text already stay as they are.',
      'Several images become one PDF, with a page for each.',
      "A page that lies on its side can't be read. Turn it first with “Rotate pages”.",
      'You can stop at any time and keep the pages read so far.',
      'A digital signature is removed, because the copy is no longer the signed file.',
    ],
  },
  name: 'Searchable PDF',
  summary: 'Read the text of scans, to search and copy it.',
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
      failed: "It didn't load.",
      retry: 'Try again',
      second: 'Second language',
      none: 'None',
      choice: '{language} ({size})',
      hint: 'Only for scans in two languages. Others are read a little worse with it.',
      digits: 'The digits ٠ to ٩ are often read wrong. Check every number.',
      waiting: 'The language is still loading. Your file is read as soon as it has arrived.',
      lost: "The language didn't load, so your file hasn't been read yet. Check your connection.",
      firstOnly:
        'Only the first file was taken. Several images can go together, but PDFs go one by one.',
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
        one: 'Page {pages} had text already and was left as it was.',
        other: 'Pages {pages} had text already and were left as they were.',
      },
      withoutWords: {
        one: 'No text was found on page {pages}.',
        other: 'No text was found on pages {pages}.',
      },
      notReached: {
        one: 'Page {pages} was not read, because you stopped.',
        other: 'Pages {pages} were not read, because you stopped.',
      },
      check: 'Check the text before you rely on it, above all names and numbers.',
      save: 'Save as TXT',
      hasTextTitle: 'This file has text already',
      hasText: 'Every page has text that you can search and copy, so there was nothing to read.',
      noWordsTitle: 'No text was found',
      noWords:
        'We found no words that we could read. You get no copy, because nothing would be new in it.',
      otherLetters:
        'The pages may be in another language. Add it as the second language, then choose the file again. You get no copy, because nothing would be new in it.',
      turned:
        'A page seems to lie on its side or upside down. Turn it with “Rotate pages”, then choose the file again. You get no copy, because nothing would be new in it.',
      addLanguage: 'Add a language',
      refusedTitle: 'The PDF did not pass its check',
      refused:
        "The copy would not have been like your file, so you don't get it. Your original isn't changed. You can still take the text.",
      refusedAt:
        "The copy failed on page {page}, so you don't get it. Your original isn't changed. You can still take the text.",
    },
  },
  variants: {},
};
