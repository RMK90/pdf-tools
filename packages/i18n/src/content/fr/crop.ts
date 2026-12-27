import type { LocalContent } from '../types.ts';

export const crop: LocalContent = {
  page: {
    title: 'Rogner PDF gratuit en ligne - couper les marges',
    description:
      "Rognez les pages d'un PDF avec un cadre, avec des marges exactes ou selon leur contenu. La partie rognée est masquée, pas supprimée. Gratuit.",
    h1: 'Rogner un PDF',
    intro:
      "Ne laissez voir que la partie utile : tracez un cadre, ou ajustez chaque page à son contenu. Le reste est masqué, mais pas supprimé du fichier. Rien n'est envoyé sur Internet.",
    howTo: [
      'Tracez un cadre ou choisissez « Ajuster au contenu ».',
      'Donnez à une page son propre cadre avec « Cette page seulement ».',
      'Cliquez sur Rogner le PDF et téléchargez.',
    ],
    faq: [
      {
        question: 'La partie rognée est-elle supprimée ?',
        answer:
          "Non, elle est masquée et reste dans le fichier. Avec un éditeur de PDF, n'importe qui peut la retrouver : ne rognez pas pour cacher des données privées.",
      },
      {
        question: 'Comment enlever pour de bon la partie masquée ?',
        answer:
          'Convertissez le PDF rogné en images, puis faites-en un nouveau PDF. Son texte ne pourra plus être sélectionné.',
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
        question: "Comment sortir des pages d'un PDF ?",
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
  summary: 'Coupe les marges ou ajuste les pages à leur contenu.',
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
