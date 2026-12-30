import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'PDF en Excel gratuit - sans inscription',
    description:
      "Convertissez les tableaux d'un PDF en fichier Excel avec de vrais nombres, une feuille par tableau. Gratuit, sans inscription, et rien n'est envoyé.",
    h1: "Convertir les tableaux d'un PDF en Excel",
    intro:
      'Obtenez un fichier .xlsx pour faire vos calculs, avec une feuille par tableau ou tout sur une seule. Avant de commencer, vous voyez sur quelles pages des tableaux ont été trouvés.',
    howTo: [
      'Choisissez un PDF et regardez où sont ses tableaux.',
      'Cliquez sur Convertir en Excel.',
      'Comparez les pages indiquées, puis téléchargez le fichier.',
    ],
    faq: [
      {
        question: "Qu'est-ce qui n'est pas reconnu ?",
        answer:
          "Un tableau sans lignes entre ses cellules n'est souvent pas reconnu. Vous voyez sur quelles pages quelque chose ressemblait à un tableau, et vous pouvez convertir des pages entières.",
      },
      {
        question: 'Puis-je calculer avec les nombres ?',
        answer:
          'En général, oui. Les montants et les pourcentages deviennent des nombres. Les codes, les numéros de téléphone et ce qui commence par zéro restent du texte, pour ne perdre aucun chiffre.',
      },
      {
        question: 'Pourquoi certains nombres et dates restent-ils du texte ?',
        answer:
          "1.234 peut être un millier ou un nombre décimal, et 03/04/2026 une date de mars ou d'avril. Si ni le tableau ni le fichier ne permettent de trancher, la cellule reste du texte.",
      },
      {
        question: 'Puis-je convertir un PDF scanné ?',
        answer:
          'Pas directement. Un scan est une photo de la page, sans texte à convertir. Avant de commencer, vous voyez quelles pages sont des scans.',
        next: { text: "Pour rendre d'abord le scan interrogeable, utilisez {page}.", tool: 'ocr' },
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Il est converti sur votre appareil, et tout fonctionne hors ligne une fois le fichier ouvert.',
      },
    ],
    goodToKnow: [
      'Un PDF ne contient pas de formules. Un total devient un nombre, pas une somme.',
      "Les couleurs, les polices, les images et les graphiques sont laissés de côté. Les lignes d'en-tête sont en gras et figées.",
      "Si votre PDF demande un mot de passe à l'ouverture, le fichier Excel n'en demande pas.",
      'Un graphique avec un quadrillage peut être confondu avec un tableau. Supprimez sa feuille.',
      'Les cellules sont comparées au PDF, mais vérifiez vous-même les nombres importants.',
    ],
  },
  name: 'PDF en Excel',
  summary: "Convertissez les tableaux d'un PDF en fichier Excel.",
  keywords: [
    'pdf en xlsx',
    'convertir pdf en excel',
    'passer un pdf en excel',
    'tableau pdf en excel',
    'extraire un tableau de pdf',
    'tableur',
    'xlsx',
  ],
  labels: {
    start: 'Convertir en Excel',
    working: 'Conversion page par page…',
    done: 'Votre fichier Excel est prêt',
    options: {
      what: {
        label: 'Éléments à convertir',
        choices: {
          tables: 'Tableaux',
          rows: 'Pages entières',
        },
      },
      sheets: {
        label: 'Feuilles',
        choices: {
          each: 'Une par tableau',
          one: 'Sur une seule feuille',
        },
      },
    },
    says: {
      sheet: 'Page {page}',
      allTables: 'Tableaux',
      willTables: 'Chaque tableau aura sa feuille.',
      willOne: "Les tableaux seront sur une seule feuille, l'un sous l'autre.",
      willRows: 'Chaque page aura sa feuille, avec une ligne par ligne de texte.',
      looking: 'Recherche de tableaux',
      tables: 'Des tableaux ont été trouvés ici.',
      found: 'Absent du fichier Excel',
      nothing: "Aucun scan, aucun champ de formulaire et aucun caractère illisible n'a été trouvé.",
      unsure: "Ceci ressemblait à un tableau, mais n'a pas pu être lu comme tel.",
      scans: 'Le texte dans les images.',
      forms: 'Les champs de formulaire et ce qui y a été saisi.',
      unreadable: "Des caractères que le PDF n'identifie pas. D'autres symboles les remplacent.",
      pages: {
        one: 'Page {pages}',
        many: 'Pages {pages}',
        other: 'Pages {pages}',
      },
      noTables:
        "Aucun tableau n'a été trouvé. Vous pouvez convertir des pages entières : chaque ligne de texte devient une ligne du tableau, divisée en cellules aux espaces.",
      rowsToo:
        'Besoin du contenu de ces pages ? Convertissez des pages entières : chaque ligne de texte devient une ligne du tableau, divisée en cellules aux espaces.',
      asRows: 'Convertir des pages entières',
      noTablesTitle: "Aucun tableau n'a été trouvé",
      noTextTitle: 'Aucun texte à convertir',
      onlyScans: "Ces pages sont des images. Elles n'ont pas encore de texte à convertir.",
      empty: "Il n'y a pas de texte sur ces pages.",
      flattenFirst: "Pour garder les réponses, figez-les d'abord dans la page :",
      sheets: {
        one: 'Le fichier a {count} feuille.',
        many: 'Le fichier a {count} feuilles.',
        other: 'Le fichier a {count} feuilles.',
      },
      compared: 'Les cellules ont été comparées au PDF, page par page.',
      same: 'Aucune page ne diffère.',
      differs: 'Quelque chose dans les tableaux diffère du PDF ou manque. Comparez ces pages.',
      byFile:
        'Ici, 1.234 pouvait avoir deux sens, et le reste du fichier a tranché. Comparez ces pages.',
      shown: 'La page que vous voyez ici vient de votre PDF.',
    },
    scans: {
      readFirst: "Pour tirer d'abord le texte des images, choisissez-y de nouveau le fichier :",
    },
  },
  variants: {},
};
