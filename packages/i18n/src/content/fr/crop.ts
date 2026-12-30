import type { LocalContent } from '../types.ts';

export const crop: LocalContent = {
  page: {
    title: 'Rogner PDF gratuit en ligne - couper les marges',
    description:
      "Rognez les pages d'un PDF avec un cadre, avec des marges exactes ou selon leur contenu. La partie rognée est masquée, pas supprimée. Gratuit.",
    h1: 'Rogner un PDF',
    intro:
      'Tracez un cadre autour de la partie utile, ou ajustez chaque page à son contenu. Le reste est masqué, pas supprimé du fichier.',
    howTo: [
      'Tracez un cadre ou choisissez « Ajuster au contenu ».',
      'Donnez à une page son propre cadre avec « Cette page seulement ».',
      'Cliquez sur Rogner le PDF et téléchargez.',
    ],
    faq: [
      {
        question: 'La partie rognée est-elle supprimée ?',
        answer:
          "Non, elle est masquée et reste dans le fichier. N'importe qui peut la réafficher avec un éditeur de PDF : ne rognez pas pour cacher des données privées.",
      },
      {
        question: 'Comment supprimer définitivement la partie masquée ?',
        answer:
          'Convertissez le PDF rogné en images, puis créez un nouveau PDF avec ces images. Son texte ne pourra plus être sélectionné.',
        next: {
          text: 'Pour supprimer des données privées du fichier lui-même : {page}',
          tool: 'redact',
        },
      },
      {
        question: "Pourquoi mon scan ne s'ajuste-t-il pas ?",
        answer:
          'Les bords sombres et les taches comptent comme du contenu. Tracez un cadre ou saisissez des marges exactes.',
      },
      {
        question: "Comment enregistrer seulement certaines pages d'un PDF ?",
        answer:
          "Utilisez « Extraire des pages d'un PDF ». Rogner change seulement ce qu'on voit de chaque page.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Il est rogné sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Le cadre s'adapte à chaque page : un seul suffit pour des tailles différentes. Les marges exactes sont les mêmes partout.",
      'Ajustée à son contenu, chaque page a sa propre taille. Les pages vides ne changent pas.',
    ],
  },
  name: 'Rogner les pages',
  summary: "Coupez les marges des pages d'un PDF.",
  keywords: [
    'recadrer',
    'couper les marges',
    'enlever les marges',
    'bords',
    'espace blanc',
    'découper',
  ],
  labels: {
    start: 'Rogner le PDF',
    working: 'Rognage en cours…',
    done: 'Votre PDF est prêt. La partie rognée est masquée, pas supprimée.',
    options: {
      top: { label: 'Haut en mm' },
      right: { label: 'Droite en mm' },
      bottom: { label: 'Bas en mm' },
      left: { label: 'Gauche en mm' },
      space: { label: 'Espace autour du contenu en mm' },
    },
  },
  variants: {},
};
