import type { LocalContent, OptionLabels } from '../types.ts';

/** Options both compression tools have. */
export const extraLabels: Readonly<Record<string, OptionLabels>> = {
  grayscale: { label: 'Passer les images en niveaux de gris' },
  stripMetadata: { label: "Supprimer le titre, l'auteur et les autres métadonnées" },
};

export const compress: LocalContent = {
  page: {
    title: 'Compresser PDF gratuit en ligne - réduire la taille',
    description:
      'Compressez un PDF pour un e-mail ou un formulaire, et choisissez à quel point le réduire. Le texte reste net. Gratuit et sans inscription.',
    h1: 'Compresser un PDF',
    intro:
      "Pour réduire la taille d'un PDF, on allège ses images. Le texte reste net et se laisse rechercher, et vous comparez la première page avant de télécharger. Rien n'est envoyé sur Internet.",
    howTo: [
      'Ajoutez votre PDF.',
      'Choisissez un niveau. Équilibrée convient presque toujours.',
      'Cliquez sur Compresser le PDF, comparez et téléchargez.',
    ],
    faq: [
      {
        question: 'Quel niveau choisir ?',
        answer:
          "Équilibrée convient presque toujours et reste claire à l'écran (150 dpi). Prenez Légère pour imprimer (220 dpi), et Forte quand seule la taille compte (100 dpi).",
      },
      {
        question: 'De combien le fichier va-t-il diminuer ?',
        answer:
          'Cela dépend du fichier. Les scans et les PDF pleins de photos deviennent souvent bien plus légers. Un PDF de texte seul change à peine. Vous voyez les deux tailles avant de télécharger.',
      },
      {
        question: 'Puis-je compresser un PDF sans inscription ?',
        answer:
          "Oui, et sans donner d'adresse e-mail. Il n'y a pas non plus de nombre maximal de fichiers par jour.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Il est compressé sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Si le résultat n'est pas plus petit, vous recevez votre original.",
      'Un fichier protégé garde son mot de passe.',
      'Il vous faut une taille précise, comme moins de 200 Ko ? Utilisez « Compresser à une taille ».',
      'Les scans en noir et blanc, les zones transparentes et les pièces jointes ne sont pas touchés.',
      "Compressez une seule fois, à partir de l'original. Recommencer coûte de la qualité et fait gagner peu.",
    ],
  },
  name: 'Compresser un PDF',
  summary: "Réduit la taille d'un PDF. Le texte reste net.",
  keywords: [
    'réduire',
    'réduire taille pdf',
    'diminuer',
    'alléger',
    'plus petit',
    'moins lourd',
    'poids',
    'optimiser',
    'sans inscription',
    'e-mail',
  ],
  labels: {
    start: 'Compresser le PDF',
    working: 'Compression en cours…',
    done: 'Votre PDF est prêt',
    options: {
      preset: {
        label: 'Niveau de compression',
        choices: { light: 'Légère', balanced: 'Équilibrée', strong: 'Forte' },
        hints: {
          light: 'Les images restent nettes, même sur papier.',
          balanced: "Les images restent claires à l'écran. Pour les e-mails et les formulaires.",
          strong: 'Le plus petit fichier. Les images perdent du détail quand on zoome.',
        },
      },
      ...extraLabels,
    },
  },
  variants: {},
};
