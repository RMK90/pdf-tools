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
    intro: `Réduisez une photo à ${size} ou moins, avec la meilleure qualité possible.`,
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
    intro: `Obtenez une image d'exactement ${String(width)} pixels de large et ${String(height)} de haut. Affichez-la en entier avec de l'espace autour, ou remplissez le cadre et coupez les côtés.`,
    howTo: [
      "Si les proportions diffèrent, affichez l'image entière ou remplissez le cadre.",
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
      'Fixez une taille exacte en pixels, une limite en Ko, ou les deux. Avec une limite, vous obtenez la meilleure qualité possible.',
    howTo: [
      'Saisissez une taille en pixels, une limite en Ko, ou les deux.',
      "Cliquez sur Redimensionner l'image, comparez et téléchargez.",
    ],
    faq: [
      {
        question: "Comment réduire le poids d'une image en Ko ?",
        answer:
          "Saisissez la limite dans « Taille maximale (Ko) ». La qualité du JPG baisse juste assez. Si cela ne suffit pas, l'image perd aussi des pixels.",
      },
      {
        question: 'Comment redimensionner une image au pixel près ?',
        answer:
          "Ouvrez le cadenas et saisissez la largeur et la hauteur. Si les proportions diffèrent, « Afficher l'image entière » ajoute du blanc autour et « Remplir le cadre » coupe les côtés.",
      },
      {
        question: "Puis-je compresser une image à n'importe quelle taille ?",
        answer:
          "Presque toujours, mais elle perd des détails. Si c'est impossible, vous obtenez la version la plus petite et sa taille. Choisissez JPG, car la qualité d'un PNG ne se baisse pas.",
      },
      {
        question: 'Mon image est-elle envoyée sur un serveur ?',
        answer: 'Non. Elle est redimensionnée sur votre appareil.',
      },
    ],
    goodToKnow: [
      "JPG, PNG, WebP, GIF et BMP conviennent, et HEIC dans les navigateurs qui l'affichent, comme Safari. Vous obtenez un JPG ou un PNG.",
      "Le lieu, la date et les données de l'appareil photo sont supprimés.",
      'Avec des pixels exacts et une limite très basse, le résultat peut avoir moins de pixels que demandé. Sa taille est affichée.',
      "Ici, 1 Ko fait 1 000 octets : le résultat est donc accepté aussi là où l'on en compte 1 024.",
    ],
  },
  name: 'Redimensionner une image',
  summary: "Changez les dimensions ou le poids d'une image.",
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
        label: 'Si les proportions diffèrent',
        choices: { fit: "Afficher l'image entière", crop: 'Remplir le cadre' },
        hints: { fit: "Ajoute de l'espace autour.", crop: 'Coupe les côtés.' },
      },
      format: {
        label: 'Format',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Léger. La transparence devient blanche.',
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
