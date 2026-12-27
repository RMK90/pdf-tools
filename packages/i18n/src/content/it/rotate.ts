import type { LocalContent } from '../types.ts';

export const rotate: LocalContent = {
  page: {
    title: 'Ruotare PDF online gratis e salvarlo',
    description:
      'Ruota di 90°, 180° o 270° una pagina o tutto il PDF, e salvalo così per sempre. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Ruotare le pagine di un PDF',
    intro:
      'Qui puoi ruotare un PDF da orizzontale a verticale e salvarlo dritto, una pagina o tutte. La qualità non cambia e non viene caricato nulla.',
    howTo: [
      'Fai clic sul pulsante per ruotare di una pagina. Per ruotarne diverse, prima selezionale.',
      'Fai clic su Salva le modifiche e scarica.',
    ],
    faq: [
      {
        question: 'La rotazione viene salvata nel file?',
        answer:
          'Sì. Il PDF che scarichi si apre dritto ovunque. Ruotare una pagina in un lettore di PDF spesso cambia solo ciò che vedi sul tuo schermo.',
      },
      {
        question: 'Ruotando si perde qualità?',
        answer:
          "No. Cambia solo la direzione della pagina, quindi testo e immagini restano esattamente com'erano.",
      },
      {
        question: 'Posso raddrizzare una scansione storta?',
        answer:
          'No. Le pagine ruotano di 90° alla volta, quindi una pagina storta di qualche grado resta così.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer:
          'No. Le pagine vengono ruotate sul tuo dispositivo, e una volta aperto il file funziona anche senza connessione.',
      },
    ],
    goodToKnow: [
      'Se non selezioni nessuna pagina, “Ruota a sinistra” e “Ruota a destra” ruotano tutto il file.',
      'Se il PDF richiede una password, il nuovo file la mantiene. I limiti su stampa e copia non passano.',
      'Funziona bene fino a circa 200 MB e 4000 pagine su un computer, o 60 MB su un telefono.',
      'Le pagine mantengono il loro formato, quindi un PDF ruotato si stampa sulla stessa carta.',
    ],
  },
  name: 'Ruotare pagine',
  summary: 'Ruota una pagina o tutto il PDF, e salvalo.',
  keywords: [
    'girare',
    'ruota',
    'raddrizzare',
    'capovolto',
    'storto',
    'orientamento',
    'verticale',
    'orizzontale',
    'ruotare pdf da orizzontale a verticale',
  ],
  labels: {
    start: 'Salva le modifiche',
    working: 'Salvataggio…',
    done: 'Il tuo PDF è pronto',
    options: {},
  },
  variants: {},
};
