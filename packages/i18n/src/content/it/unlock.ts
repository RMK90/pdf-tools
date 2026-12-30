import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Rimuovere password da PDF gratis - sbloccare PDF',
    description:
      'Rimuovi la password da un PDF, e anche i limiti su stampa, copia e modifica. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Rimuovere la password da un PDF',
    intro:
      'Ottieni una copia che si apre senza password. Vengono tolti anche i limiti su stampa, copia e modifica.',
    howTo: ['Scrivi la password, se il file la chiede.', 'Fai clic su Sblocca PDF e scarica.'],
    faq: [
      {
        question: 'Posso togliere la password se non la conosco?',
        answer:
          'No. Qui le password non si indovinano, e una dimenticata non si può ricavare. Se il file si apre senza, si tolgono i limiti su stampa, copia e modifica.',
      },
      {
        question: 'Come posso sbloccare un PDF protetto per modificarlo o stamparlo?',
        answer:
          'Fai clic su Sblocca PDF. Se il file si apre senza password, non devi scrivere nulla. La tua copia non ha limiti.',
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
      'Hai dimenticato la password? Chiedila a chi ti ha inviato il file.',
    ],
  },
  name: 'Sbloccare PDF',
  summary: 'Rimuovi la password da un PDF.',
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
