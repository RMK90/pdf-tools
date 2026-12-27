import type { LocalContent } from '../types.ts';

export const flatten: LocalContent = {
  page: {
    title: 'Appiattire PDF online gratis - bloccare i campi modulo',
    description:
      'Appiattisci un PDF: campi modulo e commenti diventano parte della pagina. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Appiattire un PDF',
    intro:
      'Rendi campi modulo, commenti e disegni una parte fissa della pagina. Il PDF si vede e si stampa uguale ovunque. Non viene caricato nulla.',
    howTo: ['Scegli campi modulo, commenti o entrambi.', 'Fai clic su Appiattisci PDF e scarica.'],
    faq: [
      {
        question: 'Qual è il significato di appiattire un PDF?',
        answer:
          'Campi modulo, commenti e timbri stanno sopra la pagina. Appiattire li disegna al suo interno. Si vedono uguali, ma non si possono più compilare, spostare o eliminare con un clic.',
      },
      {
        question: 'Posso tornare indietro?',
        answer:
          "No. Conserva l'originale se in futuro potresti voler cambiare il modulo o i commenti.",
      },
      {
        question: 'Così nessuno può più modificare il PDF?',
        answer:
          'Non proprio. Evita le modifiche per sbaglio, ma con un editor di PDF si può ancora cambiare la pagina.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Viene appiattito sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      "Il testo dentro una nota chiusa va perso, e resta solo l'icona. Evidenziazioni, disegni, timbri e riquadri di testo restano come li vedi.",
      'Link, segnalibri e testo selezionabile restano. Le pagine non diventano immagini.',
      'Le stampanti e i lettori più vecchi a volte tralasciano le risposte di un modulo. Appiattendo lo eviti.',
      'Una firma digitale perde la validità, perché il file cambia. Prima appiattisci, poi firma.',
      "Per nascondere dati per sempre, oscurali. Appiattire non toglie ciò che c'è sotto.",
    ],
  },
  name: 'Appiattire PDF',
  summary: 'Rendi definitivi campi modulo e commenti.',
  keywords: [
    'bloccare campi',
    'rendere definitivo',
    'commenti',
    'annotazioni',
    'stampare',
    'appiattisci',
    'appiattire pdf significato',
  ],
  labels: {
    start: 'Appiattisci PDF',
    working: 'Appiattimento in corso…',
    done: 'Il tuo PDF è pronto',
    options: {
      what: {
        label: 'Che cosa appiattire',
        choices: {
          both: 'Campi modulo e commenti',
          forms: 'Solo i campi modulo',
          comments: 'Solo commenti e disegni',
        },
      },
    },
  },
  variants: {},
};
