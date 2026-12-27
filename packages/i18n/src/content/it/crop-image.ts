import type { LocalContent } from '../types.ts';
import { idPhotoPages } from './id-photo-pages.ts';

export const cropImage: LocalContent = {
  page: {
    title: 'Ritagliare immagine online gratis - su misura o rotonda',
    description:
      'Ritaglia una foto con un riquadro, o a una misura precisa in pixel o centimetri. Puoi anche farla rotonda. Gratis e senza caricare nulla.',
    h1: "Ritagliare un'immagine",
    intro:
      'Disegna un riquadro intorno alla parte da tenere, scegli una forma come il quadrato o il cerchio, o fissa una misura precisa come 4 × 6 cm. Non viene caricato nulla.',
    howTo: [
      'Disegna un riquadro e trascina gli angoli per regolarlo.',
      'Oppure scegli una forma o una misura, come Quadrato o 4 × 6 cm.',
      'Fai clic su Ritaglia immagine e scarica.',
    ],
    faq: [
      {
        question: 'Come ritaglio una foto a 4 × 6 cm?',
        answer:
          "Scegli “4 × 6 cm” e sposta il riquadro. L'immagine viene salvata a 300 dpi, quindi stampandola a dimensione reale misura proprio così.",
      },
      {
        question: "Come posso ritagliare un'immagine rotonda?",
        answer:
          'Scegli Cerchio. Ricevi un PNG con gli angoli trasparenti, che il JPG non permette.',
      },
      {
        question: 'Ritagliando, la foto perde nitidezza?',
        answer:
          'Con una forma libera o fissa no: i pixel che tieni non cambiano. Con una misura precisa, un riquadro piccolo va ingrandito, e quando succede vieni avvisato.',
      },
      {
        question: 'Va bene per una fototessera da passaporto?',
        answer:
          "Ricevi la misura che scegli, niente di più. Le regole cambiano da paese a paese, quindi controlla che cosa chiede l'ufficio.",
      },
      {
        question: 'La mia immagine viene caricata su un server?',
        answer: 'No. Viene ritagliata sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'La parte tagliata non è nel nuovo file, e nemmeno la posizione e i dati della fotocamera. Il tuo originale non cambia.',
      'Con la tastiera, Tab porta al riquadro, le frecce lo spostano e Maiusc con una freccia lo ridimensiona.',
    ],
  },
  name: 'Ritagliare immagine',
  summary: 'Ritaglia una parte, una misura precisa o un cerchio.',
  keywords: [
    'ritagliare foto',
    'ritaglia',
    'cerchio',
    'rotonda',
    'tonda',
    '4x6',
    'fototessera',
    'quadrato',
    'tagliare',
    'ritagliare immagine rotonda',
  ],
  labels: {
    start: 'Ritaglia immagine',
    working: 'Ritaglio in corso…',
    done: 'La tua immagine è pronta',
    options: {
      shape: {
        label: 'Forma e misura',
        choices: {
          free: 'Forma libera',
          '1x1': 'Quadrato',
          '4x5': '4:5',
          '3x2': '3:2',
          '16x9': '16:9',
          '9x16': '9:16',
          round: 'Cerchio',
          '4x6cm': '4 × 6 cm',
          cm: 'Centimetri',
          pixels: 'Pixel',
        },
      },
      widthCm: { label: 'Larghezza in centimetri' },
      heightCm: { label: 'Altezza in centimetri' },
      width: { label: 'Larghezza in pixel' },
      height: { label: 'Altezza in pixel' },
      format: {
        label: 'Formato',
        choices: { same: "Come l'originale", jpg: 'JPG', png: 'PNG' },
      },
    },
  },
  variants: idPhotoPages,
};
