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
      'Cliquez sur la page ou dans un champ et tapez.',
      'Signez sous « Signature ». Ajoutez, déplacez, pivotez ou supprimez des pages sous « Pages ».',
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: 'Puis-je changer le texte déjà présent dans le PDF ?',
        answer:
          "Oui, ligne par ligne, si la police du fichier contient chaque lettre saisie et s'il y a la place. Les scans, les images et le texte arabe ne peuvent pas être modifiés.",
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
        other: '{words} se trouve encore aux pages {pages}.',
      },
      lineLeftUnseen:
        'Le titre, un signet, un commentaire ou un champ de formulaire contient aussi {words}.',
      lineRedact: 'Pour supprimer des mots dans tout le fichier, utilisez « Caviarder un PDF ».',
      lineRefused:
        "Les nouvelles lignes ne s'affichaient pas correctement dans le fichier final. Modifiez moins de lignes ou gardez les anciennes.",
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
