import type { LocalContent } from '../types.ts';

export const watermark: LocalContent = {
  page: {
    title: 'Ajouter un filigrane à un PDF gratuit - texte ou image',
    description:
      "Ajoutez un filigrane à un PDF, en texte ou en image, et voyez-le avant d'enregistrer. Réglez la taille, l'angle et l'opacité. Gratuit et sans inscription.",
    h1: 'Ajouter un filigrane à un PDF',
    intro:
      "Ajoutez « Brouillon », « Confidentiel », votre nom ou votre logo sur les pages. Vous voyez le résultat pendant que vous réglez la position, la taille, l'angle et l'opacité.",
    howTo: [
      'Tapez votre texte ou choisissez une image.',
      "Réglez la position, la taille et l'opacité. Sélectionnez des pages si besoin.",
      'Cliquez sur Ajouter le filigrane et téléchargez.',
    ],
    faq: [
      {
        question: 'Le filigrane peut-il être supprimé ?',
        answer:
          "Oui, avec un éditeur de PDF. C'est un avertissement, pas une protection. Gardez votre original, car vous ne pourrez pas le supprimer ici.",
      },
      {
        question: 'Pourquoi ne vois-je pas le filigrane placé sous la page ?',
        answer:
          'Les scans et les pages à fond coloré le recouvrent. Placez-le sur la page, avec une opacité plus faible.',
      },
      {
        question: 'Quel format utiliser pour un logo ?',
        answer:
          'Un PNG à fond transparent. Si le logo est sur du papier blanc, ce fond peut aussi être supprimé.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Le filigrane est ajouté sur votre appareil.',
      },
    ],
    goodToKnow: [
      'Le texte peut contenir des accents, et aussi des lettres arabes, grecques ou cyrilliques.',
      'Le filigrane est du vrai texte. Il apparaît dans les recherches et peut se retrouver dans un texte copié.',
      "Pour que personne n'ouvre le fichier sans accord, protégez-le aussi par un mot de passe.",
      'Placez-le sous la page pour bien lire le texte, ou dessus pour couvrir aussi les images.',
      'Les pages gardent leur texte, leurs liens et leur qualité.',
    ],
  },
  name: 'Ajouter un filigrane',
  summary: 'Ajoutez un texte ou un logo en travers des pages.',
  keywords: [
    'ajouter filigrane pdf',
    'tampon',
    'logo',
    'brouillon',
    'confidentiel',
    'arrière-plan',
    'copie',
  ],
  labels: {
    start: 'Ajouter le filigrane',
    working: 'Ajout du filigrane…',
    done: 'Votre PDF est prêt',
    options: {
      kind: { label: 'Filigrane', choices: { text: 'Texte', picture: 'Image' } },
      text: { label: 'Texte du filigrane', starts: ['Brouillon', 'Confidentiel', 'Copie'] },
      bold: { label: 'Gras' },
      colour: { label: 'Couleur' },
      position: {
        label: 'Position',
        choices: {
          diagonal: 'En diagonale',
          'top-left': 'En haut à gauche',
          'top-center': 'En haut au centre',
          'top-right': 'En haut à droite',
          'middle-left': 'Au milieu à gauche',
          'middle-center': 'Au centre',
          'middle-right': 'Au milieu à droite',
          'bottom-left': 'En bas à gauche',
          'bottom-center': 'En bas au centre',
          'bottom-right': 'En bas à droite',
        },
      },
      rotation: { label: 'Rotation en degrés, vers la droite' },
      size: { label: 'Largeur en % de la page' },
      opacity: { label: 'Opacité en %' },
      layer: { label: 'Placement', choices: { above: 'Sur la page', below: 'Sous la page' } },
    },
  },
  variants: {},
};
