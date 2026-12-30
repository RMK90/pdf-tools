import type { LocalContent } from '../types.ts';

export const repair: LocalContent = {
  page: {
    title: 'Riparare PDF danneggiato online gratis',
    description:
      'Ripara un PDF danneggiato o che non si apre, e scopri quali pagine sono state recuperate. Gratis, nel tuo browser e senza caricare nulla.',
    h1: 'Riparare un PDF',
    intro:
      'Recupera ciò che si può ancora leggere di un PDF che non si apre. Le pagine vengono salvate in un nuovo file, e vedi che cosa manca.',
    howTo: [
      'Fai clic su Ripara PDF.',
      'Controlla quali pagine sono state recuperate e se alcune sono vuote.',
      'Scarica il nuovo file, e per ora conserva quello danneggiato.',
    ],
    faq: [
      {
        question: 'Quali danni si possono riparare?',
        answer:
          "Quelli della struttura: manca l'indice delle pagine o l'inizio, o ci sono dati estranei davanti. Per riparare un file PDF corrotto così, la struttura si ricostruisce dalle pagine trovate.",
      },
      {
        question: 'Perché non è stato recuperato nulla?',
        answer:
          "Forse il download si è interrotto. Molti PDF tengono l'elenco delle pagine proprio alla fine, e senza quello nessun programma può aiutare. Scarica di nuovo il file.",
      },
      {
        question: 'Si può sempre riparare un PDF che non si apre?',
        answer:
          'No, e non sempre è danneggiato. Forse chiede una password, o è un altro tipo di file con il nome .pdf. Lo vedrai qui. Se non si trovano danni, prova un altro programma.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Viene riparato sul tuo dispositivo, e il tuo originale non cambia.',
      },
    ],
    goodToKnow: [
      'Le pagine vuote e quelle con immagini illeggibili sono elencate per numero.',
      'Non tutti i danni si possono rilevare, come una riga mancante o colori sbagliati. Guarda le pagine prima di fidarti del file.',
      'Un file riparato mantiene la password. Se si sono persi i dati della cifratura, non basta nemmeno la password giusta.',
    ],
  },
  name: 'Riparare PDF',
  summary: 'Recupera le pagine di un PDF danneggiato.',
  keywords: [
    'aggiustare',
    'corrotto',
    'danneggiato',
    'rotto',
    'ripara',
    'riparare pdf che non si apre',
    'riparare file pdf corrotto',
  ],
  labels: {
    start: 'Ripara PDF',
    working: 'Riparazione in corso…',
    done: 'Il tuo PDF è stato controllato',
    options: {},
  },
  variants: {},
};
