import type { LocalContent } from '../types.ts';

export const protect: LocalContent = {
  page: {
    title: 'Proteggere PDF con password gratis online',
    description:
      'Metti una password a un PDF, con cifratura AES-256, così si apre solo con quella. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Proteggere un PDF con password',
    intro:
      'Fai in modo che un PDF si apra solo con la tua password. Puoi anche limitare la stampa, la copia e le modifiche. Non viene caricato nulla.',
    howTo: [
      'Scrivi due volte una password.',
      'Scegli che cosa limitare, se vuoi.',
      'Fai clic su Proteggi PDF e scarica.',
    ],
    faq: [
      {
        question: 'Quanto è forte la protezione?',
        answer:
          "Il file viene cifrato con AES-256, l'opzione più forte che i PDF abbiano. Vale quanto la tua password, quindi usane una lunga e difficile da indovinare.",
      },
      {
        question: 'E se dimentico la password?',
        answer:
          "Nessuno potrà aprire il file, nemmeno noi. La password non viene salvata da nessuna parte, quindi conserva l'originale in un posto sicuro.",
      },
      {
        question: 'I limiti su stampa e copia funzionano davvero?',
        answer:
          'Solo nei programmi che li rispettano. Chi ha la password può trovarne uno che non lo fa, quindi affidati alla password.',
      },
      {
        question: 'Il file o la password vengono caricati su un server?',
        answer: 'No. Il file viene cifrato sul tuo dispositivo, e la password non lo lascia mai.',
      },
    ],
    goodToKnow: [
      'Per cambiare la password di un PDF protetto, aprilo qui con quella attuale e scegline una nuova.',
      'Una firma digitale perde la validità. Prima proteggi il file, poi firmalo.',
      'Una password può avere fino a 127 lettere e cifre. Con emoji e accenti alcuni programmi hanno problemi.',
      "Invia la password per un'altra via rispetto al file, per esempio con una chiamata o un messaggio.",
      'Se poi unisci o converti il file, la password può andare persa. Proteggilo per ultimo.',
    ],
  },
  name: 'Proteggere PDF',
  summary: 'Chiudi un PDF con una password.',
  keywords: [
    'bloccare',
    'cifrare',
    'crittografare',
    'password',
    'mettere password a un pdf',
    'sicuro',
    'AES',
    'proteggi',
    'proteggere pdf con password',
  ],
  labels: {
    start: 'Proteggi PDF',
    working: 'Cifratura in corso…',
    done: 'Il tuo PDF è pronto',
    options: {
      noPrinting: { label: 'Impedisci la stampa' },
      noCopying: { label: 'Impedisci la copia di testo e immagini' },
      noEditing: { label: 'Impedisci modifiche, commenti e compilazione' },
    },
  },
  variants: {},
};
