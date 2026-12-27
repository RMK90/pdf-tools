import type { LocalContent } from '../types.ts';

export const split: LocalContent = {
  page: {
    title: 'Diviser PDF gratuit en ligne - séparer les pages',
    description:
      'Divisez un PDF en plusieurs fichiers ou en pages seules : cliquez entre deux pages pour couper, ou fixez une taille maximale. Gratuit et sans inscription.',
    h1: 'Diviser un PDF',
    intro:
      "Ici, vous pouvez séparer un PDF en plusieurs fichiers ou en pages seules. Cliquez entre deux pages pour couper, ou divisez par nombre de pages, par taille ou aux signets. Rien n'est envoyé sur Internet.",
    howTo: [
      'Cliquez entre deux pages pour couper, ou choisissez une autre façon de diviser.',
      'Cliquez sur « Écarter » à côté des fichiers inutiles.',
      'Cliquez sur Diviser le PDF et téléchargez les fichiers ou un ZIP.',
    ],
    faq: [
      {
        question: 'Comment diviser un PDF en 2 ?',
        answer:
          'Cliquez entre les deux pages où la coupe doit se faire, puis sur Diviser le PDF. Une seule coupe donne deux fichiers.',
      },
      {
        question: 'Comment diviser un PDF trop lourd pour un e-mail ?',
        answer:
          "Choisissez « Par taille de fichier » et saisissez un maximum, comme 10 Mo. Chaque fichier reçoit autant de pages que possible, dans l'ordre.",
      },
      {
        question: 'Puis-je diviser par chapitre ?',
        answer:
          'Oui, si le PDF a des signets. « Aux signets » coupe à chacun de ceux du premier niveau, et vous pouvez ensuite ajouter ou enlever des coupes.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Il est divisé sur votre appareil, et cela continue de marcher hors ligne une fois le fichier ouvert.',
      },
    ],
    goodToKnow: [
      'Les liens et les signets vers des pages placées dans un autre fichier sont supprimés. Les commentaires et les champs restent avec leur page.',
      'Dans « Choisir les pages de chaque fichier », Maj+clic ajoute un intervalle et Ctrl+clic (Cmd+clic sur un Mac) commence un nouveau fichier.',
      "Une page qui dépasse votre limite reçoit son propre fichier. S'il est trop lourd, compressez d'abord le PDF.",
      'Si le PDF exige un mot de passe, chaque nouveau fichier le garde.',
      "Fonctionne bien jusqu'à environ 200 Mo et 4 000 pages sur un ordinateur, ou 60 Mo sur un téléphone.",
    ],
  },
  name: 'Diviser un PDF',
  summary: 'Coupe un PDF en plusieurs fichiers ou en pages seules.',
  keywords: [
    'séparer',
    'couper',
    'découper',
    'scinder',
    'fractionner',
    'plusieurs fichiers',
    'diviser pdf en 2',
    'chapitres',
    'par taille',
  ],
  labels: {
    start: 'Diviser le PDF',
    working: 'Division en cours…',
    done: 'Vos PDF sont prêts',
    options: {},
  },
  variants: {},
};
