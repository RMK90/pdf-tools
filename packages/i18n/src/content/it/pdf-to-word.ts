import type { LocalContent } from '../types.ts';

export const pdfToWord: LocalContent = {
  page: {
    title: 'Da PDF a Word gratis - modificabile, senza registrazione',
    description:
      'Ricava da un PDF un documento Word da modificare, con titoli, elenchi, tabelle e immagini. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Convertire un PDF in Word modificabile',
    intro:
      'Passa da PDF a Word (.docx) e modifica il testo. Titoli, elenchi, tabelle e immagini vengono con te. Prima di iniziare vedi quali pagine hanno qualcosa che Word non può ricevere.',
    howTo: [
      'Scegli un PDF e guarda che cosa resterà fuori.',
      'Fai clic su Converti in Word.',
      'Confronta le pagine indicate e scarica il documento.',
    ],
    faq: [
      {
        question: 'Il documento Word sarà come il mio PDF?',
        answer:
          "Non del tutto. Ricevi testo da modificare: cambiano i caratteri, e righe e pagine vanno a capo in altri punti. Conserva il PDF se l'impaginazione conta.",
      },
      {
        question: 'Posso convertire un PDF scansionato?',
        answer:
          'Non direttamente. Una scansione è la foto di una pagina e non ha testo da modificare. Vedi quali pagine sono così prima di iniziare.',
      },
      {
        question: 'Che cosa succede alle tabelle?',
        answer:
          'Una tabella con linee attorno alle celle diventa una tabella di Word. Le altre diventano spesso righe con tabulazioni, e vedi su quali pagine.',
      },
      {
        question: 'Si può passare da PDF a Word gratis e senza registrazione?',
        answer:
          'Sì, nel browser e senza installare nulla. Per aprire il risultato serve un programma che legga i documenti .docx.',
      },
      {
        question: 'Il mio PDF viene caricato su un server?',
        answer:
          'No. Viene convertito sul tuo dispositivo, e funziona anche senza connessione dopo che lo hai aperto.',
      },
    ],
    goodToKnow: [
      'Intestazioni, piè di pagina e numeri di pagina restano fuori. Puoi rimetterli in Word.',
      'Link e commenti restano fuori. Le parole del link rimangono.',
      'I grafici disegnati con linee restano fuori. Passano solo le loro parole.',
      'Se il tuo PDF si apre con una password, il documento Word si apre senza.',
      'Il testo viene confrontato con il PDF, ma non il suo ordine. Controlla tu nomi, numeri e tabelle.',
    ],
  },
  name: 'PDF in Word',
  summary: 'Trasforma un PDF in un documento Word con testo da modificare.',
  keywords: [
    'pdf in docx',
    'da pdf a word',
    'convertire pdf in word',
    'da pdf a word gratis senza registrazione',
    'modificare pdf in word',
    'docx',
  ],
  labels: {
    start: 'Converti in Word',
    working: 'Conversione pagina per pagina…',
    done: 'Il tuo documento Word è pronto',
    options: {},
    says: {
      text: 'Ricevi testo da modificare. Cambiano i caratteri, e righe e pagine vanno a capo in altri punti.',
      looking: 'Ricerca di ciò che Word non può ricevere',
      found: 'Fuori dal documento Word',
      nothing: 'Non sono stati trovati scansioni, campi di moduli o lettere illeggibili.',
      scans: "Il testo nelle immagini. Resta un'immagine.",
      forms: 'I campi dei moduli e ciò che vi è stato scritto.',
      unreadable: 'Lettere che il PDF non identifica. Al loro posto trovi altri segni.',
      pages: { one: 'Pagina {pages}', many: 'Pagine {pages}', other: 'Pagine {pages}' },
      onlyScans: 'Queste pagine sono immagini. Non hanno ancora testo da modificare.',
      empty: "Non c'è testo su queste pagine.",
      readFirst: 'Per ricavare prima il testo dalle immagini, scegli lì di nuovo il file:',
      flattenFirst: 'Per tenere le risposte, rendile prima parte della pagina:',
      compared: 'Il testo del documento Word è stato confrontato con il PDF, pagina per pagina.',
      same: 'Nessuna pagina è diversa.',
      differs: 'Il testo è diverso dal PDF. Confronta queste pagine.',
      tables: 'Tabelle diventate righe con tabulazioni.',
      shown: 'La pagina che vedi qui è del tuo PDF.',
    },
  },
  variants: {},
};
