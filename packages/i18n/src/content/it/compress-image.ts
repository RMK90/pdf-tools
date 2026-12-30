import type { LocalContent } from '../types.ts';

export const compressImage: LocalContent = {
  page: {
    title: 'Comprimere immagine online gratis - ridurre JPG e PNG',
    description:
      'Comprimi immagini senza cambiarne larghezza e altezza. Scegli una qualità e confronta prima e dopo. Gratis e senza caricare nulla.',
    h1: "Comprimere un'immagine",
    intro:
      "Riduci le tue foto per un'email o un sito web. La qualità la scegli tu, e larghezza e altezza non cambiano.",
    howTo: [
      'Aggiungi una o più immagini.',
      'Scegli una qualità. Bilanciata è un buon inizio.',
      'Fai clic su Comprimi immagini, confronta e scarica.',
    ],
    faq: [
      {
        question: 'Quale qualità scelgo?',
        answer:
          'Inizia con Bilanciata e guarda visi, testo e cieli uniformi. Se vedi dei segni, scegli “Qualità migliore”. “File più piccolo” va bene per anteprime e messaggi.',
      },
      {
        question: "Come riduco la dimensione di un'immagine in KB?",
        answer:
          "Usa “Ridimensionare un'immagine”. Lì scrivi il limite e ottieni la migliore qualità possibile.",
      },
      {
        question: 'Perché la mia immagine non è diventata più piccola?',
        answer:
          'Forse era già compressa. Se la nuova versione non è più piccola, riavrai il tuo originale.',
      },
      {
        question: 'Le mie immagini vengono caricate su un server?',
        answer: 'No. Vengono compresse sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Il JPG perde qualche dettaglio fine. Il PNG si riduce a 256 colori e mantiene la trasparenza. Se ne ha di meno, non perde nulla.',
      'WebP resta WebP. Gli altri formati diventano JPG.',
      "Posizione, data e dati della fotocamera vengono tolti, a meno che tu non riceva l'originale.",
      "Non comprimere due volte un JPG. Parti dall'originale con una qualità più bassa.",
      "Per stampare, scegli “Qualità migliore” o invia l'originale.",
    ],
  },
  name: 'Comprimere immagini',
  summary: 'Riduci la dimensione dei tuoi file JPG e PNG.',
  keywords: [
    'comprimere immagine',
    'comprimi',
    'comprimere jpg',
    'comprimere png',
    'ridurre foto',
    'peso',
    'qualità',
    'webp',
  ],
  labels: {
    start: 'Comprimi immagini',
    working: 'Compressione in corso…',
    done: 'Le tue immagini sono pronte',
    options: {
      quality: {
        label: 'Qualità',
        choices: { high: 'Qualità migliore', medium: 'Bilanciata', low: 'File più piccolo' },
        hints: {
          high: "Si distingue a stento dall'originale.",
          medium: 'Per siti web ed email.',
          low: 'Si possono notare dei segni. Per anteprime e messaggi.',
        },
      },
    },
  },
  variants: {},
};
