import type { HomeWords } from './types.ts';

export const home: HomeWords = {
  groups: {
    sign: 'Modificare e firmare',
    convert: 'Convertire',
    organise: 'Organizzare le pagine',
    protect: 'Privacy',
    edit: 'Numeri e filigrane',
    optimise: 'Comprimere',
    images: 'Immagini',
    files: 'File',
  },
  intro:
    'Modifica, converti, firma e proteggi PDF gratis. Senza account, e i tuoi documenti non vengono mai condivisi con terzi.',
  ticks: {
    device: 'I file restano sul tuo dispositivo',
    tested: 'Testato: non invia nulla',
    source: 'Codice aperto',
  },
  card: {
    title: 'Apri un file',
    text: "Un PDF si apre nell'editor. Con una scansione, un'immagine o uno ZIP, scegli tu cosa fare.",
    uploads: 'Non viene caricato nulla.',
    all: 'Vedi tutti gli strumenti',
  },
  open: {
    drop: 'Rilascialo dove vuoi',
    question: 'Che cosa vuoi fare?',
    another: 'Scegli un altro file',
    scan: 'PDF scansionato',
    image: 'Immagine',
    archive: 'File ZIP',
    files: { one: '{count} file', many: '{count} file', other: '{count} file' },
    unknown: 'Nessun altro strumento qui apre questo tipo di file.',
    mixed: 'Nessun altro strumento qui accetta questi file insieme.',
    empty: 'Questo file è vuoto.',
    folder: 'Questa è una cartella. Scegli i file che contiene.',
    damaged: 'Questo file è danneggiato. Forse si possono recuperare alcune pagine.',
    tooLarge: 'È troppo grande per aprirlo qui. Il limite è {limit}.',
    notLoaded: 'Non è stato possibile aprire il file. Controlla la connessione e riprova.',
    again: 'Con {tools} sceglierai di nuovo il file, appena la lingua sarà caricata.',
  },
  measured: {
    title: 'Misurato su file pubblici',
    how: 'Come facciamo i test',
    word: { figure: 'Mantiene il layout', on: 'verificato su 55 file pubblici' },
    arabic: {
      figure: '62% → 91%',
      on: 'delle parole copiate bene in Chrome, su una pagina di ciascuno di nove PDF in arabo',
    },
    hidden: { figure: '14 su 56', on: 'PDF pubblici avevano testo nascosto' },
    ocr: { figure: '7 lingue', on: 'italiano e altre sei' },
  },
  star: 'Metti la stella a uno strumento per tenerlo in alto.',
  source: { title: 'Codice aperto', text: 'Chiunque può leggere il codice.' },
  languages: { title: 'Sette lingue', text: 'La maggior parte degli strumenti, in tutte e sette.' },
  search: {
    pdfTo: 'Comprimere un PDF a {size}',
    imageTo: "Ridurre un'immagine a {size}",
    none: 'Nessuno strumento trovato',
    noneText: "Prova con un'altra parola, come “unire” o “firmare”.",
    found: {
      one: '{count} risultato. Scegli con le frecce e apri con Invio.',
      many: '{count} risultati. Scegli con le frecce e apri con Invio.',
      other: '{count} risultati. Scegli con le frecce e apri con Invio.',
    },
  },
};
