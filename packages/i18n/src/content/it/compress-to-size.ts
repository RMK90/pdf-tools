import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
import { documentSizes, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const size = `${String(amount)} ${unit}`;
  const own = compressSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return {
    title: `Comprimere PDF a ${size} online gratis`,
    h1: `Comprimere un PDF a ${size}`,
    intro: `Ti serve un PDF di ${size} o meno? Ricevi la migliore qualità che ci sta. Non viene caricato nulla.`,
    howTo: [
      `Lascia la dimensione a ${size}, o scrivine un'altra.`,
      'Fai clic su Comprimi PDF, confronta e scarica.',
    ],
    ...own,
  };
};

export const compressToSize: LocalContent = {
  page: {
    title: 'Comprimere PDF a una dimensione precisa - 100 KB-10 MB',
    description:
      'Comprimi PDF alla dimensione che ti chiedono, come 200 KB o 1 MB, per un modulo con un limite. Gratis, senza registrazione e senza caricare nulla.',
    h1: 'Comprimere un PDF a una dimensione precisa',
    intro:
      'Devi comprimere un PDF a 1 MB, o a un altro limite? Scrivilo in KB o MB e ricevi la migliore qualità che ci sta. Il testo resta testo, e non viene caricato nulla.',
    howTo: [
      'Scrivi la dimensione massima, in KB o MB.',
      'Fai clic su Comprimi PDF, confronta e scarica.',
    ],
    faq: [
      {
        question: 'Ottengo proprio la dimensione esatta?',
        answer:
          "Ricevi un file pari o inferiore a quello che scrivi, di solito un po' più piccolo. Il limite non viene mai superato senza dirtelo.",
      },
      {
        question: 'E se il mio PDF non può diventare così piccolo?',
        answer:
          "Ricevi la versione più piccola e la sua dimensione. Prova le immagini in scala di grigi, o dividi il PDF in due. Trasformare le pagine in immagini è l'ultima risorsa.",
      },
      {
        question: '1 MB sono 1000 o 1024 KB?',
        answer:
          "Qui un KB è 1000 byte e un MB è 1000 KB. I siti che contano 1024 permettono un po' di più, quindi il tuo file ci sta anche lì.",
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Ogni versione viene creata e misurata sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Si creano al massimo cinque versioni, e ricevi la migliore che ci sta. Se il file rientra già nel limite, le immagini non vengono toccate.',
      'Le immagini scendono al massimo a 72 dpi. Testo, caratteri e disegni non si riducono, quindi alcuni file non possono diventare molto piccoli.',
      'Trasformando le pagine in immagini si perdono link, commenti e campi modulo, e il testo non si può più selezionare né cercare.',
      'Un file protetto da password la mantiene.',
    ],
  },
  name: 'Comprimere a una dimensione',
  summary: 'Porta un PDF sotto un limite, come 200 KB o 1 MB.',
  keywords: [
    'ridurre a',
    'limite',
    'massimo',
    '100 KB',
    '200 KB',
    '300 KB',
    '500 KB',
    '1 MB',
    '2 MB',
    'kilobyte',
    'megabyte',
    'dimensione esatta',
    'peso',
    '3 MB',
    '5 MB',
    '10 MB',
    'comprimere pdf a 1 mb',
  ],
  labels: {
    start: 'Comprimi PDF',
    working: 'Compressione in corso…',
    done: 'Il tuo PDF è pronto',
    options: {
      target: { label: 'Dimensione massima' },
      unit: { label: 'Unità', choices: { kb: 'KB', mb: 'MB' } },
      ...extraLabels,
    },
  },
  variants: Object.fromEntries(
    documentSizes.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
  ),
};
