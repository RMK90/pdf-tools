import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'Convertire PDF in Excel gratis senza registrazione',
    description:
      'Porta le tabelle di un PDF in un file Excel con numeri per fare calcoli, un foglio per tabella. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Convertire le tabelle di un PDF in Excel',
    intro:
      'Ottieni un file .xlsx per fare calcoli, con un foglio per tabella o tutto in uno solo. Prima di iniziare vedi su quali pagine sono state trovate tabelle.',
    howTo: [
      'Scegli un PDF e guarda dove sono le tabelle.',
      'Fai clic su Converti in Excel.',
      'Confronta le pagine indicate e scarica il file.',
    ],
    faq: [
      {
        question: 'Quali tabelle non vengono riconosciute?',
        answer:
          'Una tabella senza linee tra le celle spesso non viene riconosciuta. Vedi su quali pagine qualcosa sembrava una tabella, e puoi convertire pagine intere.',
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
          'Non direttamente. Una scansione è la foto di una pagina e non ha testo da convertire. Vedi quali pagine sono così prima di iniziare.',
        next: { text: 'Per rendere prima ricercabile la scansione, usa {page}.', tool: 'ocr' },
      },
      {
        question: 'Il mio PDF viene caricato su un server?',
        answer:
          'No. Viene convertito sul tuo dispositivo, e funziona anche senza connessione dopo che lo hai aperto.',
      },
    ],
    goodToKnow: [
      'Un PDF non contiene formule. Un totale diventa un numero, non una somma.',
      'Colori, caratteri, immagini e grafici non sono inclusi. Le righe di intestazione sono in grassetto e bloccate.',
      'Se il tuo PDF si apre con una password, il file Excel si apre senza.',
      'Un grafico con una griglia può essere scambiato per una tabella. Elimina il suo foglio.',
      'Le celle vengono confrontate con il PDF, ma controlla tu i numeri importanti.',
    ],
  },
  name: 'PDF in Excel',
  summary: 'Converti le tabelle di un PDF in un file Excel.',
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
        label: 'Che cosa convertire',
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
      found: 'Non incluso nel file Excel',
      nothing: 'Non sono stati trovati scansioni, campi di moduli o caratteri illeggibili.',
      unsure: 'Questo sembrava una tabella, ma non è stato possibile leggerlo così.',
      scans: 'Il testo nelle immagini.',
      forms: 'I campi dei moduli e ciò che vi è stato scritto.',
      unreadable: 'Caratteri che il PDF non identifica. Al loro posto trovi altri simboli.',
      pages: {
        one: 'Pagina {pages}',
        many: 'Pagine {pages}',
        other: 'Pagine {pages}',
      },
      noTables:
        'Non è stata trovata nessuna tabella. Puoi convertire pagine intere: ogni riga di testo diventa una riga, divisa in celle ai suoi spazi.',
      rowsToo:
        'Ti serve ciò che è su quelle pagine? Converti pagine intere: ogni riga di testo diventa una riga, divisa in celle ai suoi spazi.',
      asRows: 'Converti pagine intere',
      noTablesTitle: 'Non è stata trovata nessuna tabella',
      noTextTitle: "Non c'è testo da convertire",
      onlyScans: 'Queste pagine sono immagini. Non hanno ancora testo da convertire.',
      empty: "Non c'è testo su queste pagine.",
      flattenFirst: 'Per tenere le risposte, prima rendile definitive:',
      sheets: {
        one: 'Il file ha {count} foglio.',
        many: 'Il file ha {count} fogli.',
        other: 'Il file ha {count} fogli.',
      },
      compared: 'Le celle sono state confrontate con il PDF, pagina per pagina.',
      same: 'Nessuna pagina ha differenze.',
      differs: 'Qualcosa nelle tabelle non corrisponde al PDF o manca. Confronta queste pagine.',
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
