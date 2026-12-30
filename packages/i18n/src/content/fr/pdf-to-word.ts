import type { LocalContent, Question } from '../types.ts';

/** Answers that are true with the layout and without it. */
const scanned: Question = {
  question: 'Puis-je convertir un PDF scanné ?',
  answer:
    'Pas directement. Un scan est une photo de la page, sans texte à modifier. Vous voyez avant de commencer quelles pages sont dans ce cas.',
  next: { text: 'Si votre PDF est un scan, utilisez {page}.', tool: 'pdf-to-word/scan' },
};
const further: Question = {
  question: 'Passer un PDF en Word en ligne, est-ce gratuit ?',
  answer:
    'Oui, sans compte et sans rien installer. Pour ouvrir le résultat, il vous faut un programme qui lit les fichiers .docx.',
};
const last: Question = {
  question: 'Mon fichier est-il envoyé sur un serveur ?',
  answer:
    'Non. Il est converti sur votre appareil, et tout fonctionne hors ligne une fois le fichier ouvert.',
};
const limits = [
  "Les liens et les commentaires sont laissés de côté. Les mots d'un lien restent.",
  'Les graphiques dessinés avec des lignes sont laissés de côté. Seuls leurs mots suivent.',
  "Si votre PDF s'ouvre avec un mot de passe, le fichier Word s'ouvre sans.",
  'Le texte est comparé au PDF, mais pas son ordre. Vérifiez vous-même les noms, les nombres et les tableaux.',
];

