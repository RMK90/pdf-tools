import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
import { unitText } from './units.ts';
import { documentSizes, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const size = `${String(amount)} ${unitText[unit]}`;
  const own = compressSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return {
    title: `Compresser PDF à ${size} en ligne gratuit`,
    h1: `Compresser un PDF à ${size}`,
    intro: `Obtenez un PDF de ${size} ou moins, avec la meilleure qualité possible. Le texte, les liens et les signets restent intacts.`,
    howTo: [
      `Laissez la taille à ${size} ou saisissez-en une autre.`,
      'Cliquez sur Compresser le PDF, comparez et téléchargez.',
    ],
    ...own,
  };
};

export const compressToSize: LocalContent = {
  page: {
    title: 'Compresser PDF à une taille précise - de 100 Ko à 10 Mo',
    description:
      'Compressez vos PDF à la taille demandée par un formulaire, comme 200 Ko ou 1 Mo. Vous obtenez la meilleure qualité possible. Gratuit et sans inscription.',
    h1: 'Compresser un PDF à une taille précise',
    intro:
      'Saisissez une limite en Ko ou en Mo et obtenez la meilleure qualité qui la respecte. Le texte reste net et peut toujours être recherché.',
    howTo: [
      'Saisissez la taille maximale, en Ko ou en Mo.',
      'Cliquez sur Compresser le PDF, comparez et téléchargez.',
    ],
    faq: [
      {
        question: 'Puis-je compresser un PDF à 1 Mo exactement ?',
        answer:
          "Vous obtenez un fichier de la taille saisie ou un peu moins. Si la limite ne peut pas être respectée, un message vous l'indique.",
      },
      {
        question: 'Que se passe-t-il si mon PDF ne peut pas atteindre une certaine taille ?',
        answer:
          'Vous obtenez la version la plus petite et voyez sa taille. Essayez les niveaux de gris ou divisez le PDF en deux. Transformer chaque page en image est le dernier recours.',
      },
      {
        question: "1 Mo, c'est 1 000 ou 1 024 Ko ?",
        answer:
          'Ici, 1 Ko fait 1 000 octets et 1 Mo fait 1 000 Ko. Les sites qui comptent en 1 024 acceptent un peu plus : votre fichier y est donc accepté aussi.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Toutes les versions sont créées et mesurées sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Jusqu'à cinq versions sont créées, et vous obtenez la meilleure sous la limite. Si votre fichier la respecte déjà, ses images ne sont pas modifiées.",
      'Les images descendent au plus bas à 72 dpi. Le texte, les polices et les dessins ne diminuent pas : certains fichiers ne peuvent pas devenir très petits.',
      'Transformer les pages en images supprime les liens, les commentaires et les champs, et le texte ne peut plus être sélectionné ni recherché.',
      'Un fichier protégé garde son mot de passe.',
    ],
  },
  name: 'Compresser à une taille',
  summary: 'Compressez un PDF à la taille de votre choix.',
  keywords: [
    'réduire à',
    'limite',
    'taille exacte',
    'taille maximale',
    '100 Ko',
    '200 Ko',
    '300 Ko',
    '500 Ko',
    '1 Mo',
    '2 Mo',
    '3 Mo',
    '5 Mo',
    '10 Mo',
    'kilo-octets',
    'mégaoctets',
    'moins lourd',
  ],
  labels: {
    start: 'Compresser le PDF',
    working: 'Compression en cours…',
    done: 'Votre PDF est prêt',
    options: {
      target: { label: 'Taille maximale' },
      unit: { label: 'Unité', choices: { kb: unitText.KB, mb: unitText.MB } },
      ...extraLabels,
    },
  },
  variants: Object.fromEntries(
    documentSizes.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
  ),
};
