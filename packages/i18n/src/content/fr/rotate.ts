import type { LocalContent } from '../types.ts';

export const rotate: LocalContent = {
  page: {
    title: 'Pivoter PDF gratuit en ligne - tourner et enregistrer',
    description:
      'Pivotez un PDF de 90, 180 ou 270 degrés, une page ou le fichier entier, et enregistrez-le dans le bon sens. Gratuit et sans inscription.',
    h1: "Faire pivoter les pages d'un PDF",
    intro:
      "Ici, vous pouvez pivoter un PDF page par page ou en entier, et l'enregistrer ainsi. Tourner un PDF ne change pas sa qualité, et rien n'est envoyé sur Internet.",
    howTo: [
      "Pivotez une page avec son bouton. Pour plusieurs, sélectionnez-les d'abord.",
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: 'La rotation est-elle enregistrée dans le fichier ?',
        answer:
          "Oui. Le PDF téléchargé s'ouvre partout dans le bon sens. Dans un lecteur de PDF, la rotation ne change souvent que votre propre affichage.",
      },
      {
        question: 'La rotation fait-elle perdre de la qualité ?',
        answer:
          "Non. Seule l'orientation de la page change : le texte et les images restent exactement les mêmes.",
      },
      {
        question: 'Puis-je redresser un scan de travers ?',
        answer:
          'Non. Les pages tournent par quarts de tour, donc une page penchée de quelques degrés le reste.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Les pages pivotent sur votre appareil, et cela marche hors ligne une fois le fichier ouvert.',
      },
    ],
    goodToKnow: [
      'Sans aucune page sélectionnée, « Pivoter à gauche » et « Pivoter à droite » tournent tout le fichier.',
      "Si le PDF exige un mot de passe, le nouveau fichier le garde. Les limites d'impression ou de copie ne sont pas reprises.",
      "Fonctionne bien jusqu'à environ 200 Mo et 4 000 pages sur un ordinateur, ou 60 Mo sur un téléphone.",
      "Les pages gardent leur taille : un PDF pivoté s'imprime sur le même papier.",
    ],
  },
  name: 'Pivoter les pages',
  summary: "Pivote une page ou tout le PDF, et l'enregistre.",
  keywords: [
    'tourner pdf',
    'page par page',
    'rotation',
    'retourner',
    "à l'envers",
    'orientation',
    'paysage',
    'portrait',
    '90 degrés',
  ],
  labels: {
    start: 'Enregistrer',
    working: 'Enregistrement…',
    done: 'Votre PDF est prêt',
    options: {},
  },
  variants: {},
};
