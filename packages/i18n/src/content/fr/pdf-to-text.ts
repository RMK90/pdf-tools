import type { LocalContent } from '../types.ts';

export const pdfToText: LocalContent = {
  page: {
    title: 'Convertir PDF en texte gratuit - extraire le texte',
    description:
      "Extrayez le texte d'un PDF pour le copier ou l'enregistrer en fichier TXT. Les tableaux simples se collent dans un tableur. Gratuit, sans inscription.",
    h1: 'Convertir un PDF en texte',
    intro:
      'Copiez tout le texte du fichier, ou enregistrez-le en texte brut. La mise en page, les images et les polices ne sont pas conservées.',
    howTo: [
      'Cliquez sur Extraire le texte et regardez le début.',
      'Copiez tout ou téléchargez le fichier .txt.',
    ],
    faq: [
      {
        question: 'Pourquoi mon PDF scanné ne donne-t-il pas de texte ?',
        answer:
          "Un scan est une photo : on y voit des lettres, mais le fichier n'en contient pas. Le texte des images n'est pas lu ici, et vous voyez quelles pages n'ont pas de texte.",
        next: { text: "Pour lire le texte d'un scan : {page}", tool: 'ocr' },
      },
      {
        question: 'Les accents sont-ils bien conservés ?',
        answer:
          "En général, oui. Certains PDF n'indiquent pas à quelle lettre correspond chaque caractère. Vous voyez alors un message, et un carré ou un point d'interrogation à la place.",
      },
      {
        question: 'Que deviennent les tableaux et les colonnes ?',
        answer:
          "Les colonnes se suivent. Chaque ligne d'un tableau devient une ligne, avec des tabulations entre les cellules : les tableaux simples se collent dans un tableur.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Le texte est lu sur votre appareil.',
      },
    ],
    goodToKnow: [
      'Les notes dans la marge et les cellules fusionnées peuvent contenir des erreurs. Vérifiez les noms, les dates et les montants.',
      'Les lignes restent comme sur la page, avec une ligne vide entre les pages.',
      "Le fichier est enregistré en UTF-8. Si des caractères étranges remplacent les accents, choisissez UTF-8 à l'ouverture.",
      'Un fichier texte ne contient ni images, ni polices, ni couleurs. Gardez le PDF pour la mise en page.',
    ],
  },
  name: 'PDF en texte',
  summary: "Copiez le texte d'un PDF ou enregistrez-le en TXT.",
  keywords: [
    'pdf en txt',
    'extraire pdf en texte',
    "copier le texte d'un pdf",
    'texte brut',
    'transcrire',
    'mots',
  ],
  labels: {
    start: 'Extraire le texte',
    working: 'Extraction en cours…',
    done: 'Texte extrait',
    options: {},
  },
  variants: {},
};
