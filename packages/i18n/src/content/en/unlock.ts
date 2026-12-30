import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Unlock PDF free - remove the password from a PDF',
    description:
      'Unlock a PDF: remove its password and the limits on printing, copying and editing. Free, no sign-up, and nothing is uploaded.',
    h1: 'Remove the password from a PDF',
    intro:
      'Get a copy that opens without a password. Limits on printing, copying and editing are removed too.',
    howTo: ['Enter the password, if the file asks for one.', 'Click Unlock PDF and download.'],
    faq: [
      {
        question: 'Can I unlock a PDF without the password?',
        answer:
          "Only if it opens without one: then the limits on printing, copying and editing are removed. Passwords are never guessed, and a forgotten one can't be worked out.",
      },
      {
        question: 'How do I unlock a PDF for editing or printing?',
        answer:
          "Click Unlock PDF. If the file opens without a password, there's nothing to enter. Your copy has no limits.",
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
      'Forgot the password? Ask whoever sent you the file.',
    ],
  },
  name: 'Unlock PDF',
  summary: 'Remove the password from a PDF.',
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
