import type { LocalContent } from '../types.ts';

export const sign: LocalContent = {
  page: {
    title: 'Signer PDF en ligne gratuit - sans inscription',
    description:
      'Signez un PDF en ligne : dessinez votre signature, tapez-la ou ajoutez-en une image, avec la date si besoin. Gratuit et sans inscription.',
    h1: 'Signer un PDF',
    intro:
      "Dessinez votre signature, tapez votre nom ou utilisez une photo de votre signature sur papier. C'est une signature visuelle, comme à l'encre, et non une signature avec certificat.",
    howTo: [
      'Dessinez ou tapez votre signature, ou ajoutez-en une image.',
      'Faites-la glisser à sa place et ajustez sa taille. Ajoutez la date si besoin.',
      'Cliquez sur Signer le PDF et téléchargez.',
    ],
    faq: [
      {
        question: 'Est-ce une signature électronique avec certificat ?',
        answer:
          "Non, elle est visuelle. Elle ne prouve ni qui a signé, ni que le fichier est intact. Qu'elle suffise ou non dépend de la loi et du destinataire.",
      },
      {
        question: 'Puis-je signer plusieurs pages ?',
        answer:
          'Oui. Ajoutez votre signature sur une autre page, ou utilisez « Sur toutes les pages » pour la mettre partout au même endroit.',
      },
      {
        question: 'Comment utiliser une photo de ma signature ?',
        answer:
          "Signez au stylo foncé sur du papier blanc et prenez la photo en bonne lumière. Le papier peut être enlevé : seule l'encre reste visible.",
      },
      {
        question: 'Mon fichier ou ma signature sont-ils envoyés sur un serveur ?',
        answer:
          'Non. Les deux restent sur votre appareil, et votre signature disparaît quand vous fermez la page.',
      },
    ],
    goodToKnow: [
      "Votre nom peut contenir des accents, un ç ou un œ. Il n'y a qu'un style d'écriture.",
      'La signature devient une partie de la page. Elle ne se déplace pas comme un commentaire, mais un éditeur de PDF pourrait encore la changer.',
      "Une signature avec certificat déjà présente n'est plus valable. Ajoutez d'abord la visuelle et signez avec le certificat en dernier.",
      'Si un certificat est exigé, passez par un service qui en délivre.',
      "Le document est un formulaire ? Remplissez-le d'abord et signez-le en dernier.",
    ],
  },
  name: 'Signer un PDF',
  summary: 'Dessinez, tapez ou ajoutez votre signature.',
  keywords: [
    'signature',
    'paraphe',
    'initiales',
    'signature électronique',
    'dessiner une signature',
    'contrat',
  ],
  labels: {
    start: 'Signer le PDF',
    working: 'Signature en cours…',
    done: 'Votre PDF est prêt',
    options: {},
  },
  variants: {},
};
