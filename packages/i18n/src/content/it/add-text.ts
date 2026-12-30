import type { LocalContent } from '../types.ts';

export const addText: LocalContent = {
  page: {
    title: 'Scrivere su PDF online gratis - aggiungere testo',
    description:
      'Scrivi su un PDF online per aggiungere testo, spunte e date a qualsiasi pagina. Scegli dimensione e colore. Gratis e senza caricare il tuo file.',
    h1: 'Scrivere su un PDF',
    intro:
      'Fai clic dove vuoi scrivere, e aggiungi anche spunte o la data. Il testo già presente nel file non si può modificare.',
    howTo: [
      'Scegli testo, un segno o la data, poi fai clic sulla pagina.',
      'Scrivi. Trascina per spostare, e scegli dimensione e colore.',
      'Fai clic su Salva le modifiche e scarica.',
    ],
    faq: [
      {
        question: 'Posso modificare il testo già presente nel PDF?',
        answer:
          'No, puoi solo aggiungere. Per correggere una parola, cambiala nel documento originale ed esporta un nuovo PDF.',
      },
      {
        question: "Lo sfondo bianco elimina ciò che c'è sotto?",
        answer:
          'No, lo copre soltanto. Il testo sotto si può ancora copiare, quindi non usarlo per dati privati. “Oscurare un PDF” li toglie davvero.',
      },
      {
        question: 'Come compilo un PDF senza campi modulo?',
        answer:
          'Fai clic su una riga e scrivi la risposta, e usa la spunta o la croce per le caselle. Se il modulo ha campi veri, si fa prima con “Compilare un modulo PDF”.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer:
          'No. Il testo viene aggiunto sul tuo dispositivo. Chiudendo la pagina sparisce, quindi prima salva.',
      },
    ],
    goodToKnow: [
      "C'è il grassetto, ma non il corsivo. Le lettere accentate funzionano.",
      'Il testo aggiunto si può selezionare e cercare.',
      'Fino a 500 elementi per file e 1000 caratteri per riquadro di testo.',
    ],
  },
  name: 'Aggiungere testo',
  summary: 'Aggiungi testo, spunte e date a un PDF.',
  keywords: [
    'scrivere su pdf',
    'scrivere su un pdf',
    'aggiungere testo a pdf',
    'inserire testo',
    'casella di testo',
    'spunta',
    'crocetta',
    'data',
  ],
  labels: {
    start: 'Salva le modifiche',
    working: 'Salvataggio…',
    done: 'Il tuo PDF è pronto',
    options: {},
  },
  variants: {},
};
