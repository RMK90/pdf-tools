import type { LocalContent } from '../types.ts';

export const extractPages: LocalContent = {
  page: {
    title: 'Estrarre pagine da PDF online gratis',
    description:
      'Estrai le pagine che vuoi da un PDF in un nuovo PDF, o salva ogni pagina in un file a parte. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Estrarre pagine da un PDF',
    intro:
      'Metti le pagine che ti servono in un nuovo PDF, o in un file per ogni pagina. Il tuo originale non cambia e non viene caricato nulla.',
    howTo: [
      'Fai clic sulle pagine che vuoi, oppure scrivile: 1-3, 5.',
      'Attiva “Un file per pagina” se le vuoi separate.',
      'Fai clic su Estrai pagine e scarica.',
    ],
    faq: [
      {
        question: 'Posso salvare ogni pagina in un file separato?',
        answer:
          'Sì. Seleziona le pagine, o tutte, e attiva “Un file per pagina”. Le scarichi una per una o in uno ZIP, con il numero di pagina in ogni nome.',
      },
      {
        question: 'Le pagine perdono qualità?',
        answer:
          'No. Vengono copiate esattamente: il testo si può ancora selezionare, e immagini e formato della pagina non cambiano.',
      },
      {
        question: 'Come tengo tutto tranne qualche pagina?',
        answer: 'Usa “Eliminare pagine da un PDF”. Salva il file senza le pagine che segni.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer:
          'No. Le pagine vengono copiate sul tuo dispositivo, e una volta aperto il file funziona anche senza connessione.',
      },
    ],
    goodToKnow: [
      'Le pagine escono nel loro ordine originale. Per cambiarlo, riordina il nuovo file.',
      'Passano nel nuovo file i commenti, i campi modulo, e i segnalibri e i link tra le pagine scelte. Titolo e autore no.',
      'Se il PDF richiede una password, il nuovo file la mantiene. I limiti su stampa e copia non passano.',
      'Funziona bene fino a circa 200 MB e 4000 pagine su un computer, o 60 MB su un telefono.',
    ],
  },
  name: 'Estrarre pagine',
  summary: 'Salva le pagine che scegli in un nuovo PDF.',
  keywords: [
    'estrai',
    'prendere pagine',
    'tenere pagine',
    'salvare pagine',
    'selezionare pagine',
    'estrarre pagine da pdf',
  ],
  labels: {
    start: 'Estrai pagine',
    working: 'Estrazione in corso…',
    done: 'Le tue pagine sono pronte',
    options: { separate: { label: 'Un file per pagina' } },
  },
  variants: {},
};
