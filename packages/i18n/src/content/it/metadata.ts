import type { LocalContent } from '../types.ts';

export const metadata: LocalContent = {
  page: {
    title: 'Rimuovere o modificare metadati PDF gratis',
    description:
      'Togli i metadati da un PDF prima di condividerlo, o cambia titolo, autore, oggetto e parole chiave. Gratis e senza caricare nulla.',
    h1: 'Modificare o rimuovere i metadati di un PDF',
    intro:
      "Un PDF può rivelare chi l'ha creato, quando e con quale programma. Qui puoi visualizzare i metadati di un PDF, cambiarli o toglierli tutti. Non viene caricato nulla.",
    howTo: [
      'Cambia titolo, autore, oggetto o parole chiave, o scegli “Rimuovi tutto”.',
      'Fai clic su Salva le modifiche e scarica.',
    ],
    faq: [
      {
        question: 'Che cosa toglie “Rimuovi tutto”?',
        answer:
          'Titolo, autore, oggetto, parole chiave, date e il programma che ha creato il file. Spariscono anche i dati di fotocamere ed editor salvati con pagine e immagini.',
      },
      {
        question: 'Che cosa non viene tolto?',
        answer:
          'Ciò che sta sulle pagine: nomi nel testo, firme, commenti e i loro autori, campi modulo, segnalibri e allegati. Controllali prima di condividere il file.',
        next: {
          text: 'Per vedere commenti, allegati e testo nascosto, e toglierli: {page}',
          tool: 'inspect',
        },
      },
      {
        question: 'Perché un altro programma mostrava un altro titolo?',
        answer:
          'Alcuni file salvano il titolo in due punti, e i programmi non concordano su quale valga. Dopo aver salvato qui, resta solo quello che vedi.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Viene letto e modificato sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Le pagine hanno esattamente lo stesso aspetto di prima.',
      'Il nome del file non cambia: può contenere ancora un nome o una data, quindi se serve rinominalo.',
      "Una firma digitale perde la validità, e un file PDF/A perde l'indicazione PDF/A.",
      'Per nascondere i nomi scritti sulle pagine, usa “Oscurare un PDF”.',
      'Lascia vuoto un campo per togliere solo quel dato.',
    ],
  },
  name: 'Modificare metadati',
  summary: 'Cambia titolo e autore, o togli tutti i metadati.',
  keywords: [
    'proprietà',
    'autore',
    'titolo',
    'privacy',
    'dati nascosti',
    'rimuovere metadati pdf',
    'visualizzare metadati pdf',
  ],
  labels: {
    start: 'Salva le modifiche',
    working: 'Salvataggio…',
    done: 'Il tuo PDF è pronto',
    options: {
      what: {
        label: 'Che cosa fare',
        choices: { edit: 'Modifica i metadati', remove: 'Rimuovi tutto' },
      },
    },
  },
  variants: {},
};
