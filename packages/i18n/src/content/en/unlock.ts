import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Unlock PDF free - remove the password from a PDF',
    description:
      'Unlock a PDF whose password you know, and remove limits on printing, copying and editing. Free, no sign-up, and nothing is uploaded.',
    h1: 'Remove the password from a PDF',
    intro:
      'Remove the password from a PDF and get a copy that opens without one. This also unlocks the PDF for editing, printing and copying. Nothing is uploaded.',
    howTo: ['Enter the password, if the file asks for one.', 'Click Unlock PDF and download.'],
    faq: [
      {
        question: 'Can I unlock a PDF without the password?',
        answer:
          'Only if it opens without one: then the limits on printing, copying and editing are removed. Passwords are never guessed or cracked here.',
      },
      {
        question: "My PDF opens, but I can't print or copy. Will this help?",
        answer:
          "Yes. The file has limits but no opening password, so there's nothing to enter. Your copy has no limits.",
      },
      {
        question: 'Am I allowed to unlock a PDF?',
        answer:
          "Yes, if it's yours or you have permission. The law, and any agreement about the document, still apply.",
      },
      {
        question: 'Is my file or password uploaded?',
        answer: 'No. The file is unlocked on your device, and the password never leaves it.',
      },
    ],
    goodToKnow: [
      'Pages, text, bookmarks, links, comments and form fields stay as they are.',
      'A digital signature is no longer valid in the unlocked copy.',
      'If the file had no password and no limits, you get it back unchanged.',
      "Forgot the password? Ask whoever sent you the file. It can't be worked out from the PDF.",
    ],
  },
  name: 'Unlock PDF',
  summary: 'Remove a password you know, and limits on printing.',
  keywords: [
    'decrypt',
    'open',
    'remove password',
    'without password',
    'unprotect',
    'remove password from pdf',
    'unlock pdf for editing',
  ],
  labels: { start: 'Unlock PDF', working: 'Unlocking…', done: 'Your PDF is ready', options: {} },
  variants: {},
};
