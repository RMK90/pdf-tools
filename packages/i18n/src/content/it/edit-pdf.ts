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
      'Fai clic sulla pagina o in un campo e scrivi, oppure disegna in “Disegno”.',
      'Firma in “Firma”, e sposta, ruota o elimina pagine in “Pagine”.',
      'Fai clic su Salva le modifiche e scarica.',
    ],
    faq: [
      {
        question: 'Posso nascondere delle parole disegnandoci sopra?',
        answer:
          'No. Disegni, immagini e timbri stanno sopra la pagina, e le parole sotto si possono ancora copiare. “Oscurare un PDF” le toglie davvero.',
      },
      {
        question: 'Posso cambiare il testo già presente nel PDF?',
        answer:
          'No. Puoi aggiungere testo, ma le parole e le immagini già presenti nel file restano come sono. Per cambiare una parola, correggi il documento originale e salvalo di nuovo in PDF.',
      },
      {
        question: 'Che cosa succede a ciò che ho aggiunto se sposto la pagina?',
        answer:
          'Si sposta con la pagina e resta nello stesso punto. Se ruoti la pagina, ruota anche il testo. Quello che aggiungi dopo è dritto.',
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
      "Spostando o eliminando una pagina si perdono gli allegati, il titolo e l'autore, e i tag per gli screen reader. Con le altre modifiche restano.",
      'Link, segnalibri e campi funzionano ancora dopo uno spostamento. Quelli di una pagina eliminata vanno via con essa.',
      'Se il PDF richiede una password, il nuovo file si apre con la stessa. Una firma digitale già presente nel file perde la validità.',
      'I campi per la firma restano vuoti e i totali di un modulo non vengono calcolati. Scrivili tu.',
      'Fino a 500 testi e segni e 500 disegni per file, e 1000 caratteri per riquadro di testo o nota.',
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
    'disegnare su pdf',
    'annotare pdf',
    'commentare',
    'evidenziare',
    'timbro',
    'aggiungere codice qr',
    'aggiungere immagine a pdf',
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
      only: 'Le parole già presenti nel file non si possono cambiare.',
      keys: "Le frecce passano da una pagina all'altra e Invio ne apre una. Alt con una freccia sposta la pagina, R la ruota a destra, Maiusc+R a sinistra, e Canc la elimina.",
      needsOne: 'Prima cambia qualcosa.',
      tabForm: 'Modulo',
      formHow: 'Puoi anche scrivere ovunque fuori dai campi.',
      formNone:
        'Questo PDF non ha campi da compilare. Con “Testo” puoi scrivere ovunque sulla pagina.',
      formKeys: 'In un modulo, Tab passa al campo successivo e Spazio spunta una casella.',
      permanent: 'Rendi definitive le risposte',
      // Drawing over the pages.
      tabDraw: 'Disegno',
      drawWith: 'Strumento',
      drawSelect: 'Seleziona',
      drawPen: 'Penna',
      drawLine: 'Linea',
      drawArrow: 'Freccia',
      drawBox: 'Rettangolo',
      drawOval: 'Ovale',
      drawNote: 'Nota',
      drawImage: 'Immagine',
      drawStamp: 'Timbro',
      drawCode: 'Codice QR',
      drawWidth: 'Spessore',
      drawThin: 'Sottile',
      drawMedium: 'Medio',
      drawThick: 'Spesso',
      drawFill: 'Riempimento',
      drawNoFill: 'Nessuno',
      drawYellow: 'Giallo',
      drawGreen: 'Verde',
      drawBlue: 'Blu',
      drawPink: 'Rosa',
      drawPenHow: 'Disegna sulla pagina con il mouse, una penna o il dito.',
      drawShapeHow: 'Trascina sulla pagina per disegnare.',
      drawNoteHow: 'Scegli un punto della pagina e scrivi la tua nota.',
      drawAddHow: 'Scegli che cosa aggiungere, poi trascinalo al suo posto.',
      drawCodeHow: 'Scrivi un indirizzo. Il telefono lo apre quando scansiona il codice.',
      drawSelectHow: 'Seleziona un disegno per spostarlo, modificarlo o rimuoverlo.',
      drawHides:
        'Questo non nasconde nulla: le parole sotto si possono ancora copiare. “Oscurare un PDF” le toglie davvero.',
      drawNoteText: 'La tua nota',
      drawNoteNamed: 'Nota: {text}',
      drawEmptyNote: "C'è una nota vuota. Scrivici qualcosa o rimuovila.",
      drawApproved: 'Approvato',
      drawPaid: 'Pagato',
      drawDraft: 'Bozza',
      drawToday: 'Data di oggi',
      drawOwnStamp: 'Immagine del tuo timbro',
      drawChooseImage: "Scegli un'immagine",
      drawImageNumber: 'Immagine {number}',
      drawLink: 'Indirizzo web o email',
      drawAddCode: 'Aggiungi codice QR',
      drawNoLink: 'Scrivi un indirizzo web, come example.com, o un indirizzo email.',
      drawLongLink:
        'Questo indirizzo è troppo lungo per un codice QR che un telefono possa scansionare. Usane uno più corto.',
      drawTooMany:
        'Un file può avere fino a {count} disegni. Rimuovine uno per aggiungerne un altro.',
    },
  },
  variants: {},
};
