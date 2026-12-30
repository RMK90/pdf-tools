import type { LocalContent } from '../types.ts';

export const repair: LocalContent = {
  page: {
    title: 'Réparer PDF en ligne gratuit - corrompu ou endommagé',
    description:
      "Réparez un PDF endommagé ou qui ne s'ouvre pas, et voyez quelles pages ont été récupérées. Gratuit, sans inscription et dans votre navigateur.",
    h1: 'Réparer un PDF',
    intro:
      "Récupérez ce qui est encore lisible dans un PDF qui ne s'ouvre plus. Les pages sont enregistrées dans un nouveau fichier, et vous voyez ce qui manque.",
    howTo: [
      'Cliquez sur Réparer le PDF.',
      'Vérifiez quelles pages ont été récupérées et si certaines sont vides.',
      "Téléchargez le nouveau fichier et gardez pour l'instant le fichier endommagé.",
    ],
    faq: [
      {
        question: 'Quels dommages peuvent être réparés ?',
        answer:
          'Ceux de la structure : index des pages absent, début perdu ou données en trop au début. Pour réparer un PDF corrompu ainsi, sa structure est reconstruite à partir des pages trouvées.',
      },
      {
        question: "Pourquoi rien n'a-t-il été récupéré ?",
        answer:
          "Le téléchargement s'est sans doute interrompu trop tôt. Beaucoup de PDF gardent la liste des pages à la fin, et sans elle aucun programme ne peut aider. Téléchargez à nouveau le fichier.",
      },
      {
        question: "Mon PDF ne s'ouvre pas. Est-il endommagé ?",
        answer:
          "Pas toujours. Il peut exiger un mot de passe, ou être un autre type de fichier nommé .pdf. Le résultat vous l'indique. Si aucun dommage n'est trouvé, essayez un autre programme.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Il est réparé sur votre appareil, et votre original ne change pas.',
      },
    ],
    goodToKnow: [
      'Les pages vides et celles qui ont des images illisibles sont indiquées par leur numéro.',
      'Tous les dommages ne sont pas repérés, comme une ligne absente ou une couleur changée. Vérifiez les pages avant de vous fier au fichier.',
      'Un fichier réparé garde son mot de passe. Si les données du chiffrement sont perdues, même le bon mot de passe ne sert à rien.',
    ],
  },
  name: 'Réparer un PDF',
  summary: "Récupérez les pages d'un PDF endommagé.",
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
