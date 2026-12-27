import type { LocalContent } from '../types.ts';

export const fillForm: LocalContent = {
  page: {
    title: 'Fill PDF form online free - no sign-up PDF filler',
    description:
      'Fill in PDF form fields in English or Arabic with a free PDF filler. No sign-up, and nothing you enter leaves your device.',
    h1: 'Fill in a PDF form',
    intro:
      'Fill a PDF form online, right on the page, with this free PDF filler. Keep the fields editable, or make your answers permanent. Nothing is uploaded.',
    howTo: [
      'Fill in the fields. Tab jumps to the next one.',
      'Choose whether the answers can still be changed.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: 'Why does my form have no fields?',
        answer:
          'It only looks like a form: its lines and boxes are just drawn. Use “Add text to a PDF” to type on it.',
      },
      {
        question: "Why can't some official forms be filled in here?",
        answer:
          'They use the XFA format, and often say “Please wait”. Few programs can show it. Ask the sender for a standard PDF form.',
      },
      {
        question: 'Are totals calculated?',
        answer:
          "No. Scripts inside documents never run here, for your safety. Enter totals yourself, and check your answers, since the form can't.",
      },
      {
        question: 'Is what I type uploaded?',
        answer:
          "No. The form is filled in and saved on your device, and your answers aren't stored.",
      },
    ],
    goodToKnow: [
      'Making answers permanent turns them into normal text. Nobody can change them by clicking.',
      'Arabic is written with joined letters, right to left. Another program may use a font without Arabic if you edit the field there.',
      'Signature fields stay empty. To add a drawn signature, use “Sign a PDF” afterwards.',
      'Fields that a script would calculate keep the value they had.',
    ],
  },
  name: 'Fill in form',
  summary: 'Fill in PDF form fields, in English or Arabic.',
  keywords: [
    'form',
    'fields',
    'application',
    'type',
    'complete',
    'fill out',
    'pdf filler',
    'fill pdf form online',
  ],
  labels: {
    start: 'Save changes',
    working: 'Saving…',
    done: 'Your PDF is ready',
    options: { flatten: { label: "Make answers permanent, so they can't be edited" } },
  },
  variants: {},
};
