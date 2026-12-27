import { pictureSizes } from './picture-sizes.ts';
import { unitText } from './units.ts';
import { pictureSizeList, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

function ownText(id: string) {
  const own = pictureSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return own;
}

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const size = `${String(amount)} ${unitText[unit]}`;
  return {
    title: `Compresser image à ${size} gratuit - réduire une photo`,
    h1: `Compresser une image à ${size}`,
    intro: `Ramenez une photo à ${size} ou moins, avec la meilleure qualité qui tient. Rien n'est envoyé sur Internet.`,
    howTo: [
      `Laissez la limite à ${size}. Ajoutez une taille en pixels si besoin.`,
      "Cliquez sur Redimensionner l'image, comparez et téléchargez.",
    ],
    ...ownText(sizeId(amount, unit)),
  };
};

/** An exact size in pixels. The page says nothing about what any authority asks for. */
const inPixels = (width: number, height: number): PageContent => {
  const size = `${String(width)} x ${String(height)}`;
  return {
    title: `Redimensionner image en ${size} pixels gratuit en ligne`,
    h1: `Redimensionner une image en ${size} pixels`,
    intro: `Recevez une image d'exactement ${String(width)} pixels de large et ${String(height)} de haut. Montrez-la en entier avec de l'espace autour, ou remplissez la taille et coupez les côtés. Rien n'est envoyé sur Internet.`,
    howTo: [
      "Si la forme diffère, montrez l'image entière ou remplissez la taille.",
      "Cliquez sur Redimensionner l'image, comparez et téléchargez.",
    ],
    ...ownText(`${String(width)}x${String(height)}`),
  };
};

export const resizeImage: LocalContent = {
  page: {
    title: 'Redimensionner image en ligne gratuit - pixels ou Ko',
    description:
      'Redimensionnez une image en pixels exacts, ou ramenez son poids sous une limite en Ko pour un formulaire. Gratuit, sans inscription et sans rien envoyer.',
    h1: 'Redimensionner une image',
    intro:
      "Ici, vous pouvez redimensionner une image au pixel près, réduire son poids en Ko, ou les deux. Pour la compresser, saisissez la taille de fichier maximale. Rien n'est envoyé sur Internet.",
    howTo: [
      'Saisissez une taille en pixels, une limite en Ko, ou les deux.',
      "Cliquez sur Redimensionner l'image, comparez et téléchargez.",
    ],
    faq: [
      {
        question: 'Comment faire passer une image sous un nombre de Ko ?',
        answer:
          "Saisissez la limite dans « Taille maximale (Ko) ». La qualité du JPG baisse juste assez. Si cela ne suffit pas, l'image perd aussi des pixels.",
      },
      {
        question: 'On me demande des pixels exacts. Que saisir ?',
        answer:
          "Ouvrez le cadenas et saisissez la largeur et la hauteur. Si la forme diffère, « Montrer l'image entière » ajoute du blanc autour et « Remplir la taille » coupe les côtés.",
      },
      {
        question: 'Toute image peut-elle devenir très légère ?',
        answer:
          "Presque toutes, mais au prix du détail. Si c'est impossible, vous recevez la version la plus petite et sa taille. Choisissez JPG, car la qualité d'un PNG ne se baisse pas.",
      },
      {
        question: 'Mon image est-elle envoyée sur un serveur ?',
        answer: 'Non. Elle est redimensionnée sur votre appareil.',
      },
    ],
    goodToKnow: [
      "JPG, PNG, WebP, GIF et BMP conviennent, et HEIC dans les navigateurs qui l'affichent, comme Safari. Vous recevez un JPG ou un PNG.",
      "Le lieu, la date et les données de l'appareil photo sont enlevés.",
      'Avec des pixels exacts et une limite très basse, le résultat peut avoir moins de pixels que demandé. Sa taille est affichée.',
      "Ici, 1 Ko fait 1 000 octets : le résultat passe donc aussi là où l'on en compte 1 024.",
    ],
  },
  name: 'Redimensionner une image',
  summary: 'Donne à une image des pixels exacts ou une limite, comme 100 Ko.',
  keywords: [
    'redimensionner image pixel',
    'changer la taille',
    'photo',
    'dimensions',
    'agrandir',
    'réduire image',
    'compresser image',
    'jpg',
    'png',
    'Ko',
    'poids',
  ],
  labels: {
    start: "Redimensionner l'image",
    working: 'Redimensionnement en cours…',
    done: 'Votre image est prête',
    options: {
      width: { label: 'Largeur (pixels)' },
      height: { label: 'Hauteur (pixels)' },
      kilobytes: { label: 'Taille maximale (Ko)' },
      fit: {
        label: 'Si la forme diffère',
        choices: { fit: "Montrer l'image entière", crop: 'Remplir la taille' },
        hints: { fit: "Ajoute de l'espace autour.", crop: 'Coupe les côtés.' },
      },
      format: {
        label: 'Format',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Léger. Le transparent devient blanc.',
          png: 'Exact, mais plus lourd. Garde la transparence.',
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
