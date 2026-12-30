import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'Convertire PDF in Excel gratis senza registrazione',
    description:
      'Porta le tabelle di un PDF in un file Excel con numeri per fare calcoli, un foglio per tabella. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Convertire le tabelle di un PDF in Excel',
    intro:
      'Porta le tabelle di un PDF in Excel (.xlsx) e fai calcoli con i loro numeri. Ogni tabella ha il suo foglio, con il numero della pagina, oppure le metti in un unico foglio. Prima di iniziare vedi su quali pagine sono state trovate tabelle.',
    howTo: [
      'Scegli un PDF e guarda dove sono le tabelle.',
      'Fai clic su Converti in Excel.',
      'Confronta le pagine indicate e scarica il file.',
    ],
    faq: [
      {
        question: 'Che cosa non riesce a passare?',
        answer:
          'Una tabella senza linee tra le celle spesso non viene riconosciuta. Vedi su quali pagine qualcosa sembrava una tabella, e puoi prendere pagine intere come righe.',
      },
      {
        question: 'Posso fare calcoli con i numeri?',
        answer:
          'Di solito sì. Importi e percentuali diventano numeri. Codici, numeri di telefono e ciò che inizia con zero restano testo, per non perdere nessuna cifra.',
      },
      {
        question: 'Perché alcuni numeri e date sono rimasti testo?',
        answer:
          '1.234 può essere un migliaio o una frazione, e 03/04/2026 marzo o aprile. Se né la tabella né il file lo chiariscono, la cella resta testo.',
      },
      {
        question: 'Posso convertire un PDF scansionato?',
        answer:
          'Non direttamente. Una scansione è la foto di una pagina e non ha testo da prendere. Vedi quali pagine sono così prima di iniziare.',
        next: { text: 'Per rendere prima ricercabile la scansione, usa {page}.', tool: 'ocr' },
      },
      {
        question: 'Il mio PDF viene caricato su un server?',
        answer:
          'No. Viene convertito sul tuo dispositivo, e funziona anche senza connessione dopo che lo hai aperto.',
      },
    ],
    goodToKnow: [
      'Un PDF non contiene formule. Un totale passa come numero, non come somma.',
      'Colori, caratteri, immagini e grafici restano fuori. Le righe di intestazione sono in grassetto e restano visibili.',
      'Se il tuo PDF si apre con una password, il file Excel si apre senza.',
      'Un grafico con una griglia può sembrare una tabella. Elimina il suo foglio.',
      'Le celle vengono confrontate con il PDF, ma controlla tu i numeri importanti.',
    ],
  },
  name: 'PDF in Excel',
  summary: 'Trasforma le tabelle di un PDF in un file Excel con numeri.',
  keywords: [
    'pdf in xlsx',
    'da pdf a excel',
    'convertire pdf in excel',
    'tabella pdf in excel',
    'estrarre tabelle da pdf',
    'foglio di calcolo',
    'xlsx',
  ],
  labels: {
    start: 'Converti in Excel',
    working: 'Conversione pagina per pagina…',
    done: 'Il tuo file Excel è pronto',
    options: {
      what: {
        label: 'Che cosa prendere',
        choices: {
          tables: 'Tabelle',
          rows: 'Pagine intere',
        },
      },
      sheets: {
        label: 'Fogli',
        choices: {
          each: 'Uno per tabella',
          one: 'In un unico foglio',
        },
      },
    },
    says: {
      sheet: 'Pagina {page}',
      allTables: 'Tabelle',
      willTables: 'Ogni tabella avrà il suo foglio.',
      willOne: "Le tabelle andranno in un unico foglio, una sotto l'altra.",
      willRows: 'Ogni pagina avrà un foglio, con una riga per ogni riga di testo.',
      looking: 'Ricerca di tabelle',
      tables: 'Qui sono state trovate tabelle.',
      found: 'Fuori dal file Excel',
      nothing: 'Non sono stati trovati scansioni, campi di moduli o lettere illeggibili.',
      unsure: 'Questo sembrava una tabella, ma non è stato possibile leggerlo così.',
      scans: 'Il testo nelle immagini.',
      forms: 'I campi dei moduli e ciò che vi è stato scritto.',
      unreadable: 'Lettere che il PDF non identifica. Al loro posto trovi altri segni.',
      pages: {
        one: 'Pagina {pages}',
        many: 'Pagine {pages}',
        other: 'Pagine {pages}',
      },
      noTables:
        'Non è stata trovata nessuna tabella. Puoi prendere pagine intere: ogni riga di testo diventa una riga, divisa in celle ai suoi spazi.',
      rowsToo:
        'Ti serve ciò che è su quelle pagine? Prendi pagine intere: ogni riga di testo diventa una riga, divisa in celle ai suoi spazi.',
      asRows: 'Converti pagine intere',
      noTablesTitle: 'Non è stata trovata nessuna tabella',
      noTextTitle: "Non c'è testo da prendere",
      onlyScans: 'Queste pagine sono immagini. Non hanno ancora testo da prendere.',
      empty: "Non c'è testo su queste pagine.",
      flattenFirst: 'Per tenere le risposte, rendile prima parte della pagina:',
      sheets: {
        one: 'Il file ha {count} foglio.',
        many: 'Il file ha {count} fogli.',
        other: 'Il file ha {count} fogli.',
      },
      compared: 'Le celle sono state confrontate con il PDF, pagina per pagina.',
      same: 'Nessuna pagina è diversa.',
      differs: 'Qualcosa nelle tabelle è diverso dal PDF o manca. Confronta queste pagine.',
      byFile:
        'Qui 1.234 poteva voler dire due cose, e ha deciso il resto del file. Confronta queste pagine.',
      shown: 'La pagina che vedi qui è del tuo PDF.',
    },
    scans: {
      readFirst: 'Per ricavare prima il testo dalle immagini, scegli lì di nuovo il file:',
    },
  },
  variants: {},
};
