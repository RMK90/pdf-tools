import type { LocalContent } from '../types.ts';

export const watermark: LocalContent = {
  page: {
    title: 'Aggiungere filigrana a PDF gratis - testo o immagine',
    description:
      "Metti una filigrana su un PDF, con un testo o un'immagine, e guardala prima di salvare. Scegli dimensione, angolo e opacità. Gratis.",
    h1: 'Aggiungere una filigrana a un PDF',
    intro:
      "Scrivi “Bozza”, “Riservato” o il tuo nome sulle pagine, o metti il tuo logo. Scegli posizione, dimensione, angolo e opacità, e vedi subito l'effetto. Non viene caricato nulla.",
    howTo: [
      "Scrivi il testo o scegli un'immagine.",
      'Imposta posizione, dimensione e opacità. Seleziona le pagine se non le vuoi tutte.',
      'Fai clic su Aggiungi filigrana e scarica.',
    ],
    faq: [
      {
        question: 'Una filigrana si può togliere?',
        answer:
          "Sì, con un editor di PDF. È un avviso, non una protezione. Conserva l'originale, perché qui non si può togliere.",
      },
      {
        question: 'Perché non vedo la filigrana sotto la pagina?',
        answer:
          "Le scansioni e le pagine con uno sfondo colorato la coprono. Mettila sopra la pagina con un'opacità più bassa.",
      },
      {
        question: 'Quale immagine va meglio per un logo?',
        answer:
          'Un PNG con sfondo trasparente. Si può anche togliere la carta bianca intorno a un logo.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. La filigrana viene aggiunta sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Il testo può avere lettere accentate, e anche lettere arabe, greche o cirilliche.',
      'La filigrana è testo vero. Compare nelle ricerche e può finire nel testo copiato.',
      'Se non vuoi che altri aprano il file, proteggilo anche con una password.',
      'Sotto la pagina lascia leggere il testo, sopra copre anche le immagini.',
      'Le pagine mantengono testo, link e qualità.',
    ],
  },
  name: 'Aggiungere filigrana',
  summary: 'Aggiungi un testo o un logo sulle pagine.',
  keywords: [
    'watermark',
    'timbro',
    'logo',
    'bozza',
    'riservato',
    'sfondo',
    'filigrana',
    'filigrana pdf',
  ],
  labels: {
    start: 'Aggiungi filigrana',
    working: 'Aggiunta della filigrana…',
    done: 'Il tuo PDF è pronto',
    options: {
      kind: { label: 'Filigrana', choices: { text: 'Testo', picture: 'Immagine' } },
      text: { label: 'Testo della filigrana', starts: ['Bozza', 'Riservato', 'Copia'] },
      bold: { label: 'Grassetto' },
      colour: { label: 'Colore' },
      position: {
        label: 'Posizione',
        choices: {
          diagonal: 'Diagonale',
          'top-left': 'In alto a sinistra',
          'top-center': 'In alto al centro',
          'top-right': 'In alto a destra',
          'middle-left': 'A metà a sinistra',
          'middle-center': 'Al centro',
          'middle-right': 'A metà a destra',
          'bottom-left': 'In basso a sinistra',
          'bottom-center': 'In basso al centro',
          'bottom-right': 'In basso a destra',
        },
      },
      rotation: { label: 'Rotazione in gradi, in senso orario' },
      size: { label: 'Larghezza in % della pagina' },
      opacity: { label: 'Opacità in %' },
      layer: {
        label: 'Livello',
        choices: { above: 'Sopra la pagina', below: 'Sotto la pagina' },
      },
    },
  },
  variants: {},
};
