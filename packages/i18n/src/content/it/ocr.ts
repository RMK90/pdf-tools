import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF gratis online - da PDF scansionato a testo',
    description:
      "Rendi ricercabile un PDF scansionato per trovare e copiare il testo, o estrai il testo da un'immagine. Gratis e senza registrazione.",
    h1: 'Riconoscere il testo di un PDF scansionato',
    intro:
      "Ottieni una copia del tuo PDF con testo che puoi cercare, selezionare e copiare. L'aspetto delle pagine non cambia.",
    howTo: [
      'Scegli un PDF scansionato, o immagini delle sue pagine.',
      'La lettura inizia automaticamente.',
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
          "No. Ogni pagina resta un'immagine, con sopra un testo invisibile da cercare e copiare. Per cambiare le parole, copiale in un programma di testo.",
        next: { text: 'Per modificare il testo in Word, usa {page}.', tool: 'pdf-to-word/scan' },
      },
      {
        question: 'Quali lingue legge?',
        answer:
          'Italiano, inglese, arabo, spagnolo, portoghese, francese e tedesco. Se le tue pagine ne contengono due, scegli la seconda prima di scegliere il file.',
      },
      {
        question: 'Quante pagine di un PDF scansionato posso trasformare in testo?',
        answer:
          "Non c'è un limite, nemmeno di file al giorno. Un file può avere fino a 500 MB. I file lunghi richiedono tempo, soprattutto sul telefono.",
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer:
          'No. Viene letto sul tuo dispositivo. Si scaricano solo i dati della lingua, prima della scelta del file.',
      },
    ],
    goodToKnow: [
      'Le pagine che hanno già del testo non cambiano.',
      'Più immagini formano un solo PDF, con una pagina per ognuna.',
      'Una pagina girata di lato non si può leggere. Ruotala prima con “Ruotare pagine”.',
      'Puoi fermarti quando vuoi e tenere le pagine già lette.',
      'La firma digitale viene tolta, perché la copia non è più il file firmato.',
    ],
  },
  name: 'OCR PDF',
  summary: 'Rende ricercabile un PDF scansionato.',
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
      failed: 'Download non riuscito.',
      retry: 'Riprova',
      second: 'Seconda lingua',
      none: 'Nessuna',
      choice: '{language} ({size})',
      hint: "Solo per pagine in due lingue. Le altre si leggono un po' peggio con questa.",
      digits: 'Le cifre da ٠ a ٩ vengono spesso lette male. Controlla ogni numero.',
      waiting:
        'I dati della lingua si stanno ancora scaricando. Il tuo file verrà letto appena arrivano.',
      lost: 'I dati della lingua non sono stati scaricati, quindi il tuo file non è ancora stato letto. Controlla la connessione.',
      firstOnly:
        'È stato aggiunto solo il primo file. Puoi scegliere più immagini insieme, ma un solo PDF alla volta.',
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
        'La pagina {pages} aveva già del testo e non è cambiata.',
        'Le pagine {pages} avevano già del testo e non sono cambiate.',
      ),
      withoutWords: plural(
        'Nessun testo trovato a pagina {pages}.',
        'Nessun testo trovato alle pagine {pages}.',
      ),
      notReached: plural(
        'La pagina {pages} non è stata letta, perché hai fermato la lettura.',
        'Le pagine {pages} non sono state lette, perché hai fermato la lettura.',
      ),
      givenUp: plural(
        "Leggere la pagina {pages} richiederebbe troppo tempo, quindi è rimasta com'era. Una scansione più pulita può aiutare.",
        "Leggere le pagine {pages} richiederebbe troppo tempo, quindi sono rimaste com'erano. Una scansione più pulita può aiutare.",
      ),
      check: 'Controlla il testo prima di usarlo, soprattutto nomi e numeri.',
      save: 'Salva come TXT',
      hasTextTitle: 'Questo file ha già del testo',
      hasText: "Puoi già cercare e copiare il testo di ogni pagina: non c'era nulla da leggere.",
      noWordsTitle: 'Nessun testo trovato',
      noWords:
        "Non sono state trovate parole leggibili. Non c'è una copia da scaricare, perché non avrebbe nulla di nuovo.",
      otherLetters:
        "Le pagine potrebbero essere in un'altra lingua. Aggiungila come seconda lingua, poi scegli di nuovo il file. Non c'è una copia da scaricare, perché non avrebbe nulla di nuovo.",
      turned:
        "Una pagina sembra girata di lato o capovolta. Ruotala con “Ruotare pagine”, poi scegli di nuovo il file. Non c'è una copia da scaricare, perché non avrebbe nulla di nuovo.",
      addLanguage: 'Aggiungi una lingua',
      refusedTitle: 'Il PDF non ha superato il controllo',
      refused:
        "La copia sarebbe stata diversa dal tuo file, quindi non si può scaricare. L'originale non è cambiato. Puoi comunque copiare il testo.",
      refusedAt:
        "La copia non ha superato il controllo a pagina {page}, quindi non si può scaricare. L'originale non è cambiato. Puoi comunque copiare il testo.",
    },
  },
  variants: {},
};
