import type { LocalContent } from '../types.ts';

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
      {
        question: 'Puis-je convertir un PDF scanné ?',
        answer:
          'Pas directement. Un scan est une photo de la page, sans texte à modifier. Vous voyez avant de commencer quelles pages sont dans ce cas.',
      },
      {
        question: 'Que deviennent les tableaux ?',
        answer:
          "Un tableau dont les cellules sont entourées de lignes devient un tableau Word. D'autres deviennent souvent des lignes avec des tabulations, et vous voyez sur quelles pages.",
      },
      {
        question: 'Passer un PDF en Word en ligne, est-ce gratuit ?',
        answer:
          'Oui, sans compte et sans rien installer. Pour ouvrir le résultat, il vous faut un programme qui lit les fichiers .docx.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Il est converti sur votre appareil, et tout fonctionne hors ligne une fois le fichier ouvert.',
      },
    ],
    goodToKnow: [
      'Les en-têtes, les pieds de page et les numéros de page sont laissés de côté. Vous pouvez les remettre dans Word.',
      "Les liens et les commentaires sont laissés de côté. Les mots d'un lien restent.",
      'Les graphiques dessinés avec des lignes sont laissés de côté. Seuls leurs mots suivent.',
      "Si votre PDF s'ouvre avec un mot de passe, le fichier Word s'ouvre sans.",
      'Le texte est comparé au PDF, mais pas son ordre. Vérifiez vous-même les noms, les nombres et les tableaux.',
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
      readFirst: "Pour tirer d'abord le texte des images, choisissez-y de nouveau le fichier :",
      flattenFirst: "Pour garder les réponses, intégrez-les d'abord à la page :",
      compared: 'Le texte du fichier Word a été comparé au PDF, page par page.',
      same: 'Aucune page ne diffère.',
      differs: 'Le texte diffère du PDF. Comparez ces pages.',
      tables: 'Des tableaux devenus des lignes avec des tabulations.',
      shown: 'La page que vous voyez ici vient de votre PDF.',
    },
  },
  variants: {},
};
