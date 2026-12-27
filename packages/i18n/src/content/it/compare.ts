import type { LocalContent } from '../types.ts';

export const compare: LocalContent = {
  page: {
    title: 'Confrontare due PDF online gratis - trovare le differenze',
    description:
      "Metti due PDF uno accanto all'altro e trova le differenze in parole, disegni e pagine. Gratis, e i due file non lasciano il tuo dispositivo.",
    h1: 'Confrontare due PDF',
    intro:
      "Scopri che cosa è cambiato tra due versioni di un contratto, una relazione o un disegno. Le differenze sono segnate su entrambe le pagine, e un elenco ti porta dall'una all'altra.",
    howTo: [
      'Aggiungi prima la versione precedente, poi quella nuova.',
      'Fai clic su Confronta PDF.',
      "Scorri le differenze con le frecce o con l'elenco.",
    ],
    faq: [
      {
        question: 'Che cosa conta come differenza?',
        answer:
          'Parole cambiate, aggiunte o tolte, pagine nuove o mancanti, un altro formato di pagina e tutto ciò che appare diverso. Una parola passata solo alla riga dopo non conta.',
      },
      {
        question: 'Posso confrontare PDF scansionati?',
        answer:
          "Solo per l'aspetto, perché le scansioni non contengono parole. Due scansioni dello stesso foglio sono sempre un po' diverse, quindi aspettati molti segni di troppo.",
      },
      {
        question: 'Perché ci sono tanti segni se il testo è uguale?',
        answer:
          "Tabelle e immagini che si sono spostate più in basso appaiono diverse in quel punto. Cerca nell'elenco le voci che citano parole.",
      },
      {
        question: 'I miei file vengono caricati su un server?',
        answer: 'No. Vengono confrontati sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Usalo per sapere che cosa leggere, non al posto di leggere. Il testo nelle immagini e le note nascoste non si confrontano come parole.',
      'Una pagina spostata compare come rimossa in un punto e nuova in un altro, oppure come modificata.',
      'Alcuni caratteri tipografici insoliti possono causare differenze false.',
    ],
  },
  name: 'Confrontare PDF',
  summary: 'Scopri che cosa è cambiato tra due versioni.',
  keywords: [
    'differenze',
    'versioni',
    'modifiche',
    "uno accanto all'altro",
    'confronta',
    'confronto',
    'confrontare pdf',
  ],
  labels: {
    start: 'Confronta PDF',
    working: 'Confronto in corso…',
    done: 'Differenze',
    options: {},
  },
  variants: {},
};
