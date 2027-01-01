import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Modifier un PDF en ligne gratuit - sans inscription',
    description:
      'Modifiez un PDF en ligne : ajoutez du texte, signez, remplissez un formulaire, déplacez ou supprimez des pages. Gratuit, sans rien envoyer.',
    h1: 'Modifier un PDF',
    intro:
      'Modifiez ou ajoutez du texte dans un PDF, ajoutez des pages, dessinez, signez, remplissez un formulaire et réorganisez les pages, puis enregistrez le tout dans un seul fichier.',
    howTo: [
      'Cliquez sur la page ou une ligne et tapez, ou dessinez sous « Dessin ».',
      'Signez sous « Signature ». Ajoutez, déplacez, pivotez ou supprimez des pages sous « Pages ».',
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: 'Puis-je changer ou cacher des mots déjà présents dans le PDF ?',
        answer:
          'Vous pouvez changer une ligne à la fois, sauf dans les scans, les images et le texte arabe. Vos ajouts ne cachent rien : les mots dessous peuvent être copiés. « Caviarder un PDF » les supprime définitivement.',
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
      "Ajouter, déplacer ou supprimer une page, ou n'en enregistrer que certaines, fait perdre les pièces jointes, le titre, l'auteur et les balises pour lecteurs d'écran.",
      "Les liens, les signets et les champs fonctionnent encore, aussi ceux d'un PDF ajouté. Un champ dont le nom est déjà pris reçoit un numéro.",
      "Le nouveau fichier garde le mot de passe du PDF d'origine, mais pas celui d'un PDF ajouté. Les signatures avec certificat ne sont plus valables.",
      "S'il manque une lettre à la police d'une ligne modifiée, la ligne prend une police proche. S'il n'y en a pas, elle reste telle quelle. Les suivantes ne bougent pas. Les champs de signature restent vides et les totaux ne sont pas calculés.",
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
    'ajouter des pages',
    'insérer une page',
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
      only: 'Pour modifier un texte déjà présent dans le fichier, choisissez sa ligne sous « Texte ».',
      keys: "Les flèches vont d'une page à l'autre et Entrée en ouvre une. Alt avec une flèche déplace la page, R la fait pivoter à droite, Maj+R à gauche, et Suppr la supprime.",
      needsOne: "Modifiez d'abord quelque chose.",
      tabForm: 'Formulaire',
      formHow: "Vous pouvez aussi écrire n'importe où en dehors des champs.",
      formNone:
        "Ce PDF n'a pas de champs à remplir. Avec « Texte », vous pouvez écrire n'importe où sur la page.",
      formKeys: 'Dans un formulaire, Tab passe au champ suivant et Espace coche une case.',
      permanent: 'Figer les réponses',
      // In “Text”, where the line above the page says what to do.
      lineHow: 'Cliquez sur une ligne pour modifier son texte.',
      lineHowTap: 'Touchez une ligne pour modifier son texte.',
      // Lines that are in the file already.
      lines: 'Lignes de cette page',
      lineKeys:
        "Les flèches vont d'une ligne à l'autre et Entrée en ouvre une. Ensuite, Entrée garde les nouveaux mots et Échap les anciens.",
      lineOther: 'Ligne qui ne peut pas être modifiée',
      lineField: 'Nouveau texte de cette ligne',
      lineDone: 'Terminé',
      lineKeep: "Garder l'ancienne ligne",
      lineUnfinished: "Terminez d'abord la ligne ouverte, ou gardez l'ancienne.",
      lineMissing:
        "La police de cette ligne ne contient pas {letters}. Écrivez-le autrement ou gardez l'ancienne ligne.",
      ownFontShown:
        'La police de cette ligne ne contient pas {letters}. Toute la ligne prend une police proche, comme vous le voyez à côté.',
      ownFontEarly:
        "Nos propres polices n'étaient pas encore chargées à l'ouverture du fichier. Rechargez la page, et cela marchera peut-être.",
      lineLong:
        "La partie soulignée ne tient pas ici. Raccourcissez-la ou gardez l'ancienne ligne.",
      lineFont: "Cette ligne ne peut pas être modifiée, car le résultat n'a pas pu être vérifié.",
      lineScript:
        'Seules les lignes en lettres latines, grecques ou cyrilliques peuvent être modifiées.',
      lineTurned: 'Le texte incliné ou en miroir ne peut pas être modifié.',
      lineScan:
        "Cette page est une image, ses mots ne peuvent donc pas être modifiés. « OCR PDF » permet d'y faire des recherches.",
      lineSigned:
        "Ce PDF contient une signature électronique. Elle n'est plus valable après une modification.",
      lineLeft: {
        one: '{words} se trouve encore à la page {pages}.',
        many: '{words} se trouve encore aux pages {pages}.',
        other: '{words} se trouve encore aux pages {pages}.',
      },
      lineLeftUnseen:
        'Le titre, un signet, un commentaire ou un champ de formulaire contient aussi {words}.',
      lineRedact: 'Pour supprimer des mots dans tout le fichier, utilisez « Caviarder un PDF ».',
      lineRefused:
        "Les nouvelles lignes ne s'affichaient pas correctement dans le fichier final. Modifiez moins de lignes ou gardez les anciennes.",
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
      readerView: 'Affichage',
      readerSearch: 'Rechercher',
      readerSearchFor: 'Rechercher dans le PDF',
      readerPrevious: 'Résultat précédent',
      readerNext: 'Résultat suivant',
      readerFound: '{at} sur {count}',
      readerSearching: 'Recherche…',
      readerNone: 'Absent du texte de ce PDF',
      readerNoText: "Ce PDF n'a pas de texte où chercher. C'est peut-être un scan.",
      readerContents: 'Sommaire',
      readerNoContents: "Ce PDF n'a pas de sommaire.",
      readerGoTo: 'Aller à la page {page}',
      readerLink: 'Lien',
      readerAddress: 'Lien vers {address}',
      readerAddressHow: 'Ce lien mène hors du PDF. Copiez-le et ouvrez-le dans un nouvel onglet.',
      readerCopy: 'Copier le lien',
      readerHelp:
        'Faites glisser la souris sur des mots pour les copier. Ctrl+F recherche, et Ctrl avec plus, moins ou 0 change le zoom. Page préc. et Page suiv. font défiler, Début et Fin vont à la première et à la dernière page. Pour imprimer, enregistrez le fichier et imprimez-le ensuite.',
      // Pages from elsewhere, and pages as a file of their own.
      addPages: 'Ajouter des pages',
      addWhere: 'Emplacement',
      addBefore: 'Avant la page {page}',
      addAfter: 'Après la page {page}',
      addBlank: 'Page blanche',
      addFiles: 'PDF ou images',
      addOut: "Ne pas l'ajouter",
      addLocked: "Saisissez le mot de passe du PDF ajouté, ou ne l'ajoutez pas.",
      addName: 'Page ajoutée, en position {position}',
      addDone: {
        one: '{count} page ajoutée.',
        many: '{count} pages ajoutées.',
        other: '{count} pages ajoutées.',
      },
      addSave: 'Enregistrer certaines pages',
      addSaveHow:
        'Cochez les petites pages ou tapez leurs numéros. Elles forment un nouveau PDF, avec tout ce que vous y avez ajouté.',
      addSaveNow: 'Enregistrer en nouveau PDF',
      addPick: 'Sélectionner la page {page}',
    },
  },
  variants: {},
};
