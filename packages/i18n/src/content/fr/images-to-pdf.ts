import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  "Faites glisser les images pour les mettre dans l'ordre.",
  'Choisissez une taille de page et une marge.',
  'Cliquez sur Créer le PDF et téléchargez.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `${format} en PDF gratuit en ligne - convertir sans inscription`,
  h1: `Convertir ${format} en PDF`,
  intro: `Convertissez une ou plusieurs images ${format} en un PDF, une par page. ${line}`,
  howTo,
  ...own,
});

export const imagesToPdf: LocalContent = {
  page: {
    title: 'Convertir image en PDF gratuit - JPG, PNG et WebP',
    description:
      "Réunissez des images JPG, PNG et WebP dans un PDF, une par page et dans l'ordre de votre choix. Gratuit, sans inscription et sans rien envoyer.",
    h1: 'Convertir des images en PDF',
    intro:
      'Réunissez vos images dans un seul PDF, une par page. Les photos gardent leur qualité et sont dans le bon sens.',
    howTo,
    faq: [
      {
        question: 'Quelles images le convertisseur en PDF accepte-t-il ?',
        answer:
          "JPG, PNG, WebP, GIF et BMP. Les photos HEIC d'un iPhone fonctionnent dans les navigateurs qui savent les afficher, comme Safari. Dans les autres, enregistrez-les d'abord en JPG.",
      },
      {
        question: 'Mes photos perdent-elles en qualité ?',
        answer:
          'Pas en JPG ni en PNG : chaque pixel est conservé. Les WebP et les HEIC sont réenregistrés en haute qualité, et vous ne devriez pas voir de différence.',
      },
      {
        question: 'Puis-je mettre plusieurs images sur une page ?',
        answer: "Non. Chaque image a sa propre page, dans l'ordre de la liste.",
      },
      {
        question: 'Mes images sont-elles envoyées sur un serveur ?',
        answer: 'Non. Le PDF est créé sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Le lieu, la date et les données de l'appareil photo ne sont pas repris dans le PDF.",
      "Les zones transparentes le restent, et seule la première image d'un GIF animé est utilisée.",
      'De très grandes photos WebP et HEIC peuvent perdre un peu de résolution sur un téléphone.',
      'Le PDF est à peu près aussi lourd que ses images. Compressez-le ensuite si un formulaire limite la taille.',
    ],
  },
  name: 'Images en PDF',
  summary: 'Réunissez des images dans un seul PDF.',
  keywords: [
    'convertisseur image en pdf',
    'jpg en pdf',
    'jpeg',
    'png',
    'webp',
    'photo en pdf',
    'photos',
    'scanner',
  ],
  labels: {
    start: 'Créer le PDF',
    working: 'Création du PDF…',
    done: 'Votre PDF est prêt',
    options: {
      page: {
        label: 'Taille de page',
        choices: { image: "Comme l'image", a4: 'A4', letter: 'Letter' },
      },
      orientation: {
        label: 'Orientation',
        choices: { auto: 'Selon chaque image', portrait: 'Portrait', landscape: 'Paysage' },
      },
      margin: {
        label: 'Marge',
        choices: { none: 'Sans marge', small: 'Petite', large: 'Grande' },
      },
    },
  },
  variants: {
    jpg: variant(
      'JPG',
      picturesToPdfFacts.jpg,
      'Les photos sont ajoutées telles quelles, sans perte de qualité.',
    ),
    png: variant(
      'PNG',
      picturesToPdfFacts.png,
      'Tous les pixels et la transparence sont conservés.',
    ),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      "Utile pour les images enregistrées depuis un site web, que beaucoup de programmes n'ouvrent pas.",
    ),
  },
};
