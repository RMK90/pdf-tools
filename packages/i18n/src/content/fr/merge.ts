import type { LocalContent } from '../types.ts';

export const merge: LocalContent = {
  page: {
    title: 'Fusionner PDF gratuit en ligne - combiner en un seul',
    description:
      "Fusionnez des fichiers PDF en un seul, dans l'ordre de votre choix. Gratuit, sans inscription et sans rien envoyer : tout se passe dans votre navigateur.",
    h1: 'Fusionner des fichiers PDF',
    intro:
      "Ici, vous pouvez combiner plusieurs PDF en un seul, dans l'ordre de votre choix. Tout se passe dans votre navigateur : rien n'est envoyé sur Internet.",
    howTo: [
      'Ajoutez vos PDF.',
      "Faites-les glisser pour les mettre dans l'ordre.",
      'Cliquez sur Fusionner les PDF et téléchargez le résultat.',
    ],
    faq: [
      {
        question: 'Y a-t-il une limite de nombre ou de taille ?',
        answer:
          'Vous pouvez assembler autant de PDF que vous voulez. La taille dépend de votre appareil : environ 200 Mo en tout sur un ordinateur et 60 Mo sur un téléphone.',
      },
      {
        question: 'Mes fichiers sont-ils envoyés sur un serveur ?',
        answer:
          'Non. Ils sont fusionnés sur votre appareil, et cela marche même hors ligne une fois la page chargée.',
      },
      {
        question: 'Puis-je fusionner des PDF protégés par mot de passe ?',
        answer: "Oui, si vous connaissez le mot de passe. Le fichier fusionné n'en a pas.",
      },
      {
        question: 'Les signets, les liens et les champs de formulaire sont-ils conservés ?',
        answer:
          'Oui, comme les commentaires et la taille des pages. Pas les signatures numériques : signez à nouveau après la fusion.',
      },
    ],
    goodToKnow: [
      'Les pièces jointes et les propriétés du document (titre, auteur) ne sont pas reprises.',
      'Si deux fichiers ont un champ de formulaire du même nom, le second est renommé et chacun garde sa valeur.',
      "Un fichier qui s'ouvre sans mot de passe est fusionné tel quel, même si l'impression ou la copie étaient limitées.",
      'Au-delà de 500 Mo en tout, les fichiers ne peuvent pas être ajoutés.',
    ],
  },
  name: 'Fusionner des PDF',
  summary: 'Réunit plusieurs PDF en un seul fichier.',
  keywords: [
    'combiner',
    'assembler',
    'réunir',
    'joindre',
    'regrouper',
    'rassembler',
    'mettre ensemble',
    'en un seul',
    'un seul fichier',
  ],
  labels: {
    start: 'Fusionner les PDF',
    working: 'Fusion en cours…',
    done: 'Votre PDF est prêt',
    options: {},
  },
  variants: {},
};
