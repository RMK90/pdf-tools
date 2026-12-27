import { pictureSizes } from './picture-sizes.ts';
import { pictureSizeList, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

function ownText(id: string) {
  const own = pictureSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return own;
}

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const size = `${String(amount)} ${unit}`;
  return {
    title: `Comprimere immagine a ${size} gratis - ridurre una foto`,
    h1: `Comprimere un'immagine a ${size}`,
    intro: `Porta una foto a ${size} o meno, con la migliore qualità che ci sta. Non viene caricato nulla.`,
    howTo: [
      `Lascia il limite a ${size}. Se serve, aggiungi una misura in pixel.`,
      'Fai clic su Ridimensiona immagine, confronta e scarica.',
    ],
    ...ownText(sizeId(amount, unit)),
  };
};

/** An exact size in pixels. The page says nothing about what any authority asks for. */
const inPixels = (width: number, height: number): PageContent => {
  const size = `${String(width)} x ${String(height)}`;
  return {
    title: `Ridimensionare immagine a ${size} pixel online gratis`,
    h1: `Ridimensionare un'immagine a ${size} pixel`,
    intro: `Ricevi un'immagine larga esattamente ${String(width)} pixel e alta ${String(height)}. Mostrala tutta con spazio intorno, o riempi la misura e taglia i lati. Non viene caricato nulla.`,
    howTo: [
      "Se la forma non coincide, mostra tutta l'immagine o riempi la misura.",
      'Fai clic su Ridimensiona immagine, confronta e scarica.',
    ],
    ...ownText(`${String(width)}x${String(height)}`),
  };
};

export const resizeImage: LocalContent = {
  page: {
    title: 'Ridimensionare immagine online gratis - pixel o KB',
    description:
      "Ridimensiona un'immagine in pixel esatti, o riduci il file a un limite in KB per un modulo. Gratis, senza registrazione e senza caricare nulla.",
    h1: "Ridimensionare un'immagine",
    intro:
      'Qui puoi ridimensionare la tua immagine mantenendo le proporzioni, darle pixel esatti, o ridurre i KB del file. Per comprimerla, scrivi quanto può occupare al massimo. Non viene caricato nulla.',
    howTo: [
      'Scrivi una misura in pixel, un limite in KB o entrambi.',
      'Fai clic su Ridimensiona immagine, confronta e scarica.',
    ],
    faq: [
      {
        question: "Come porto un'immagine sotto un certo numero di KB?",
        answer:
          "Scrivi il limite in “Dimensione massima (KB)”. La qualità del JPG scende solo quanto serve. Se non basta, l'immagine perde anche dei pixel.",
      },
      {
        question: 'Mi chiedono pixel precisi. Che cosa scrivo?',
        answer:
          "Apri il lucchetto e scrivi larghezza e altezza. Se la forma non coincide, “Mostra tutta l'immagine” aggiunge spazio bianco intorno e “Riempi la misura” taglia i lati.",
      },
      {
        question: 'Ogni immagine può diventare molto piccola?',
        answer:
          'Quasi tutte, ma perdendo dettagli. Se non è possibile, ricevi la versione più piccola e ne vedi la dimensione. Scegli JPG, perché nel PNG la qualità non si può abbassare.',
      },
      {
        question: 'La mia immagine viene caricata su un server?',
        answer: 'No. Viene ridimensionata sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Funzionano JPG, PNG, WebP, GIF e BMP, e HEIC nei browser che lo sanno mostrare, come Safari. Ricevi un JPG o un PNG.',
      'Posizione, data e dati della fotocamera vengono tolti.',
      'Con pixel precisi e insieme un limite molto basso, il risultato può avere meno pixel di quelli richiesti. Ne vedi la misura.',
      'Qui un KB è 1000 byte, quindi il risultato va bene anche dove se ne contano 1024.',
    ],
  },
  name: 'Ridimensionare immagine',
  summary: "Dai a un'immagine pixel precisi o un limite, come 100 KB.",
  keywords: [
    'foto',
    'pixel',
    'dimensioni',
    'misure',
    'rimpicciolire',
    'ridurre immagine',
    'comprimere immagine',
    'ridimensiona',
    'jpg',
    'png',
    'KB',
    'peso',
    'ridimensionare immagine mantenendo proporzioni',
  ],
  labels: {
    start: 'Ridimensiona immagine',
    working: 'Ridimensionamento in corso…',
    done: 'La tua immagine è pronta',
    options: {
      width: { label: 'Larghezza (pixel)' },
      height: { label: 'Altezza (pixel)' },
      kilobytes: { label: 'Dimensione massima (KB)' },
      fit: {
        label: 'Se la forma non coincide',
        choices: { fit: "Mostra tutta l'immagine", crop: 'Riempi la misura' },
        hints: { fit: 'Aggiunge spazio intorno.', crop: 'Taglia i lati.' },
      },
      format: {
        label: 'Formato',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Occupa poco. Ciò che è trasparente diventa bianco.',
          png: 'Esatto, ma occupa di più. Mantiene la trasparenza.',
        },
      },
    },
  },
  variants: {
    ...Object.fromEntries(
      pictureSizeList.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
    ),
    '480x640': inPixels(480, 640),
  },
};
