import type { LocalContent } from '../types.ts';

export const merge: LocalContent = {
  page: {
    title: 'Unire PDF online gratis - in un unico file',
    description:
      "Unisci più file PDF in uno solo, nell'ordine che vuoi. Gratis, senza registrazione e senza caricare nulla: tutto avviene nel tuo browser.",
    h1: 'Unire file PDF',
    intro:
      "Qui puoi unire PDF senza registrazione, in un solo file e nell'ordine che vuoi. Tutto avviene nel tuo browser, quindi non viene caricato nulla.",
    howTo: [
      'Aggiungi i tuoi PDF.',
      "Trascinali nell'ordine che vuoi.",
      'Fai clic su Unisci PDF e scarica.',
    ],
    faq: [
      {
        question: "C'è un limite al numero o alla dimensione dei file?",
        answer:
          'Al numero di file, no. La dimensione dipende dal dispositivo: circa 200 MB in tutto su un computer, 60 MB su un telefono.',
      },
      {
        question: 'I miei file vengono caricati su un server?',
        answer:
          'No. Vengono uniti sul tuo dispositivo, e una volta aperta la pagina funziona anche senza connessione.',
      },
      {
        question: 'Posso unire PDF protetti da password?',
        answer: 'Sì, se conosci la password. Il file unito ne è privo.',
      },
      {
        question: 'Segnalibri, link e campi modulo restano?',
        answer:
          'Sì, insieme ai commenti e al formato delle pagine. Le firme digitali no: firma di nuovo dopo aver unito i file.',
      },
    ],
    goodToKnow: [
      'Gli allegati e le proprietà del documento (titolo, autore) non passano nel nuovo file.',
      'Se due file hanno un campo modulo con lo stesso nome, il secondo viene rinominato, così entrambi mantengono il loro valore.',
      "Un file che si apre senza password viene unito così com'è, anche se la stampa o la copia erano limitate.",
      'Non si possono aggiungere file che insieme superano i 500 MB.',
    ],
  },
  name: 'Unire PDF',
  summary: 'Riunisci più PDF in un solo file.',
  keywords: [
    'combinare',
    'fondere',
    'mettere insieme',
    'accorpare',
    'unisci',
    'un solo file',
    'unico file',
    'unire pdf senza registrazione',
  ],
  labels: {
    start: 'Unisci PDF',
    working: 'Unione in corso…',
    done: 'Il tuo PDF è pronto',
    options: {},
  },
  variants: {},
};
