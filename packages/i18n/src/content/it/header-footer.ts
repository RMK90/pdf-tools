import { languageChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const headerFooter: LocalContent = {
  page: {
    title: 'Aggiungere intestazione e piè di pagina a PDF gratis',
    description:
      'Aggiungi intestazione e piè di pagina a un PDF, con i numeri di pagina, la data o un tuo testo, in uno di sei punti. Gratis e senza registrazione.',
    h1: 'Aggiungere intestazione e piè di pagina a un PDF',
    intro:
      'Scrivi un titolo, un nome o una nota direttamente sulla pagina, in sei punti a scelta. Il numero di pagina e la data di oggi si aggiungono con un clic. Non viene caricato nulla.',
    howTo: [
      'Fai clic in un punto in alto o in basso nella pagina e scrivi.',
      'Aggiungi il numero di pagina o la data con i pulsanti.',
      'Fai clic su Aggiungi intestazione e piè di pagina e scarica.',
    ],
    faq: [
      {
        question: 'Come aggiungo “Pagina 3 di 12”?',
        answer:
          'Fai clic in un punto, poi su “Pagina X di Y”. Vedrai {page} e {pages}, che su ogni pagina diventano i numeri giusti. Le parole intorno si possono cambiare.',
      },
      {
        question: 'In che lingua è la data?',
        answer:
          'In italiano, o in quella che scegli in “Lingua della data e del totale delle pagine”. Puoi anche scrivere la data a mano.',
      },
      {
        question: "E se il PDF ha già un'intestazione?",
        answer:
          'Quella vecchia resta e la tua si aggiunge sopra. Se si sovrappongono, cambia la distanza dal bordo.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Il testo viene aggiunto sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      "Un testo lungo resta su una riga e può finire sopra quello accanto. Lo vedi nell'anteprima.",
      'Se il documento si legge da destra a sinistra, i due lati si scambiano.',
      'Il testo va su tutte le pagine. Per escludere la copertina, prima separala e poi uniscila di nuovo.',
    ],
  },
  name: 'Intestazione e piè di pagina',
  summary: 'Aggiungi un titolo, il numero di pagina o la data a ogni pagina.',
  keywords: [
    'in alto',
    'in basso',
    'data',
    'titolo',
    'carta intestata',
    'inserire intestazione pdf',
  ],
  labels: {
    start: 'Aggiungi intestazione e piè di pagina',
    working: 'Aggiunta di intestazione e piè di pagina…',
    done: 'Il tuo PDF è pronto',
    options: {
      direction: {
        label: 'Direzione del documento',
        choices: { ltr: 'Da sinistra a destra', rtl: 'Da destra a sinistra' },
      },
      language: {
        label: 'Lingua della data e del totale delle pagine',
        choices: languageChoices,
      },
      headerStart: { label: 'Intestazione, inizio' },
      headerCenter: { label: 'Intestazione, centro' },
      headerEnd: { label: 'Intestazione, fine' },
      footerStart: { label: 'Piè di pagina, inizio' },
      footerCenter: { label: 'Piè di pagina, centro' },
      footerEnd: { label: 'Piè di pagina, fine' },
      digits: { label: 'Cifre', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distanza dal bordo in mm' },
      size: { label: 'Dimensione del carattere in punti' },
      bold: { label: 'Grassetto' },
    },
  },
  variants: {},
};
