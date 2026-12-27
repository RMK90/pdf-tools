import type { LocalContent } from '../types.ts';

export const reorder: LocalContent = {
  page: {
    title: 'Ordinare pagine PDF online gratis - riordinare',
    description:
      'Ordina le pagine di un PDF trascinandole al loro posto, e intanto ruotale o eliminale. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Ordinare le pagine di un PDF',
    intro:
      'Per riordinare le pagine di un PDF basta trascinarle. Nello stesso passaggio puoi anche ruotarle ed eliminarle. Non viene caricato nulla.',
    howTo: [
      'Trascina le pagine dove vuoi. Su un telefono, prima tienile premute.',
      'Se serve, ruota o elimina delle pagine.',
      'Fai clic su Salva le modifiche e scarica.',
    ],
    faq: [
      {
        question: 'Come sposto più pagine insieme?',
        answer:
          'Selezionale e trascinane una: le altre la seguono in ordine. Su un computer, Maiusc+clic seleziona un intervallo e Ctrl+clic (Cmd+clic su un Mac) aggiunge singole pagine.',
      },
      {
        question: 'Posso annullare una modifica?',
        answer:
          "Sì. Annulla e Ripeti vanno un passo alla volta, e “Torna all'ordine originale” ti riporta all'inizio.",
      },
      {
        question: 'Posso riordinare le pagine con la tastiera?',
        answer:
          'Sì. Vai a una pagina con le frecce, poi tieni premuto Alt e usa una freccia per spostarla. R la ruota, Canc la segna da eliminare.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer:
          'No. Le pagine vengono riordinate sul tuo dispositivo, e una volta aperto il file funziona anche senza connessione.',
      },
    ],
    goodToKnow: [
      "I link e i segnalibri portano ancora alla pagina giusta. L'elenco dei segnalibri mantiene il suo ordine.",
      'Se il PDF richiede una password, il nuovo file la mantiene. I limiti su stampa e copia non passano.',
      'Funziona bene fino a circa 200 MB e 4000 pagine su un computer, o 60 MB su un telefono.',
    ],
  },
  name: 'Ordinare pagine',
  summary: 'Trascina le pagine in un nuovo ordine, ruotale o eliminale.',
  keywords: [
    'riordinare pagine pdf',
    'organizzare pdf',
    'spostare',
    'disporre',
    'ordine',
    'ordina',
    'cambiare ordine',
  ],
  labels: {
    start: 'Salva le modifiche',
    working: 'Salvataggio…',
    done: 'Il tuo PDF è pronto',
    options: {},
  },
  variants: {},
};
