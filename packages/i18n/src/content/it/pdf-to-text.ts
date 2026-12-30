import type { LocalContent } from '../types.ts';

export const pdfToText: LocalContent = {
  page: {
    title: 'Convertire PDF in testo gratis - estrarre il testo',
    description:
      'Estrai il testo da un PDF, poi copialo o salvalo in un file TXT. Gratis, senza registrazione, e il tuo file non viene caricato.',
    h1: 'Convertire un PDF in testo',
    intro:
      "Copia tutte le parole del file, o salvale come testo semplice. L'impaginazione, le immagini e i caratteri tipografici non sono inclusi.",
    howTo: [
      "Fai clic su Estrai testo e controlla l'inizio.",
      'Copia tutto, o scarica il file .txt.',
    ],
    faq: [
      {
        question: 'Perché dal mio PDF scansionato non viene estratto nessun testo?',
        answer:
          'Una scansione è la foto di una pagina: mostra lettere, ma il file non ne contiene. Qui il testo nelle immagini non viene letto, e vedrai quali pagine non hanno testo.',
        next: { text: 'Per leggere il testo di una scansione: {page}', tool: 'ocr' },
      },
      {
        question: 'Le lettere accentate restano corrette?',
        answer:
          'Di solito sì. Alcuni PDF non identificano tutti i loro caratteri. In quel caso vedi un avviso, e al loro posto un quadratino o un punto interrogativo.',
      },
      {
        question: 'Che cosa succede a tabelle e colonne quando si trasforma un PDF in testo?',
        answer:
          "Le colonne vengono una dopo l'altra. Ogni riga di una tabella diventa una riga con tabulazioni tra le celle, così le tabelle semplici si incollano in un foglio di calcolo.",
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Il testo viene letto sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Note a margine e celle unite possono contenere errori. Controlla nomi, date e importi.',
      "Le righe restano come sulla pagina, con una riga vuota tra una pagina e l'altra.",
      'Il file viene salvato in UTF-8. Se al posto degli accenti vedi caratteri strani, scegli UTF-8 quando lo apri.',
      "Un file di testo non contiene immagini, caratteri tipografici o colori. Conserva il PDF per l'impaginazione.",
    ],
  },
  name: 'PDF in testo',
  summary: 'Copia il testo di un PDF o salvalo in un file TXT.',
  keywords: [
    'pdf in txt',
    'estrarre testo',
    'copiare testo da pdf',
    'testo semplice',
    'parole',
    'trasforma pdf in testo',
  ],
  labels: {
    start: 'Estrai testo',
    working: 'Estrazione in corso…',
    done: 'Testo estratto',
    options: {},
  },
  variants: {},
};
