import type { LocalContent } from '../types.ts';

export const deletePages: LocalContent = {
  page: {
    title: 'Eliminare pagine da PDF online gratis',
    description:
      'Elimina le pagine che non servono da un PDF e salva il resto in un nuovo file. Fai clic sulle pagine o scrivi i loro numeri. Gratis e senza registrazione.',
    h1: 'Eliminare pagine da un PDF',
    intro:
      'Fai clic sulle pagine di troppo e ricevi un nuovo file senza di loro. Il tuo originale non cambia e non viene caricato nulla.',
    howTo: [
      'Fai clic sulle pagine da eliminare, oppure scrivile: 2, 4-6.',
      'Fai clic su Elimina pagine e scarica.',
    ],
    faq: [
      {
        question: 'Si possono recuperare le pagine eliminate?',
        answer:
          'Dal nuovo file no: vengono tolte, non nascoste. Il tuo originale le ha ancora, quindi conservalo se potrebbero servirti.',
      },
      {
        question: 'Come elimino le pagine vuote?',
        answer:
          'Fai clic su ognuna. Non vengono cercate in automatico, perché una pagina che sembra vuota può contenere un timbro o una nota.',
      },
      {
        question: 'I numeri stampati sulle pagine cambiano?',
        answer:
          'No. Un numero stampato fa parte della pagina, quindi resta un salto dove hai tolto delle pagine.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer:
          'No. Le pagine vengono tolte sul tuo dispositivo, e una volta aperto il file funziona anche senza connessione.',
      },
    ],
    goodToKnow: [
      'I segnalibri e i link che portano a una pagina eliminata vengono tolti con lei.',
      'Deve restare almeno una pagina.',
      'Se il PDF richiede una password, il nuovo file la mantiene. I limiti su stampa e copia non passano.',
      'Funziona bene fino a circa 200 MB e 4000 pagine su un computer, o 60 MB su un telefono.',
    ],
  },
  name: 'Eliminare pagine',
  summary: 'Togli le pagine che non ti servono.',
  keywords: ['togliere', 'cancellare', 'rimuovere', 'elimina', 'cancellare pagine pdf'],
  labels: {
    start: 'Elimina pagine',
    working: 'Eliminazione delle pagine…',
    done: 'Il tuo PDF è pronto',
    options: {},
  },
  variants: {},
};
