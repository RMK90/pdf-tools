import type { LocalContent } from '../types.ts';

export const metadata: LocalContent = {
  page: {
    title: "Supprimer ou modifier les métadonnées d'un PDF",
    description:
      "Supprimez les métadonnées d'un PDF avant de le partager, ou modifiez son titre, son auteur, son sujet et ses mots-clés. Gratuit et sans inscription.",
    h1: "Modifier ou supprimer les métadonnées d'un PDF",
    intro:
      'Voyez qui a créé un fichier, quand et avec quel programme. Modifiez ces informations, ou supprimez-les toutes.',
    howTo: [
      'Modifiez titre, auteur, sujet ou mots-clés, ou choisissez « Tout supprimer ».',
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: "Puis-je effacer toutes les métadonnées d'un PDF ?",
        answer:
          "Oui, avec « Tout supprimer » : titre, auteur, sujet, mots-clés, dates et programme utilisé. Les données d'appareil photo et de retouche des pages et des images sont supprimées aussi.",
      },
      {
        question: "Qu'est-ce qui n'est pas supprimé ?",
        answer:
          'Ce qui est sur les pages : les noms dans le texte, les signatures, les commentaires avec leur auteur, les champs, les signets et les pièces jointes. Vérifiez-les avant de partager le fichier.',
        next: {
          text: 'Pour voir les commentaires, pièces jointes et textes cachés, et les supprimer : {page}',
          tool: 'inspect',
        },
      },
      {
        question:
          "Pourquoi un autre programme pour lire les métadonnées d'un PDF affiche-t-il un autre titre ?",
        answer:
          "Certains fichiers gardent le titre à deux endroits, et chaque programme en lit un. Après l'enregistrement ici, il ne reste que celui que vous voyez.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Il est lu et modifié sur votre appareil.',
      },
    ],
    goodToKnow: [
      'Les pages ont exactement le même aspect ensuite.',
      "Le nom du fichier n'est pas modifié. Il peut encore contenir un nom ou une date : renommez le fichier si besoin.",
      "Une signature numérique n'est plus valable, et un fichier PDF/A perd sa mention PDF/A.",
      'Pour supprimer des noms qui figurent sur les pages, utilisez « Caviarder un PDF ».',
      'Laissez un champ vide pour ne supprimer que cette information.',
    ],
  },
  name: 'Modifier les métadonnées',
  summary: "Modifiez ou supprimez les métadonnées d'un PDF.",
  keywords: [
    'lire métadonnées pdf',
    'effacer métadonnées pdf',
    'propriétés',
    'auteur',
    'titre',
    'confidentialité',
    'informations cachées',
  ],
  labels: {
    start: 'Enregistrer',
    working: 'Enregistrement…',
    done: 'Votre PDF est prêt',
    options: {
      what: {
        label: 'Que faire ?',
        choices: { edit: 'Modifier les métadonnées', remove: 'Tout supprimer' },
      },
    },
  },
  variants: {},
};
