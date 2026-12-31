import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Modifier un PDF en ligne gratuit - sans inscription',
    description:
      'Modifiez un PDF en ligne : ajoutez du texte, signez, remplissez un formulaire, déplacez ou supprimez des pages. Gratuit, sans rien envoyer.',
    h1: 'Modifier un PDF',
    intro:
      "Ajoutez du texte, signez, remplissez un formulaire et réorganisez les pages d'un PDF, puis enregistrez le tout dans un seul fichier.",
    howTo: [
      'Cliquez sur la page ou dans un champ et tapez, ou dessinez sous « Dessin ».',
      'Signez sous « Signature », et déplacez, pivotez ou supprimez des pages sous « Pages ».',
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: 'Puis-je cacher des mots en dessinant dessus ?',
        answer:
          'Non. Les dessins, images et tampons sont posés sur la page, et les mots dessous peuvent encore être copiés. Pour les supprimer, utilisez « Caviarder un PDF ».',
      },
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
      "Jusqu'à 500 textes et signes et 500 dessins par fichier, et 1 000 caractères par zone de texte ou note.",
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
    'dessiner sur un pdf',
    'annoter un pdf',
    'commenter',
    'surligner',
    'tampon',
    'ajouter un qr code',
    'ajouter une image à un pdf',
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
      // Drawing over the pages.
      tabDraw: 'Dessin',
      drawWith: 'Outil',
      drawSelect: 'Sélection',
      drawPen: 'Stylo',
      drawLine: 'Ligne',
      drawArrow: 'Flèche',
      drawBox: 'Rectangle',
      drawOval: 'Ovale',
      drawNote: 'Note',
      drawImage: 'Image',
      drawStamp: 'Tampon',
      drawCode: 'QR code',
      drawWidth: 'Épaisseur',
      drawThin: 'Fin',
      drawMedium: 'Moyen',
      drawThick: 'Épais',
      drawFill: 'Remplissage',
      drawNoFill: 'Aucun',
      drawYellow: 'Jaune',
      drawGreen: 'Vert',
      drawBlue: 'Bleu',
      drawPink: 'Rose',
      drawPenHow: 'Dessinez sur la page à la souris, au stylet ou au doigt.',
      drawShapeHow: 'Faites glisser sur la page pour dessiner.',
      drawNoteHow: 'Choisissez un endroit sur la page et écrivez votre note.',
      drawAddHow: 'Choisissez quoi ajouter, puis faites-le glisser à sa place.',
      drawCodeHow: "Saisissez une adresse. Le téléphone l'ouvre en scannant le code.",
      drawSelectHow: 'Sélectionnez un dessin pour le déplacer, le modifier ou le retirer.',
      drawHides:
        'Cela ne cache rien : les mots dessous peuvent encore être copiés. « Caviarder un PDF » les supprime.',
      drawNoteText: 'Votre note',
      drawNoteNamed: 'Note : {text}',
      drawEmptyNote: 'Une note est vide. Écrivez-y quelque chose ou retirez-la.',
      drawApproved: 'Approuvé',
      drawPaid: 'Payé',
      drawDraft: 'Brouillon',
      drawToday: 'Date du jour',
      drawOwnStamp: 'Image de votre tampon',
      drawChooseImage: 'Choisir une image',
      drawImageNumber: 'Image {number}',
      drawLink: 'Adresse web ou e-mail',
      drawAddCode: 'Ajouter le QR code',
      drawNoLink: 'Saisissez une adresse web, comme example.com, ou une adresse e-mail.',
      drawLongLink:
        "Cette adresse est trop longue pour un QR code qu'un téléphone peut scanner. Utilisez-en une plus courte.",
      drawTooMany:
        "Un fichier peut contenir jusqu'à {count} dessins. Retirez-en un pour en ajouter un autre.",
    },
  },
  variants: {},
};
