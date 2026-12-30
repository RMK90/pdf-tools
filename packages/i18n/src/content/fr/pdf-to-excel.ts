import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'PDF en Excel gratuit - sans inscription',
    description:
      "Passez les tableaux d'un PDF dans un fichier Excel avec de vrais nombres, une feuille par tableau. Gratuit, sans inscription, et rien n'est envoyé.",
    h1: "Convertir les tableaux d'un PDF en Excel",
    intro:
      "Passez les tableaux d'un PDF en Excel (.xlsx) pour calculer avec leurs nombres. Chaque tableau a sa feuille, qui porte le numéro de sa page, ou vous les réunissez sur une seule feuille. Avant de commencer, vous voyez sur quelles pages des tableaux ont été trouvés.",
    howTo: [
      'Choisissez un PDF et regardez où sont ses tableaux.',
      'Cliquez sur Convertir en Excel.',
      'Comparez les pages indiquées, puis téléchargez le fichier.',
    ],
    faq: [
      {
        question: "Qu'est-ce qui ne passe pas ?",
        answer:
          "Un tableau sans lignes entre ses cellules n'est souvent pas reconnu. Vous voyez sur quelles pages quelque chose ressemblait à un tableau, et vous pouvez prendre des pages entières.",
      },
      {
        question: 'Puis-je calculer avec les nombres ?',
        answer:
          'En général, oui. Les montants et les pourcentages deviennent des nombres. Les codes, les numéros de téléphone et ce qui commence par zéro restent du texte, pour ne perdre aucun chiffre.',
      },
      {
        question: 'Pourquoi certains nombres et dates restent-ils du texte ?',
        answer:
          '1.234 peut être un millier ou une fraction, et 03/04/2026 mars ou avril. Si ni le tableau ni le fichier ne tranchent, la cellule reste du texte.',
      },
      {
        question: 'Puis-je convertir un PDF scanné ?',
        answer:
          'Pas directement. Un scan est une photo de la page, sans texte à reprendre. Vous voyez avant de commencer quelles pages sont dans ce cas.',
        next: { text: "Pour rendre d'abord le scan interrogeable, utilisez {page}.", tool: 'ocr' },
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Il est converti sur votre appareil, et tout fonctionne hors ligne une fois le fichier ouvert.',
      },
    ],
    goodToKnow: [
      'Un PDF ne contient pas de formules. Un total arrive comme un nombre, pas comme une somme.',
      'Les couleurs, les polices, les images et les graphiques sont laissés de côté. Les lignes de titre sont en gras et restent visibles.',
      "Si votre PDF s'ouvre avec un mot de passe, le fichier Excel s'ouvre sans.",
      'Un graphique avec un quadrillage peut passer pour un tableau. Supprimez sa feuille.',
      'Les cellules sont comparées au PDF, mais vérifiez vous-même les nombres importants.',
    ],
  },
  name: 'PDF en Excel',
  summary: "Convertit les tableaux d'un PDF en fichier Excel avec de vrais nombres.",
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
        label: 'Que prendre',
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
      willRows: 'Chaque page aura sa feuille, et chaque ligne sa rangée.',
      looking: 'Recherche de tableaux',
      tables: 'Des tableaux ont été trouvés ici.',
      found: 'Absent du fichier Excel',
      nothing: "Aucun scan, aucun champ de formulaire et aucune lettre illisible n'a été trouvé.",
      unsure: "Ceci ressemblait à un tableau, mais n'a pas pu être lu ainsi.",
      scans: 'Le texte dans les images.',
      forms: 'Les champs de formulaire et ce qui y a été saisi.',
      unreadable: "Des lettres que le PDF ne nomme pas. D'autres signes les remplacent.",
      pages: {
        one: 'Page {pages}',
        many: 'Pages {pages}',
        other: 'Pages {pages}',
      },
      noTables:
        "Aucun tableau n'a été trouvé. Vous pouvez prendre des pages entières : chaque ligne devient une rangée, coupée en cellules à ses espaces.",
      rowsToo:
        'Besoin de ce qui est sur ces pages ? Prenez des pages entières : chaque ligne devient une rangée, coupée en cellules à ses espaces.',
      asRows: 'Convertir des pages entières',
      noTablesTitle: "Aucun tableau n'a été trouvé",
      noTextTitle: "Il n'y a pas de texte à reprendre",
      onlyScans: "Ces pages sont des images. Elles n'ont pas encore de texte à reprendre.",
      empty: "Il n'y a pas de texte sur ces pages.",
      flattenFirst: "Pour garder les réponses, intégrez-les d'abord à la page :",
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
