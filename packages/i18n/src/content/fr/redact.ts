import type { LocalContent } from '../types.ts';

export const redact: LocalContent = {
  page: {
    title: 'Caviarder PDF gratuit en ligne - masquer du texte',
    description:
      'Caviardez des textes, des noms et des images dans un PDF. Ce qui est sous un rectangle est supprimé du fichier, pas seulement couvert. Gratuit.',
    h1: 'Caviarder un PDF',
    intro:
      "Tracez des rectangles sur ce que personne ne doit lire. Tout ce qui est dessous est supprimé, pas seulement couvert, et le résultat est vérifié avant d'être proposé au téléchargement.",
    howTo: [
      'Tracez des rectangles sur ce que vous voulez supprimer, plus larges que les mots.',
      'Cliquez sur Caviarder le PDF, puis vérifiez les pages et les mots répétés.',
      "Téléchargez, et gardez l'original dans un endroit privé.",
    ],
    faq: [
      {
        question: 'Le texte est-il vraiment supprimé du PDF ?',
        answer:
          "Oui. Pour masquer un texte dans un PDF, beaucoup de programmes le couvrent seulement. Ici, il est supprimé, et s'il reste quelque chose sous un rectangle, vous n'obtenez aucun fichier.",
      },
      {
        question: 'Le même nom est-il supprimé sur les autres pages ?',
        answer:
          'Seulement ce que vous marquez. Ensuite, vous voyez où ces mots reviennent et pouvez les marquer aussi. La recherche ne couvre ni les images ni les autres orthographes.',
        next: {
          text: 'Pour chercher du texte sous des rectangles, des commentaires et des pièces jointes : {page}',
          tool: 'inspect',
        },
      },
      {
        question: "Peut-on deviner ce qu'il y avait ?",
        answer:
          "Parfois. La longueur d'un rectangle donne une idée de celle du mot. Tracez-les plus larges, ou sur toute la ligne.",
      },
      {
        question: 'Cela fonctionne-t-il avec des scans ?',
        answer:
          "Oui. Cette partie de l'image est effacée, avec le texte recherchable qui se trouve dessous. Cherchez vous-même les répétitions sur les autres pages.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Il est caviardé sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Les signets, pièces jointes, scripts, propriétés et balises pour lecteurs d'écran sont toujours supprimés aussi, car ils peuvent contenir les mêmes mots. Le fichier devient moins accessible.",
      'Les signatures numériques sont supprimées. Un champ de formulaire touché par un rectangle est supprimé en entier, partout où sa valeur apparaît.',
      'Pour vérifier vous-même, essayez de sélectionner ou de copier le texte sous un rectangle. Il ne doit rien y avoir.',
      "Si un élément ne peut pas être supprimé sans risque, vous n'obtenez pas de fichier. Convertissez alors les pages en images, créez un PDF avec elles et caviardez-le.",
    ],
  },
  name: 'Caviarder un PDF',
  summary: "Supprimez définitivement du texte et des images d'un PDF.",
  keywords: [
    'masquer texte pdf',
    'censurer pdf',
    'noircir',
    'biffer',
    'effacer du texte',
    'anonymiser',
    'cacher',
    'noms',
  ],
  labels: {
    start: 'Caviarder le PDF',
    working: 'Caviardage et vérification…',
    done: 'PDF caviardé. Vérifiez chaque page avant de télécharger.',
    options: {
      colour: { label: 'Couleur des rectangles', choices: { black: 'Noir', white: 'Blanc' } },
    },
  },
  variants: {},
};
