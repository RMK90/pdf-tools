import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Modifier un PDF en ligne gratuit - sans inscription',
    description:
      'Modifiez un PDF en ligne : ajoutez du texte, signez, remplissez un formulaire, déplacez ou supprimez des pages. Gratuit, sans rien envoyer.',
    h1: 'Modifier un PDF',
    intro:
      "Ajoutez du texte, signez, remplissez un formulaire et réorganisez les pages d'un PDF, puis enregistrez le tout dans un seul fichier. Vos ajouts restent en place si vous déplacez ou pivotez la page.",
    howTo: [
      'Cliquez sur la page ou dans un champ et tapez.',
      'Signez sous « Signature », et déplacez, pivotez ou supprimez des pages sous « Pages ».',
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: 'Puis-je changer le texte déjà présent dans le PDF ?',
        answer:
          "Non. Vous pouvez ajouter du texte, mais les mots et les images déjà présents dans le fichier restent tels quels. Pour changer un mot, corrigez le document d'origine et enregistrez-le à nouveau en PDF.",
      },
      {
        question: "Que devient ce que j'ai ajouté si je déplace la page ?",
        answer:
          'Vos ajouts suivent la page et gardent leur place. Si vous pivotez la page, le texte tourne avec elle. Le texte ajouté ensuite est droit.',
      },
      {
        question: 'Puis-je revenir en arrière ?',
        answer:
          "Oui. « Annuler » défait la dernière action et « Rétablir » la refait. Vous pouvez revenir jusqu'à 100 étapes en arrière.",
      },
      {
        question: 'Est-ce une signature électronique avec certificat ?',
        answer:
          "Non, elle est visuelle, comme de l'encre sur du papier. Elle disparaît quand vous choisissez un autre fichier ou fermez la page.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Tout se passe sur votre appareil. Vos ajouts disparaissent quand vous fermez la page : enregistrez avant.',
      },
    ],
    goodToKnow: [
      "Déplacer ou supprimer une page fait perdre les pièces jointes, le titre, l'auteur et les balises pour lecteurs d'écran. Les autres changements les conservent.",
      "Les liens, les signets et les champs fonctionnent encore après un déplacement. Ceux d'une page supprimée partent avec elle.",
      "Si le PDF est protégé par un mot de passe, le nouveau fichier garde le même. Une signature avec certificat déjà présente n'est plus valable.",
      "Les champs de signature restent vides et les totaux d'un formulaire ne sont pas calculés. Saisissez-les vous-même.",
      "Jusqu'à 500 textes et signes par fichier et 1 000 caractères par zone de texte.",
    ],
  },
  name: 'Modifier un PDF',
  summary: 'Ajoutez du texte, signez et réorganisez les pages.',
  keywords: [
    'éditeur pdf',
    'éditer pdf',
    'modifier pdf',
    'changer',
    'écrire sur un pdf',
    'déplacer des pages',
    'pivoter et supprimer des pages',
    'signer et modifier',
    'modifier pdf en ligne',
  ],
  labels: {
    start: 'Enregistrer',
    working: 'Enregistrement…',
    done: 'Votre PDF est prêt',
    options: {},
    says: {
      tabs: 'Que voulez-vous faire ?',
      tabText: 'Texte',
      tabSign: 'Signature',
      pages: 'Pages',
      only: 'Les mots déjà présents dans le fichier ne peuvent pas être modifiés.',
      keys: "Les flèches vont d'une page à l'autre et Entrée en ouvre une. Alt avec une flèche déplace la page, R la fait pivoter à droite, Maj+R à gauche, et Suppr la supprime.",
      needsOne: "Modifiez d'abord quelque chose.",
      tabForm: 'Formulaire',
      formHow: "Vous pouvez aussi écrire n'importe où en dehors des champs.",
      formNone:
        "Ce PDF n'a pas de champs à remplir. Avec « Texte », vous pouvez écrire n'importe où sur la page.",
      formKeys: 'Dans un formulaire, Tab passe au champ suivant et Espace coche une case.',
      permanent: 'Figer les réponses',
    },
  },
  variants: {},
};
