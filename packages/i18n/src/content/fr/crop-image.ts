import type { LocalContent } from '../types.ts';
import { idPhotoPages } from './id-photo-pages.ts';

export const cropImage: LocalContent = {
  page: {
    title: 'Rogner image en ligne gratuit - sur mesure ou en rond',
    description:
      'Rognez une image avec un cadre ou à une taille exacte, en pixels ou en centimètres. En rond aussi. Gratuit, et votre photo ne quitte pas votre appareil.',
    h1: 'Rogner une image',
    intro:
      'Tracez un cadre autour de la partie à garder, ou choisissez un carré, un cercle ou une taille exacte comme 4 × 6 cm.',
    howTo: [
      "Tracez un cadre et faites glisser ses coins pour l'ajuster.",
      'Ou choisissez une forme ou une taille, comme Carré ou 4 × 6 cm.',
      "Cliquez sur Rogner l'image et téléchargez.",
    ],
    faq: [
      {
        question: 'Comment rogner une photo en 4 × 6 cm ?',
        answer:
          "Choisissez « 4 × 6 cm » et déplacez le cadre. L'image est enregistrée à 300 dpi : imprimée à sa taille réelle, elle a ces dimensions.",
      },
      {
        question: 'Comment rogner une image en rond ?',
        answer:
          'Choisissez Cercle. Vous obtenez un PNG aux coins transparents, ce que le JPG ne permet pas.',
      },
      {
        question: 'La photo perd-elle en qualité ?',
        answer:
          'Pas avec une forme libre ou fixe : les pixels conservés ne changent pas. Avec une taille exacte, un petit cadre doit être agrandi, et un message vous prévient.',
      },
      {
        question: "Puis-je m'en servir pour une photo d'identité ?",
        answer:
          "Vous obtenez la taille choisie, rien de plus. Les règles changent selon les pays : vérifiez ce qu'on vous demande.",
      },
      {
        question: 'Mon image est-elle envoyée sur un serveur ?',
        answer: 'Non. Elle est rognée sur votre appareil.',
      },
    ],
    goodToKnow: [
      "La partie coupée n'est pas dans le nouveau fichier, ni le lieu et les données de l'appareil photo. Votre original ne change pas.",
      'Au clavier, Tab mène au cadre, les flèches le déplacent et Maj avec une flèche change sa taille.',
    ],
  },
  name: 'Rogner une image',
  summary: 'Recadrez une photo selon une forme ou une taille exacte.',
  keywords: [
    'rogner image rond',
    'recadrer photo',
    'recadrer',
    'découper',
    'ronde',
    'carrée',
    '4x6',
    'couper',
    "photo d'identité",
  ],
  labels: {
    start: "Rogner l'image",
    working: 'Rognage en cours…',
    done: 'Votre image est prête',
    options: {
      shape: {
        label: 'Forme et taille',
        choices: {
          free: 'Libre',
          '1x1': 'Carré',
          '4x5': '4:5',
          '3x2': '3:2',
          '16x9': '16:9',
          '9x16': '9:16',
          round: 'Cercle',
          '4x6cm': '4 × 6 cm',
          cm: 'Centimètres',
          pixels: 'Pixels',
        },
      },
      widthCm: { label: 'Largeur en centimètres' },
      heightCm: { label: 'Hauteur en centimètres' },
      width: { label: 'Largeur en pixels' },
      height: { label: 'Hauteur en pixels' },
      format: {
        label: 'Format',
        choices: { same: "Le même que l'original", jpg: 'JPG', png: 'PNG' },
      },
    },
  },
  variants: idPhotoPages,
};
