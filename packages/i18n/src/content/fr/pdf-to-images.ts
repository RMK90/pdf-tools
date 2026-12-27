import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  'Cliquez sur les pages voulues, ou gardez-les toutes.',
  'Choisissez une résolution.',
  'Cliquez sur Convertir en images et téléchargez.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `PDF en ${format} gratuit en ligne - convertir sans inscription`,
  h1: `Convertir PDF en ${format}`,
  intro: `Transformez chaque page de votre PDF en image ${format}. ${line} Rien n'est envoyé sur Internet.`,
  howTo,
  ...own,
});

export const pdfToImages: LocalContent = {
  page: {
    title: 'Convertir PDF en image gratuit - PDF en JPG ou PNG',
    description:
      "Convertissez les pages d'un PDF en images JPG ou PNG, jusqu'à 300 dpi. Toutes, ou seulement celles de votre choix. Gratuit et sans inscription.",
    h1: 'Convertir un PDF en images',
    intro:
      "Convertissez un PDF en images de haute qualité : toutes les pages, ou seulement celles de votre choix, en JPG ou en PNG. Rien n'est envoyé sur Internet.",
    howTo: [
      'Choisissez les pages, ou gardez-les toutes.',
      'Choisissez JPG ou PNG et une résolution.',
      'Cliquez sur Convertir en images et téléchargez.',
    ],
    faq: [
      {
        question: 'JPG ou PNG ?',
        answer:
          'JPG pour les photos et les scans : les fichiers sont légers. PNG pour le texte et les dessins : les bords sont nets, mais les fichiers plus lourds.',
      },
      {
        question: 'Quelle résolution me faut-il ?',
        answer:
          "150 dpi donne une image nette sur la plupart des écrans. Prenez 300 dpi pour imprimer, et 72 dpi pour un simple coup d'œil.",
      },
      {
        question: "Puis-je récupérer ainsi les photos d'un PDF ?",
        answer:
          "Non. Vous recevez une image de chaque page entière, pas les photos qu'elle contient.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Les images sont créées sur votre appareil.',
      },
    ],
    goodToKnow: [
      'Les très grandes pages, comme les affiches, peuvent dépasser la mémoire du navigateur à 300 dpi. Une résolution plus basse aide.',
      'Dans une image, le texte ne se sélectionne pas, ne se recherche pas, et les liens ne marchent plus. Gardez le PDF.',
      'Les pages ont toujours un fond blanc, même en PNG.',
      "Les réponses d'un formulaire et les commentaires d'une page sont visibles dans son image.",
    ],
  },
  name: 'PDF en images',
  summary: "Enregistre les pages d'un PDF en JPG ou en PNG.",
  keywords: [
    'pdf en image haute qualité',
    'pdf en jpg',
    'pdf en png',
    'jpeg',
    'photo',
    'exporter',
    'transformer',
  ],
  labels: {
    start: 'Convertir en images',
    working: 'Conversion en cours…',
    done: 'Vos images sont prêtes',
    options: {
      format: {
        label: 'Format',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: { jpg: 'Léger. Pour les photos et les scans.', png: 'Exact, mais plus lourd.' },
      },
      dpi: {
        label: 'Résolution',
        choices: { '72': '72 dpi', '150': '150 dpi', '300': '300 dpi' },
        hints: {
          '72': "Pour un coup d'œil à l'écran.",
          '150': 'Nette sur la plupart des écrans.',
          '300': 'Pour imprimer.',
        },
      },
    },
  },
  variants: {
    jpg: variant('JPG', pdfToPicturesFacts.jpg, "Un JPG est léger et s'ouvre partout."),
    png: variant('PNG', pdfToPicturesFacts.png, 'Le PNG garde le texte et les dessins nets.'),
  },
};