export const pdfToWord: LocalContent = {
  page: {
    title: 'PDF en Word gratuit - modifiable, sans inscription',
    description:
      "Obtenez un fichier Word modifiable à partir d'un PDF, avec titres, listes, tableaux et images. Gratuit, sans inscription, et rien n'est envoyé.",
    h1: 'Convertir un PDF en Word modifiable',
    intro:
      'Passez un PDF en Word (.docx) pour en modifier le texte. Les titres, les listes, les tableaux et les images suivent. Avant de commencer, vous voyez quelles pages contiennent ce que Word ne peut pas reprendre.',
    howTo: [
      'Choisissez un PDF et regardez ce qui sera laissé de côté.',
      'Cliquez sur Convertir en Word.',
      'Comparez les pages indiquées, puis téléchargez le fichier.',
    ],
    faq: [
      {
        question: 'Le fichier Word ressemblera-t-il à mon PDF ?',
        answer:
          'Pas tout à fait. Vous recevez du texte à modifier : les polices changent, et les lignes et les pages se coupent ailleurs. Gardez le PDF si la mise en page compte.',
      },
      scanned,
      {
        question: 'Que deviennent les tableaux ?',
        answer:
          "Un tableau dont les cellules sont entourées de lignes devient un tableau Word. D'autres deviennent souvent des lignes avec des tabulations, et vous voyez sur quelles pages.",
      },
      further,
      last,
    ],
    goodToKnow: [
      'Les en-têtes, les pieds de page et les numéros de page sont laissés de côté. Vous pouvez les remettre dans Word.',
      ...limits,
    ],
  },
  name: 'PDF en Word',
  summary: 'Convertit un PDF en fichier Word dont le texte se modifie.',
  keywords: [
    'pdf en docx',
    'convertir pdf en word',
    'pdf en word gratuit en ligne',
    'passer un pdf en word',
    'modifier un pdf dans word',
    'docx',
  ],
  labels: {
    start: 'Convertir en Word',
    working: 'Conversion page par page…',
    done: 'Votre fichier Word est prêt',
    options: {},
    says: {
      text: 'Vous recevez du texte à modifier. Les polices changent, et les lignes et les pages se coupent ailleurs.',
      looking: 'Recherche de ce que Word ne peut pas reprendre',
      found: 'Absent du fichier Word',
      nothing: "Aucun scan, aucun champ de formulaire et aucune lettre illisible n'a été trouvé.",
      scans: 'Le texte dans les images. Il reste une image.',
      forms: 'Les champs de formulaire et ce qui y a été saisi.',
      unreadable: "Des lettres que le PDF ne nomme pas. D'autres signes les remplacent.",
      pages: { one: 'Page {pages}', many: 'Pages {pages}', other: 'Pages {pages}' },
      onlyScans: "Ces pages sont des images. Elles n'ont pas encore de texte à modifier.",
      empty: "Il n'y a pas de texte sur ces pages.",
      flattenFirst: "Pour garder les réponses, intégrez-les d'abord à la page :",
      compared: 'Le texte du fichier Word a été comparé au PDF, page par page.',
      same: 'Aucune page ne diffère.',
      sameBut: 'À part ce qui est nommé ci-dessous, aucune page ne diffère.',
      headers:
        'Des lignes répétées en haut ou en bas des pages, comme les en-têtes et les numéros de page.',
      margins: 'Du texte incliné ou vertical, comme un filigrane ou une note dans la marge.',
      differs: 'Le texte diffère du PDF. Comparez ces pages.',
      tables: 'Des tableaux devenus des lignes avec des tabulations.',
      shown: 'La page que vous voyez ici vient de votre PDF.',
    },
    more: {
      option: 'result',
      options: {
        result: {
          label: 'Dans le fichier Word',
          choices: { layout: 'Garder la mise en page', text: 'Texte seul' },
          hints: {
            layout:
              'Les polices, les tableaux, les images, les en-têtes et les pieds de page restent en place, et tout se modifie.',
            text: 'Du texte suivi avec titres, listes et tableaux, à réécrire. Les lignes et les pages se coupent ailleurs.',
          },
        },
      },
      says: {
        layout:
          "Les polices que votre ordinateur n'a pas sont remplacées, et de longues modifications poussent la suite vers le bas.",
      },
      page: {
        description:
          "Obtenez un fichier Word modifiable à partir d'un PDF en gardant la mise en page : tableaux, images, en-têtes. Gratuit, et rien n'est envoyé.",
        intro:
          'Passez un PDF en Word (.docx) pour le modifier. Gardez la mise en page, avec tableaux, images, en-têtes et pieds de page, ou prenez le texte seul. Avant de commencer, vous voyez ce que Word ne peut pas reprendre.',
        howTo: [
          'Choisissez un PDF et regardez ce qui sera laissé de côté.',
          'Gardez la mise en page ou non, puis cliquez sur Convertir en Word.',
          'Comparez les pages indiquées, puis téléchargez le fichier.',
        ],
        faq: [
          {
            question: 'Le fichier Word ressemblera-t-il à mon PDF ?',
            answer:
              "Beaucoup, pour une lettre ou un rapport. Les formulaires, magazines et pages chargées changent davantage et demandent parfois des retouches. Les polices que votre ordinateur n'a pas sont remplacées.",
          },
          {
            question: 'Quand choisir « Texte seul » ?',
            answer:
              'Quand vous voulez réécrire le texte ou le reprendre ailleurs. Titres, listes, tableaux et images suivent, mais les lignes et les pages se coupent ailleurs.',
          },
          scanned,
          further,
          last,
        ],
        goodToKnow: [
          '« Texte seul » laisse de côté les en-têtes, les pieds de page et les numéros, et dit sur quelles pages.',
          ...limits,
        ],
      },
    },
    scans: {
      pages: 'Pour les scans',
      choice: 'Mon PDF est un scan',
      choiceHint: 'Cochez avant de choisir le fichier, pour lire le texte de ses images.',
      text: 'Les mots sont lus dans les images, et les images elles-mêmes sont laissées de côté.',
      willRead: 'Des images. Leur texte sera lu.',
      tickFirst:
        'Pour obtenir leur texte, cochez « Mon PDF est un scan » et choisissez de nouveau le fichier.',
      again: 'Choisir de nouveau le fichier',
      ifStopped: "Si vous arrêtez, les pages qui n'ont pas été lues restent des images.",
      read: 'Lues dans des images. Vérifiez tous les noms et les nombres.',
      unread: 'Difficiles à lire. Une bonne partie du texte peut manquer.',
      notReached: 'Non lues, car vous avez arrêté. Elles restent des images.',
      withoutWords: "Aucun mot n'a été trouvé ici. Une image reste une image.",
      compared:
        'Le texte du fichier Word a été comparé à votre PDF et à ce qui a été lu dans ses images.',
      noWords: "Aucun mot n'a été trouvé dans les images : il n'y a donc rien à modifier.",
    },
  },
  variants: {
    scan: {
      title: 'PDF scanné en Word modifiable gratuit - avec OCR',
      description:
        "Modifiez dans Word le texte d'un PDF scanné. Les mots sont lus dans les images des pages, en sept langues. Gratuit, et rien n'est envoyé.",
      h1: 'Convertir un PDF scanné en Word',
      intro:
        "Obtenez un fichier Word (.docx) à partir d'un PDF scanné. L'OCR lit les mots dans les images, et ils deviennent du texte modifiable, en paragraphes, titres et listes. Aucun autre outil n'est nécessaire avant.",
      howTo: [
        'Attendez que la langue soit prête, puis choisissez votre scan.',
        'Cliquez sur Convertir en Word.',
        'Vérifiez les noms et les nombres, puis téléchargez.',
      ],
      faq: [
        {
          question: "Qu'est-ce qui se perd d'un scan ?",
          answer:
            "Les photos, logos, tampons, signatures et l'écriture à la main : seuls les mots imprimés suivent. Les caractères anciens ou flous sont mal lus. Vérifiez les noms et les nombres.",
        },
        {
          question: 'Les tableaux restent-ils des tableaux ?',
          answer:
            "Parfois. Un tableau aux colonnes nettes peut devenir un tableau Word. D'autres deviennent des lignes avec des tabulations, et vous voyez sur quelles pages.",
        },
        {
          question: 'Et si seules quelques pages sont scannées ?',
          answer:
            'Seules celles-ci sont lues. Les autres gardent leur texte et leurs images, et le résultat indique lesquelles ont été lues.',
        },
        {
          question: 'Un scan en deux langues peut-il être lu ?',
          answer:
            "Oui. Choisissez la seconde langue avant le fichier. Il y a le français, l'anglais, l'arabe, l'espagnol, le portugais, l'allemand et l'italien.",
        },
        {
          question: 'Mon scan est-il envoyé sur un serveur ?',
          answer:
            'Non. Il est lu et converti sur votre appareil. Seule la langue est chargée, avant que vous choisissiez le fichier.',
        },
      ],
      goodToKnow: [
        'Les pages difficiles à lire sont indiquées, pour savoir où regarder en premier.',
        'Si vous arrêtez en route, les pages déjà lues sont du texte dans Word, et les autres des images.',
        "Une page couchée ne peut pas être lue. Tournez-la d'abord avec « Pivoter les pages ».",
        "Les signes de voyelles de l'arabe ne sont pas lus.",
        'Les en-têtes, les pieds de page et les numéros de page sont laissés de côté.',
      ],
      details: {
        heading: 'Ce que devient une page scannée',
        note: 'Essayé sur des pages de documents publics que nous avons transformées en images, en anglais, en espagnol et en arabe.',
        items: [
          {
            name: 'Lettres et rapports',
            text: "Les lignes forment de nouveau des paragraphes. Seules celles en caractères nettement plus gros deviennent des titres ; sur un mauvais scan, elles restent souvent du texte. Le gras et l'italique se perdent.",
          },
          {
            name: 'Deux colonnes',
            text: "Chaque colonne est lue de haut en bas, et en arabe celle de droite d'abord. Le fichier Word a lui aussi deux colonnes.",
          },
          {
            name: 'Listes',
            text: 'Les numéros et les points devant les lignes forment une liste dans Word. Si un numéro a été mal lu, sa ligne reste un paragraphe ordinaire.',
          },
        ],
        next: {
          text: "Pouvez-vous sélectionner les mots de votre PDF ? Alors il n'y a rien à lire, et {page} est plus rapide.",
        },
      },
      keywords: [
        'pdf scanné en word',
        'convertir pdf scanné en word modifiable',
        'ocr pdf en word',
        'scan en word',
        'pdf image en word',
      ],
    },
  },
};
