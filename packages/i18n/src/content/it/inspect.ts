import type { LocalContent } from '../types.ts';

export const inspect: LocalContent = {
  page: {
    title: 'Visualizzare metadati e dati nascosti di un PDF - online',
    description:
      'Verifica metadati, commenti, testo nascosto, allegati e script di un PDF, e toglili prima di inviarlo. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Vedere e rimuovere i dati nascosti di un PDF',
    intro:
      'Scopri che cosa contiene un PDF oltre alle sue pagine: metadati, commenti, testo nascosto, allegati e script. Poi salva una copia che non li contiene.',
    howTo: [
      'Scegli un PDF e leggi il rapporto.',
      'Deseleziona ciò che vuoi tenere, poi fai clic su Salva una copia ripulita.',
    ],
    faq: [
      {
        question: 'Le parole sotto un riquadro nero sono ancora nel file?',
        answer:
          "Qui puoi controllarlo. Se il file contiene ancora parole sotto un riquadro o un'immagine, il rapporto le elenca. Non trova le parole dentro le immagini né quelle coperte solo in parte.",
        next: {
          text: 'Per eliminare delle parole per sempre, non solo coprirle: {page}',
          tool: 'redact',
        },
      },
      {
        question: 'Che cosa non si può trovare?',
        answer:
          "Le parole dentro le immagini, il contenuto degli allegati, le parole coperte solo in parte e le immagini sotto un riquadro. Il rapporto dice che cosa è stato cercato. Può esserci dell'altro.",
      },
      {
        question: 'Posso controllare qui se un PDF ha un virus?',
        answer:
          'No, questo non è un controllo dei virus. Mostra che cosa un file contiene e può fare, come script e link, ma non se fanno danni. Nulla lascia il tuo dispositivo.',
      },
      {
        question: 'Come tolgo i nomi che tutti possono vedere?',
        answer: 'Questo strumento non tocca le parole visibili.',
        next: { text: 'Per eliminarle per sempre: {page}', tool: 'redact' },
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Viene letto sul tuo dispositivo, e anche il rapporto resta lì.',
      },
    ],
    goodToKnow: [
      'Il testo nascosto può essere bianco, sotto una forma, fuori dalla pagina o su un livello nascosto. Fai clic sulle parole del rapporto per vedere dove.',
      'Le pagine restano uguali, tranne dove sono spariti commenti, risposte o testo pallido. Se dovesse cambiare altro, il file non viene creato.',
      'I segnalibri e i tag per lettori di schermo restano. Possono ripetere parole delle pagine.',
      'I link web, le risposte nei moduli e il testo ricercabile delle scansioni restano, se non li selezioni.',
      'La firma digitale viene sempre tolta, perché la copia non è più il file firmato.',
    ],
  },
  name: 'Vedere dati nascosti',
  summary: 'Trova ed elimina i dati nascosti di un PDF.',
  keywords: [
    'verifica metadati pdf',
    'visualizzare metadati pdf',
    'metadati',
    'dati nascosti',
    'testo nascosto',
    'livelli',
    'commenti',
    'allegati',
    'ripulire pdf',
  ],
  labels: {
    start: 'Salva una copia ripulita',
    working: 'Rimozione e controllo in corso…',
    done: 'La tua copia è pronta',
    options: {
      'covered-text': { label: "Testo sotto un riquadro o un'immagine" },
      'hidden-text': { label: 'Testo nascosto' },
      'scan-text': { label: 'Testo ricercabile delle pagine scansionate' },
      'hidden-layers': { label: 'Livelli nascosti' },
      comments: { label: 'Commenti' },
      properties: { label: 'Proprietà' },
      attachments: { label: 'Allegati' },
      scripts: { label: 'Script' },
      launch: { label: 'Avvio di altri programmi' },
      submit: { label: 'Invio dei dati del modulo' },
      'web-links': { label: 'Link web' },
      thumbnails: { label: 'Miniature' },
      'private-notes': { label: 'Dati lasciati dai programmi' },
      answers: { label: 'Risposte nei campi del modulo' },
      'faint-text': { label: 'Testo molto pallido' },
      'tiny-text': { label: 'Testo molto piccolo' },
    },
  },
  variants: {},
};
