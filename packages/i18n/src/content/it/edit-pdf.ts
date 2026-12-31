import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Modificare PDF online gratis - senza registrazione',
    description:
      'Modifica un PDF online: aggiungi testo, firma, compila moduli e sposta, ruota o elimina pagine. Gratis, senza registrazione e senza caricare il file.',
    h1: 'Modificare un PDF',
    intro:
      'Aggiungi testo, firma, compila moduli e riordina le pagine di un PDF, poi salva tutto in un solo file.',
    howTo: [
      'Fai clic sulla pagina o in un campo e scrivi.',
      'Firma in “Firma”, e aggiungi, sposta, ruota o elimina pagine in “Pagine”.',
      'Fai clic su Salva le modifiche e scarica.',
    ],
    faq: [
      {
        question: 'Posso cambiare il testo già presente nel PDF?',
        answer:
          'Sì, una riga alla volta e con il font del file. Il font deve avere tutte le lettere che scrivi e la riga deve avere spazio. Scansioni, immagini e testo arabo non si possono cambiare.',
      },
      {
        question: 'Che cosa succede a ciò che ho aggiunto se sposto la pagina?',
        answer:
          'Si sposta con la pagina e resta nello stesso punto. Se ruoti la pagina, ruota anche il testo. Quello che aggiungi dopo è dritto.',
      },
      {
        question: 'Posso annullare un passaggio?',
        answer:
          "Sì. “Annulla” toglie l'ultima cosa che hai fatto e “Ripeti” la rimette. Puoi tornare indietro fino a 100 passaggi.",
      },
      {
        question: 'È una firma digitale?',
        answer:
          "No, è solo visiva, come l'inchiostro sulla carta, e non ha un certificato. Sparisce quando scegli un altro file o chiudi la pagina.",
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer:
          'No. Tutto avviene sul tuo dispositivo. Chiudendo la pagina, ciò che hai aggiunto sparisce, quindi prima salva.',
      },
    ],
    goodToKnow: [
      "Se aggiungi, sposti o elimini una pagina, o ne salvi solo alcune, si perdono gli allegati, il titolo, l'autore e i tag per gli screen reader.",
      'Link, segnalibri e campi funzionano ancora, anche quelli di un PDF aggiunto. Un campo con un nome già usato riceve un numero.',
      'Se il PDF richiede una password, il nuovo file si apre con la stessa. Quella di un PDF aggiunto non resta. Le firme digitali perdono la validità.',
      'I campi per la firma restano vuoti e i totali di un modulo non vengono calcolati. Scrivili tu.',
      'Fino a 500 testi e segni per file e 1000 caratteri per riquadro di testo.',
    ],
  },
  name: 'Modificare PDF',
  summary: 'Aggiungi testo a un PDF, firmalo e riordina le pagine.',
  keywords: [
    'editor pdf',
    'modifica pdf',
    'cambiare',
    'scrivere su pdf',
    'spostare pagine',
    'ruotare ed eliminare pagine',
    'firmare e modificare',
    'modificare pdf online',
    'aggiungere pagine',
    'inserire pagina',
  ],
  labels: {
    start: 'Salva le modifiche',
    working: 'Salvataggio…',
    done: 'Il tuo PDF è pronto',
    options: {},
    says: {
      tabs: 'Che cosa vuoi fare?',
      tabText: 'Testo',
      tabSign: 'Firma',
      pages: 'Pagine',
      only: 'Per cambiare un testo già presente nel file, scegli la sua riga in “Testo”.',
      keys: "Le frecce passano da una pagina all'altra e Invio ne apre una. Alt con una freccia sposta la pagina, R la ruota a destra, Maiusc+R a sinistra, e Canc la elimina.",
      needsOne: 'Prima cambia qualcosa.',
      tabForm: 'Modulo',
      formHow: 'Puoi anche scrivere ovunque fuori dai campi.',
      formNone:
        'Questo PDF non ha campi da compilare. Con “Testo” puoi scrivere ovunque sulla pagina.',
      formKeys: 'In un modulo, Tab passa al campo successivo e Spazio spunta una casella.',
      permanent: 'Rendi definitive le risposte',
      // Lines that are in the file already.
      lines: 'Righe di questa pagina',
      lineKeys:
        "Le frecce passano da una riga all'altra e Invio ne apre una. Poi Invio tiene le parole nuove ed Esc quelle vecchie.",
      lineOther: 'Riga che non si può cambiare',
      lineField: 'Nuovo testo per questa riga',
      lineDone: 'Fatto',
      lineKeep: 'Tieni la riga vecchia',
      lineUnfinished: 'Prima completa la riga aperta, oppure tieni quella vecchia.',
      lineMissing:
        'Il font di questa riga non ha {letters}. Scrivilo in un altro modo o tieni la riga vecchia.',
      lineLong: 'La parte sottolineata non ci sta. Accorciala o tieni la riga vecchia.',
      lineFont:
        'Questa riga non si può cambiare, perché non è stato possibile controllare il risultato.',
      lineScript: 'Si possono cambiare solo le righe in lettere latine, greche o cirilliche.',
      lineTurned: 'Il testo inclinato o specchiato non si può cambiare.',
      lineScan:
        "Questa pagina è un'immagine, quindi le sue parole non si possono cambiare. “OCR PDF” le rende ricercabili.",
      lineSigned: 'Questo PDF ha una firma digitale. Dopo una modifica non è più valida.',
      lineLeft: {
        one: '{words} è ancora a pagina {pages}.',
        other: '{words} è ancora alle pagine {pages}.',
      },
      lineLeftUnseen:
        'Anche il titolo, un segnalibro, un commento o un campo modulo contiene {words}.',
      lineRedact: 'Per eliminare parole da tutto il file, usa “Oscurare PDF”.',
      lineRefused:
        'Le nuove righe non erano corrette nel file finale. Cambia meno righe o tieni quelle vecchie.',
      readerView: 'Vista',
      readerSearch: 'Cerca',
      readerSearchFor: 'Cerca nel PDF',
      readerPrevious: 'Risultato precedente',
      readerNext: 'Risultato successivo',
      readerFound: '{at} di {count}',
      readerSearching: 'Ricerca in corso…',
      readerNone: 'Non è nel testo di questo PDF',
      readerNoText: 'Questo PDF non ha testo in cui cercare. Forse è una scansione.',
      readerContents: 'Indice',
      readerNoContents: 'Questo PDF non ha un indice.',
      readerGoTo: 'Vai alla pagina {page}',
      readerLink: 'Link',
      readerAddress: 'Link a {address}',
      readerAddressHow: 'Questo link porta fuori dal PDF. Copialo e aprilo in una nuova scheda.',
      readerCopy: 'Copia link',
      readerHelp:
        "Trascina sulle parole per copiarle. Ctrl+F cerca, e Ctrl con più, meno o 0 cambia lo zoom. Pag su e Pag giù scorrono, Inizio e Fine vanno alla prima e all'ultima pagina. Per stampare, salva il file e stampalo da lì.",
      // Pages from elsewhere, and pages as a file of their own.
      addPages: 'Aggiungi pagine',
      addWhere: 'Dove',
      addBefore: 'Prima di pagina {page}',
      addAfter: 'Dopo pagina {page}',
      addBlank: 'Pagina vuota',
      addFiles: 'PDF o immagini',
      addOut: 'Non aggiungerlo',
      addLocked: 'Scrivi la password del PDF aggiunto, oppure non aggiungerlo.',
      addName: 'Pagina aggiunta, in posizione {position}',
      addDone: {
        one: '{count} pagina aggiunta.',
        many: '{count} pagine aggiunte.',
        other: '{count} pagine aggiunte.',
      },
      addSave: 'Salva alcune pagine',
      addSaveHow:
        'Spunta le pagine piccole o scrivi i loro numeri. Diventano un nuovo PDF, con tutto quello che hai aggiunto.',
      addSaveNow: 'Salva come nuovo PDF',
      addPick: 'Seleziona pagina {page}',
    },
  },
  variants: {},
};
