import type { LocalContent } from '../types.ts';

export const protect: LocalContent = {
  page: {
    title: 'Password protect PDF free - lock a PDF with a password',
    description:
      'Password protect a PDF with AES-256 encryption, so it only opens with your password. Free, no sign-up, and nothing is uploaded.',
    h1: 'Protect a PDF with a password',
    intro:
      'Lock a PDF so it only opens with your password. You can also limit printing, copying and editing. Nothing is uploaded.',
    howTo: [
      'Enter a password twice.',
      'Choose what to limit, if anything.',
      'Click Protect PDF and download.',
    ],
    faq: [
      {
        question: 'How strong is the protection?',
        answer:
          "The file is encrypted with AES-256, the strongest option PDFs have. It's as good as your password, so use a long one that's hard to guess.",
      },
      {
        question: 'What if I forget the password?',
        answer:
          "Then nobody can open the file, including us. The password isn't stored anywhere, so keep your original somewhere safe.",
      },
      {
        question: 'Do limits on printing and copying really work?',
        answer:
          "Only in programs that respect them. Anyone with the password can find one that doesn't, so rely on the password itself.",
      },
      {
        question: 'Is my file or password uploaded?',
        answer: 'No. The file is encrypted on your device, and the password never leaves it.',
      },
    ],
    goodToKnow: [
      'To change the password of a protected PDF, open it here with the current one and set a new one.',
      'A digital signature becomes invalid. Protect the file first, then sign it.',
      'Passwords can have up to 127 letters and digits, or about 60 Arabic letters. Some programs have trouble with emoji and accents.',
      'Send the password by another way than the file, such as a call or a message.',
      'Merging or converting the file later may drop the password, so protect it last.',
    ],
  },
  name: 'Protect PDF',
  summary: 'Lock a PDF with a password.',
  keywords: [
    'lock',
    'encrypt',
    'password',
    'secure',
    'AES',
    'lock pdf',
    'protect pdf with password',
  ],
  labels: {
    start: 'Protect PDF',
    working: 'Encrypting…',
    done: 'Your PDF is ready',
    options: {
      noPrinting: { label: 'Block printing' },
      noCopying: { label: 'Block copying text and images' },
      noEditing: { label: 'Block editing, comments and form filling' },
    },
  },
  variants: {},
};
