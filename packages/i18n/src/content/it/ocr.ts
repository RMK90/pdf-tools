import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF gratis online - da PDF scansionato a testo',
    description:
      'Trasforma un PDF scansionato in un PDF con testo da cercare e copiare, o ricava il testo dalle immagini. Gratis e senza registrazione.',
    h1: 'Riconoscere il testo di un PDF scansionato',
    intro:
      "Ricevi una copia del tuo PDF con testo da cercare, selezionare e copiare. L'aspetto delle pagine non cambia. Puoi anche trasformare il PDF scansionato in testo semplice, o passare da un'immagine al testo. Non viene caricato nulla.",
    howTo: [
      'Scegli un PDF scansionato, o immagini delle sue pagine.',
      'Aspetta. La lettura parte da sola.',
      'Scarica il PDF, o copia il testo.',
    ],
    faq: [
      {
        question: 'Che cosa non può leggere?',
        answer:
          "Testo scritto a mano, stampe antiche e foto scadenti: scure, sfocate o storte. L'arabo con tutte le vocali si legge peggio, e le vocali sono spesso sbagliate. Controlla sempre nomi e numeri.",
      },
      {
        question: 'Posso modificare il PDF dopo?',
        answer:
          "No. La pagina resta un'immagine, con sopra un testo invisibile da cercare e copiare. Per cambiare le parole, copiale in un programma di testo.",
        next: { text: 'Per modificare il testo in Word, usa {page}.', tool: 'pdf-to-word/scan' },
      },
      {
        question: 'Quali lingue legge?',
        answer:
          'Italiano, inglese, arabo, spagnolo, portoghese, francese e tedesco. Se le tue pagine ne contengono due, scegli la seconda prima di scegliere il file.',
      },
      {
        question: "C'è un limite di pagine?",
        answer:
          'No, e nemmeno di file al giorno. Un file può avere fino a 500 MB. I file lunghi richiedono tempo, soprattutto sul telefono.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Viene letto sul tuo dispositivo. Arriva solo la lingua, e prima del tuo file.',
      },
    ],
    goodToKnow: [
      'Le pagine che hanno già del testo restano come sono.',
      'Più immagini formano un solo PDF, con una pagina per ognuna.',
      'Una pagina coricata non si può leggere. Ruotala prima con “Ruotare pagine”.',
      'Puoi fermarti quando vuoi e tenere le pagine già lette.',
      'La firma digitale viene tolta, perché la copia non è più il file firmato.',
    ],
  },
  name: 'PDF con testo (OCR)',
  summary: 'Legge il testo delle scansioni, per cercarlo e copiarlo.',
  keywords: [
    'ocr',
    'pdf scansionato in testo',
    'da immagine a testo',
    'riconoscimento testo',
    'pdf ricercabile',
    'scanner',
  ],
  labels: {
    start: 'Leggi il testo',
    working: 'Lettura del testo…',
    done: 'Il tuo PDF con testo',
    options: {},
    says: {
      language: 'Lingua delle pagine: {language} ({size})',
      languageWith:
        'Lingua delle pagine: {language} ({size}), con {helper} ({helperSize}) per numeri e lettere latine',
      loading: 'Caricamento…',
      ready: 'Pronta',
      failed: 'Non è arrivata.',
      retry: 'Riprova',
      second: 'Seconda lingua',
      none: 'Nessuna',
      choice: '{language} ({size})',
      hint: "Solo per pagine in due lingue. Le altre si leggono un po' peggio con questa.",
      digits: 'Le cifre da ٠ a ٩ vengono spesso lette male. Controlla ogni numero.',
      waiting: 'La lingua sta ancora arrivando. Il tuo file viene letto appena è pronta.',
      lost: 'La lingua non è arrivata, quindi il tuo file non è ancora stato letto. Controlla la connessione.',
      firstOnly:
        'È stato preso solo il primo file. Più immagini vanno insieme, ma i PDF uno alla volta.',
      read: '{done} pagine lette su {total}',
      stop: 'Ferma e tieni queste pagine',
      added: plural(
        'Ora puoi cercare e copiare il testo di {count} pagina.',
        'Ora puoi cercare e copiare il testo di {count} pagine.',
      ),
      unread: plural(
        'La pagina {pages} era difficile da leggere. Può mancare molto testo.',
        'Le pagine {pages} erano difficili da leggere. Può mancare molto testo.',
      ),
      hadText: plural(
        "La pagina {pages} aveva già del testo ed è rimasta com'era.",
        "Le pagine {pages} avevano già del testo e sono rimaste com'erano.",
      ),
      withoutWords: plural(
        'Nessun testo trovato a pagina {pages}.',
        'Nessun testo trovato alle pagine {pages}.',
      ),
      notReached: plural(
        'La pagina {pages} non è stata letta, perché hai fermato la lettura.',
        'Le pagine {pages} non sono state lette, perché hai fermato la lettura.',
      ),
      check: 'Controlla il testo prima di usarlo, soprattutto nomi e numeri.',
      save: 'Salva come TXT',
      hasTextTitle: 'Questo file ha già del testo',
      hasText: "Ogni pagina ha testo da cercare e copiare: non c'era nulla da leggere.",
      noWordsTitle: 'Nessun testo trovato',
      noWords:
        "Non sono state trovate parole leggibili. Non c'è una copia, perché non avrebbe nulla di nuovo.",
      otherLetters:
        "Le pagine potrebbero essere in un'altra lingua. Aggiungila come seconda lingua, poi scegli di nuovo il file. Non c'è una copia, perché non avrebbe nulla di nuovo.",
      turned:
        "Una pagina sembra coricata o capovolta. Ruotala con “Ruotare pagine”, poi scegli di nuovo il file. Non c'è una copia, perché non avrebbe nulla di nuovo.",
      addLanguage: 'Aggiungi una lingua',
      refusedTitle: 'Il PDF non ha superato il controllo',
      refused:
        "La copia non sarebbe stata come il tuo file, quindi non la ricevi. L'originale non è cambiato. Puoi comunque prendere il testo.",
      refusedAt:
        "La copia non è riuscita a pagina {page}, quindi non la ricevi. L'originale non è cambiato. Puoi comunque prendere il testo.",
    },
  },
  variants: {},
};
