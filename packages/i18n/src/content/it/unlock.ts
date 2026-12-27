import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Rimuovere password da PDF gratis - sbloccare PDF',
    description:
      'Togli da un PDF una password che conosci, e i limiti su stampa, copia e modifica. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Rimuovere la password da un PDF',
    intro:
      'Per sbloccare un PDF protetto ti serve la sua password. Ricevi una copia che si apre senza, e che puoi modificare, stampare e copiare. Non viene caricato nulla.',
    howTo: ['Scrivi la password, se il file la chiede.', 'Fai clic su Sblocca PDF e scarica.'],
    faq: [
      {
        question: 'Posso togliere la password se non la conosco?',
        answer:
          'No. Qui le password non si indovinano e non si forzano. Se il file si apre senza, si tolgono solo i limiti su stampa, copia e modifica.',
      },
      {
        question: 'Il mio PDF si apre, ma non posso stampare o copiare. Serve?',
        answer:
          'Sì. Il file ha dei limiti, ma nessuna password per aprirlo, quindi non devi scrivere nulla. La tua copia non ha limiti.',
      },
      {
        question: 'Ho il diritto di sbloccare un PDF?',
        answer:
          'Sì, se è tuo o hai il permesso. Valgono comunque la legge e gli accordi che riguardano il documento.',
      },
      {
        question: 'Il file o la password vengono caricati su un server?',
        answer: 'No. Il file viene sbloccato sul tuo dispositivo, e la password non lo lascia mai.',
      },
    ],
    goodToKnow: [
      'Pagine, testo, segnalibri, link, commenti e campi modulo restano come sono.',
      'Una firma digitale non è più valida nella copia sbloccata.',
      'Se il file non aveva né password né limiti, lo riavrai uguale.',
      'Hai dimenticato la password? Chiedila a chi ti ha inviato il file. Dal PDF non si può ricavare.',
    ],
  },
  name: 'Sbloccare PDF',
  summary: 'Togli una password che conosci, e i limiti di stampa.',
  keywords: [
    'decifrare',
    'aprire',
    'rimuovere password',
    'togliere password',
    'sblocca',
    'sproteggere',
    'sbloccare pdf protetto',
  ],
  labels: {
    start: 'Sblocca PDF',
    working: 'Sblocco in corso…',
    done: 'Il tuo PDF è pronto',
    options: {},
  },
  variants: {},
};
