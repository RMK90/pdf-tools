import type { LocalContent } from '../types.ts';

export const split: LocalContent = {
  page: {
    title: 'Dividere PDF online gratis - separare le pagine',
    description:
      'Dividi un PDF in più file o in pagine singole: fai clic tra due pagine per tagliare, o fissa un limite di dimensione. Gratis e senza registrazione.',
    h1: 'Dividere un PDF',
    intro:
      'Puoi separare un PDF in più file, o dividere il PDF in pagine singole. Fai clic tra due pagine per tagliare lì, oppure dividi ogni tot pagine, per dimensione o ai segnalibri. Non viene caricato nulla.',
    howTo: [
      'Fai clic tra due pagine per tagliare lì, o scegli un altro modo.',
      'Fai clic su “Escludi” accanto ai file che non ti servono.',
      'Fai clic su Dividi PDF e scarica i file, o un unico ZIP.',
    ],
    faq: [
      {
        question: "Come divido un PDF in file abbastanza piccoli per un'email?",
        answer:
          'Scegli “Per dimensione del file” e scrivi un massimo, per esempio 10 MB. Ogni file riceve tutte le pagine che ci stanno, in ordine.',
      },
      {
        question: 'Posso mettere pagine sparse in uno stesso file?',
        answer:
          "Sì. Scegli “Scegli le pagine di ogni file” e fai clic sulle pagine, oppure scrivile: 1-3, 8. Lì puoi anche cambiare l'ordine dei file.",
      },
      {
        question: 'Posso dividere per capitoli?',
        answer:
          'Sì, se il PDF ha i segnalibri. “Ai segnalibri” taglia a ogni segnalibro principale, e poi puoi aggiungere o togliere tagli.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer:
          'No. Viene diviso sul tuo dispositivo, e una volta aperto il file funziona anche senza connessione.',
      },
    ],
    goodToKnow: [
      'I link e i segnalibri verso pagine finite in un altro file vengono tolti. Commenti e campi modulo restano con la loro pagina.',
      'Quando scegli le pagine di ogni file, Maiusc+clic aggiunge un intervallo e Ctrl+clic (Cmd+clic su un Mac) inizia un nuovo file.',
      'Una pagina che da sola supera il limite ha un file tutto suo. Se è troppo grande, prima comprimi il PDF.',
      'Se il PDF richiede una password, ogni nuovo file la mantiene.',
      'Funziona bene fino a circa 200 MB e 4000 pagine su un computer, o 60 MB su un telefono.',
    ],
  },
  name: 'Dividere PDF',
  summary: 'Taglia un PDF in più file o in pagine singole.',
  keywords: [
    'separare pdf',
    'tagliare',
    'spezzare',
    'più file',
    'capitoli',
    'per dimensione',
    'dividi',
    'dividere pdf in pagine singole',
  ],
  labels: {
    start: 'Dividi PDF',
    working: 'Divisione in corso…',
    done: 'I tuoi PDF sono pronti',
    options: {},
  },
  variants: {},
};
