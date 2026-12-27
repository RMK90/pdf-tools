import type { LocalContent } from '../types.ts';

export const sign: LocalContent = {
  page: {
    title: 'Sign PDF online free - no sign-up, draw or type',
    description:
      'Sign a PDF online: draw or type your signature, or add an image of it, with the date if you need it. Free, no sign-up, nothing uploaded.',
    h1: 'Sign a PDF',
    intro:
      "Sign PDF documents by drawing your signature, typing your name or using a photo of it. It's a visual signature, like ink on paper, not a certificate-based one.",
    howTo: [
      'Draw or type your signature, or add an image of it.',
      'Drag it into place and resize it. Add the date if needed.',
      'Click Sign PDF and download.',
    ],
    faq: [
      {
        question: 'Is this a digital signature?',
        answer:
          "No, it's a visual one, without a certificate. It doesn't prove who signed or that the file is unchanged. Whether that's enough depends on the law and on who receives it.",
      },
      {
        question: 'Can I sign several pages?',
        answer:
          'Yes. Add your signature again on another page, or use “On every page” to put it in the same place throughout.',
      },
      {
        question: 'How do I use a photo of my signature?',
        answer:
          'Sign with a dark pen on white paper and take a photo in good light. The paper can be removed, so only the ink shows.',
      },
      {
        question: 'Is my file or signature uploaded?',
        answer: 'No. Both stay on your device, and your signature is gone when you close the page.',
      },
    ],
    goodToKnow: [
      'You can type your name in Arabic or English. There is one lettering style for each.',
      "The signature becomes part of the page. It can't be moved like a comment, but a PDF editor could still change it.",
      'An existing certificate-based signature becomes invalid. Add the visual one first and sign with a certificate last.',
      'If a certificate is required, use a service that issues one.',
      'Is the document a form? Fill it in first and sign it last.',
    ],
  },
  name: 'Sign PDF',
  summary: 'Draw, type or add your signature.',
  keywords: ['signature', 'autograph', 'initials', 'e-sign', 'esign', 'draw', 'sign pdf documents'],
  labels: { start: 'Sign PDF', working: 'Signing…', done: 'Your PDF is ready', options: {} },
  variants: {},
};
