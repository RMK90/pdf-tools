import type { LocalContent } from '../types.ts';

export const repair: LocalContent = {
  page: {
    title: 'Réparer PDF en ligne gratuit - corrompu ou endommagé',
    description:
      "Réparez un PDF endommagé ou qui ne s'ouvre pas, et voyez quelles pages ont été récupérées. Gratuit, sans inscription et dans votre navigateur.",
    h1: 'Réparer un PDF',
    intro:
      "Quand un PDF ne s'ouvre pas, une partie est souvent encore là. Ses pages sont recherchées et mises dans un nouveau fichier, et vous voyez ce qui manque. Rien n'est envoyé sur Internet.",
    howTo: [
      'Cliquez sur Réparer le PDF.',
      'Regardez quelles pages sont revenues et si certaines sont vides.',
      "Téléchargez le nouveau fichier et gardez pour l'instant le fichier endommagé.",
    ],
    faq: [
      {
        question: 'Quels dommages peuvent être réparés ?',
        answer:
          'Ceux de la structure : index des pages absent, début perdu ou données en trop devant. Pour réparer un PDF corrompu de cette façon, on le reconstruit avec les pages retrouvées.',
      },
      {
        question: "Pourquoi rien n'a-t-il été récupéré ?",
        answer:
          "Le téléchargement s'est peut-être interrompu. Beaucoup de PDF gardent la liste des pages à la fin, et sans elle aucun programme ne peut aider. Téléchargez à nouveau le fichier.",
      },
      {
        question: "Mon PDF ne s'ouvre pas. Est-il endommagé ?",
        answer:
          'Pas toujours. Il peut exiger un mot de passe, ou être un autre type de fichier nommé .pdf. Vous le voyez ici. Sans dommage, essayez un autre programme.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Il est réparé sur votre appareil, et votre original ne change pas.',
      },
    ],
    goodToKnow: [
      'Les pages vides et celles qui ont des images illisibles sont indiquées par leur numéro.',
      'Tous les dommages ne sont pas repérés, comme une ligne absente ou une couleur changée. Relisez les pages avant de vous fier au fichier.',
      'Un fichier réparé garde son mot de passe. Si les données du chiffrement sont perdues, même le bon mot de passe ne sert à rien.',
    ],
  },
  name: 'Réparer un PDF',
  summary: "Récupère les pages d'un PDF endommagé.",
  keywords: [
    'réparer pdf corrompu',
    'endommagé',
    'abîmé',
    'cassé',
    "ne s'ouvre pas",
    'récupérer',
    'erreur',
  ],
  labels: {
    start: 'Réparer le PDF',
    working: 'Réparation en cours…',
    done: 'Votre PDF a été vérifié',
    options: {},
  },
  variants: {},
};
