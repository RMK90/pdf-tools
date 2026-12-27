import type { LocalContent, OptionLabels } from '../types.ts';

/** Options both compression tools have. */
export const extraLabels: Readonly<Record<string, OptionLabels>> = {
  grayscale: { label: 'Converti le immagini in scala di grigi' },
  stripMetadata: { label: 'Rimuovi titolo, autore e altri metadati' },
};

export const compress: LocalContent = {
  page: {
    title: 'Comprimere PDF online gratis - ridurre la dimensione',
    description:
      "Rendi più piccolo un PDF per un'email o un modulo e scegli quanto ridurlo. Il testo resta com'è. Gratis, senza registrazione e senza caricare nulla.",
    h1: 'Comprimere un PDF',
    intro:
      'Per ridurre la dimensione di un PDF si rimpiccioliscono le immagini che contiene. Il testo resta nitido e ricercabile, e puoi confrontare la prima pagina prima di scaricare. Non viene caricato nulla.',
    howTo: [
      'Aggiungi il tuo PDF.',
      'Scegli un livello. Bilanciata va bene per quasi tutti i file.',
      'Fai clic su Comprimi PDF, confronta e scarica.',
    ],
    faq: [
      {
        question: 'Quale livello scelgo?',
        answer:
          'Bilanciata va bene per quasi tutti i file e sullo schermo si vede bene (150 dpi). Usa Leggera per stampare (220 dpi) e Forte quando conta solo la dimensione (100 dpi).',
      },
      {
        question: 'Quanto si riduce il file?',
        answer:
          'Dipende dal file. Scansioni e PDF pieni di foto spesso si riducono a una frazione. Un PDF di solo testo cambia poco. Vedi entrambe le dimensioni prima di scaricare.',
      },
      {
        question: 'Potrò ancora cercare nel testo?',
        answer:
          'Sì. Si riducono solo le immagini. Testo, link, segnalibri e campi modulo non vengono toccati.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Viene compresso sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Se il risultato non è più piccolo, riavrai il tuo originale.',
      'Un file protetto da password la mantiene.',
      'Ti serve una dimensione precisa, per esempio meno di 200 KB? Usa “Comprimere a una dimensione”.',
      'Le scansioni in bianco e nero, le parti trasparenti e gli allegati non vengono toccati.',
      "Comprimi una volta sola, partendo dall'originale. Ripetere costa qualità e fa risparmiare poco.",
    ],
  },
  name: 'Comprimere PDF',
  summary: 'Rendi più piccolo un PDF. Il testo resta nitido.',
  keywords: [
    'ridurre',
    'rimpicciolire',
    'dimensione',
    'dimensioni',
    'peso',
    'alleggerire',
    'più leggero',
    'ottimizzare',
    'email',
    'comprimi',
    'ridurre dimensione pdf',
  ],
  labels: {
    start: 'Comprimi PDF',
    working: 'Compressione in corso…',
    done: 'Il tuo PDF è pronto',
    options: {
      preset: {
        label: 'Livello di compressione',
        choices: { light: 'Leggera', balanced: 'Bilanciata', strong: 'Forte' },
        hints: {
          light: 'Le immagini restano nitide, anche in stampa.',
          balanced: 'Le immagini si vedono bene sullo schermo. Adatta a email e moduli online.',
          strong: 'Il file più piccolo. Ingrandendo, le immagini perdono dettagli.',
        },
      },
      ...extraLabels,
    },
  },
  variants: {},
};
