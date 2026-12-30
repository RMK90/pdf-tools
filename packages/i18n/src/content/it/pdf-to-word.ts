import type { LocalContent, Question } from '../types.ts';

/** Answers that are true with the layout and without it. */
const scanned: Question = {
  question: 'Posso convertire un PDF scansionato?',
  answer:
    'Non direttamente. Una scansione è la foto di una pagina e non ha testo da modificare. Vedi quali pagine sono così prima di iniziare.',
  next: { text: 'Se il tuo PDF è una scansione, usa {page}.', tool: 'pdf-to-word/scan' },
};
const further: Question = {
  question: 'Si può passare da PDF a Word gratis e senza registrazione?',
  answer:
    'Sì, nel browser e senza installare nulla. Per aprire il risultato serve un programma che legga i documenti .docx.',
};
const last: Question = {
  question: 'Il mio PDF viene caricato su un server?',
  answer:
    'No. Viene convertito sul tuo dispositivo, e funziona anche senza connessione dopo che lo hai aperto.',
};
const limits = [
  'Link e commenti restano fuori. Le parole del link rimangono.',
  'I grafici disegnati con linee restano fuori. Passano solo le loro parole.',
  'Se il tuo PDF si apre con una password, il documento Word si apre senza.',
  'Il testo viene confrontato con il PDF, ma non il suo ordine. Controlla tu nomi, numeri e tabelle.',
];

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
      scanned,
      {
        question: 'Che cosa succede alle tabelle?',
        answer:
          'Una tabella con linee attorno alle celle diventa una tabella di Word. Le altre diventano spesso righe con tabulazioni, e vedi su quali pagine.',
      },
      further,
      last,
    ],
    goodToKnow: [
      'Intestazioni, piè di pagina e numeri di pagina restano fuori. Puoi rimetterli in Word.',
      ...limits,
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
      flattenFirst: 'Per tenere le risposte, rendile prima parte della pagina:',
      compared: 'Il testo del documento Word è stato confrontato con il PDF, pagina per pagina.',
      same: 'Nessuna pagina è diversa.',
      sameBut: 'A parte ciò che è indicato sotto, nessuna pagina è diversa.',
      headers:
        'Righe che si ripetono in alto o in basso nelle pagine, come intestazioni e numeri di pagina.',
      margins: 'Testo inclinato o verticale, come una filigrana o una nota a margine.',
      differs: 'Il testo è diverso dal PDF. Confronta queste pagine.',
      tables: 'Tabelle diventate righe con tabulazioni.',
      shown: 'La pagina che vedi qui è del tuo PDF.',
    },
    more: {
      option: 'result',
      options: {
        result: {
          label: 'Nel documento Word',
          choices: { layout: "Mantieni l'impaginazione", text: 'Solo testo' },
          hints: {
            layout:
              'Caratteri, tabelle, immagini, intestazioni e piè di pagina restano al loro posto, e puoi modificare tutto.',
            text: 'Testo continuo con titoli, elenchi e tabelle, da riscrivere. Righe e pagine vanno a capo in altri punti.',
          },
        },
      },
      says: {
        layout:
          'I caratteri che il tuo computer non ha vengono sostituiti, e le modifiche lunghe spingono in basso ciò che segue.',
      },
      page: {
        description:
          "Ricava da un PDF un documento Word da modificare e mantieni l'impaginazione: tabelle, immagini, intestazioni. Gratis e senza caricare nulla.",
        intro:
          "Passa da PDF a Word (.docx) e modifica tutto. Mantieni l'impaginazione, con tabelle, immagini, intestazioni e piè di pagina, o prendi solo il testo. Prima di iniziare vedi che cosa Word non può ricevere.",
        howTo: [
          'Scegli un PDF e guarda che cosa resterà fuori.',
          "Mantieni l'impaginazione o solo il testo, poi fai clic su Converti in Word.",
          'Confronta le pagine indicate e scarica il documento.',
        ],
        faq: [
          {
            question: 'Il documento Word sarà come il mio PDF?',
            answer:
              'Molto simile, ma non in ogni dettaglio. I caratteri che il tuo computer non ha vengono sostituiti, e qualche riga finisce altrove. Le modifiche lunghe spingono in basso ciò che segue.',
          },
          {
            question: 'Quando conviene “Solo testo”?',
            answer:
              'Quando vuoi riscrivere il testo o portarlo altrove. Ricevi titoli, elenchi, tabelle e immagini, ma righe e pagine vanno a capo in altri punti.',
          },
          scanned,
          further,
          last,
        ],
        goodToKnow: [
          '“Solo testo” lascia fuori intestazioni, piè di pagina e numeri di pagina, e dice su quali pagine.',
          ...limits,
        ],
      },
    },
    scans: {
      pages: 'Per le scansioni',
      choice: 'Il mio PDF è una scansione',
      choiceHint: 'Spuntalo prima di scegliere il file, per leggere il testo delle immagini.',
      text: 'Le parole vengono lette dalle immagini, e le immagini stesse restano fuori.',
      willRead: 'Immagini. Il loro testo verrà letto.',
      tickFirst:
        'Per avere il loro testo, spunta “Il mio PDF è una scansione” e scegli di nuovo il file.',
      again: 'Scegli di nuovo il file',
      ifStopped: 'Se ti fermi, le pagine non lette restano immagini.',
      read: 'Lette da immagini. Controlla tutti i nomi e i numeri.',
      unread: 'Difficili da leggere. Può mancare gran parte del testo.',
      notReached: 'Non lette, perché ti sei fermato. Restano immagini.',
      withoutWords: "Qui non sono state trovate parole. Un'immagine resta un'immagine.",
      compared:
        'Il testo del documento Word è stato confrontato con il tuo PDF e con ciò che è stato letto dalle immagini.',
      noWords: "Nelle immagini non sono state trovate parole, quindi non c'è nulla da modificare.",
    },
  },
  variants: {
    scan: {
      title: 'PDF scansionato in Word modificabile gratis - con OCR',
      description:
        'Modifica in Word il testo di un PDF scansionato. Le parole vengono lette dalle immagini, in sette lingue. Gratis e senza caricare.',
      h1: 'Convertire un PDF scansionato in Word',
      intro:
        "Ottieni un documento Word (.docx) da un PDF scansionato. L'OCR legge le parole dalle immagini, che diventano testo da modificare, in paragrafi, titoli ed elenchi. Prima non serve nessun altro strumento.",
      howTo: [
        'Aspetta che la lingua sia pronta, poi scegli la scansione.',
        'Fai clic su Converti in Word.',
        'Controlla nomi e numeri, poi scarica il documento.',
      ],
      faq: [
        {
          question: 'Che cosa si perde di una scansione?',
          answer:
            'Foto, loghi, timbri, firme e ciò che è scritto a mano: passano solo le parole stampate. I caratteri antichi o sfocati si leggono male, quindi controlla nomi e numeri.',
        },
        {
          question: 'Le tabelle restano tabelle?',
          answer:
            'A volte. Una tabella con colonne chiare può diventare una tabella di Word. Altre diventano righe con tabulazioni, e vedi su quali pagine.',
        },
        {
          question: 'E se solo alcune pagine sono scansionate?',
          answer:
            'Vengono lette solo quelle. Le altre tengono il testo e le immagini che hanno, e il risultato dice quali sono state lette.',
        },
        {
          question: 'Si può leggere una scansione in due lingue?',
          answer:
            'Sì. Scegli la seconda prima del file. Ci sono italiano, inglese, arabo, spagnolo, portoghese, francese e tedesco.',
        },
        {
          question: 'La mia scansione viene caricata su un server?',
          answer:
            'No. Viene letta e convertita sul tuo dispositivo. Arriva solo la lingua, prima della scelta del file.',
        },
      ],
      goodToKnow: [
        'Le pagine difficili da leggere vengono indicate, così sai dove guardare per prima cosa.',
        'Se ti fermi a metà, le pagine già lette sono testo nel documento Word e le altre immagini.',
        'Una pagina coricata non si può leggere. Ruotala prima con “Ruotare pagine”.',
        "I segni delle vocali dell'arabo non vengono letti.",
        'Intestazioni, piè di pagina e numeri di pagina restano fuori.',
      ],
      details: {
        heading: 'Che cosa diventa una pagina scansionata',
        note: 'Provato su pagine di documenti pubblici che abbiamo trasformato in immagini, in inglese, spagnolo e arabo.',
        items: [
          {
            name: 'Lettere e relazioni',
            text: 'Le righe tornano a formare paragrafi. Solo quelle in caratteri nettamente più grandi diventano titoli, e in una scansione scadente restano spesso testo. Grassetto e corsivo si perdono.',
          },
          {
            name: 'Due colonne',
            text: "Ogni colonna viene letta dall'alto in basso, e in arabo prima quella di destra. Anche il documento Word ha due colonne.",
          },
          {
            name: 'Elenchi',
            text: 'Numeri e punti davanti alle righe formano un elenco in Word. Se un numero è stato letto male, la riga resta un paragrafo normale.',
          },
        ],
        next: {
          text: "Riesci a selezionare le parole del tuo PDF? Allora non c'è nulla da leggere, e {page} è più veloce.",
        },
      },
      keywords: [
        'pdf scansionato in word',
        'da pdf scansionato a word modificabile',
        'ocr pdf in word',
        'scansione in word',
        'pdf immagine in word',
      ],
    },
  },
};
