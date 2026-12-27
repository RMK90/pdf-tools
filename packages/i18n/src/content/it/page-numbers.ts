import { countChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const pageNumbers: LocalContent = {
  page: {
    title: 'Numerare pagine PDF online gratis',
    description:
      'Numera le pagine di un PDF, in alto o in basso, come 1, 1 / 9 o Pagina 1 di 9. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Numerare le pagine di un PDF',
    intro:
      'Scegli dove vanno i numeri e che aspetto hanno, e guardali sulla pagina prima di salvare. Puoi saltare la copertina e iniziare da qualsiasi numero. Non viene caricato nulla.',
    howTo: [
      'Scegli la posizione e il formato.',
      'Per saltare la copertina, scrivi 2 in “Prima pagina da numerare”.',
      'Fai clic su Numera pagine e scarica.',
    ],
    faq: [
      {
        question: 'Come salto la copertina?',
        answer:
          'Scrivi 2 in “Prima pagina da numerare”. La seconda pagina riceve così il primo numero.',
      },
      {
        question: 'E se le pagine hanno già dei numeri?',
        answer:
          'I nuovi si aggiungono sopra e i vecchi restano. Fanno parte della pagina e qui non si possono togliere.',
      },
      {
        question: 'Un numero copre il mio testo. Che cosa faccio?',
        answer:
          "Spostalo in un altro angolo, o usa un margine o un carattere più piccolo. L'anteprima mostra come viene.",
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. I numeri vengono aggiunti sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      "In “1 / 9” il totale è l'ultimo numero usato. Una copertina senza numero non conta.",
      "“Pagina 1 di 9” c'è anche in altre lingue, e ci sono anche i numeri in scrittura araba (١ ٢ ٣).",
      'Devi numerare più file di seguito? Usa la numerazione Bates.',
      "Prima unisci o ordina e numera per ultimo, così i numeri seguono l'ordine finale.",
      'I numeri fanno parte della pagina, quindi si stampano e si vedono in ogni programma.',
    ],
  },
  name: 'Numerare pagine',
  summary: 'Metti i numeri di pagina dove vuoi.',
  keywords: [
    'numeri di pagina',
    'numero',
    'numera',
    'numerazione',
    'impaginare',
    'inserire numeri di pagina',
  ],
  labels: {
    start: 'Numera pagine',
    working: 'Numerazione in corso…',
    done: 'Il tuo PDF è pronto',
    options: {
      position: {
        label: 'Posizione',
        choices: {
          'top-left': 'In alto a sinistra',
          'top-center': 'In alto al centro',
          'top-right': 'In alto a destra',
          'bottom-left': 'In basso a sinistra',
          'bottom-center': 'In basso al centro',
          'bottom-right': 'In basso a destra',
        },
      },
      format: { label: 'Formato', choices: { number: '1', of: '1 / 9', ...countChoices } },
      digits: { label: 'Cifre', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      firstPage: { label: 'Prima pagina da numerare' },
      start: { label: 'Inizia da' },
      margin: { label: 'Distanza dal bordo in mm' },
      size: { label: 'Dimensione del carattere in punti' },
      bold: { label: 'Grassetto' },
    },
  },
  variants: {},
};
