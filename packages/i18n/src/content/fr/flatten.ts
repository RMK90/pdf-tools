import type { LocalContent } from '../types.ts';

export const flatten: LocalContent = {
  page: {
    title: 'Aplatir PDF gratuit en ligne - figer les champs',
    description:
      'Aplatissez un PDF pour figer les champs de formulaire et les commentaires dans la page. Gratuit, sans inscription et sans envoyer votre fichier.',
    h1: 'Aplatir un PDF',
    intro:
      "Figez dans la page les champs de formulaire, les commentaires et les dessins. Le PDF s'affiche et s'imprime partout de la même façon. Rien n'est envoyé sur Internet.",
    howTo: [
      'Choisissez les champs de formulaire, les commentaires ou les deux.',
      'Cliquez sur Aplatir le PDF et téléchargez.',
    ],
    faq: [
      {
        question: 'Que veut dire aplatir un PDF ?',
        answer:
          "Les champs, commentaires et tampons sont posés sur la page. Les aplatir les dessine dedans : l'aspect est le même, mais on ne peut plus les remplir, déplacer ou supprimer d'un clic.",
      },
      {
        question: 'Peut-on revenir en arrière ?',
        answer:
          'Non. Gardez votre original si vous pensez modifier plus tard le formulaire ou les commentaires.',
      },
      {
        question: 'Cela empêche-t-il de modifier le PDF ?',
        answer:
          'Pas vraiment. Cela évite les changements involontaires, mais un éditeur de PDF peut encore changer la page.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Il est aplati sur votre appareil.',
      },
    ],
    goodToKnow: [
      'Le texte des notes fermées est perdu : seule leur icône reste. Les surlignages, dessins, tampons et zones de texte sont gardés tels que vous les voyez.',
      'Les liens, les signets et le texte sélectionnable restent. Les pages ne deviennent pas des images.',
      "Certaines imprimantes et d'anciens lecteurs oublient les réponses d'un formulaire. L'aplatir l'évite.",
      "Une signature numérique n'est plus valable, car le fichier change. Aplatissez d'abord, signez ensuite.",
      'Pour cacher vraiment une information, caviardez le PDF. Aplatir ne supprime pas ce qui est dessous.',
    ],
  },
  name: 'Aplatir un PDF',
  summary: 'Fige les champs de formulaire et les commentaires.',
  keywords: [
    'figer',
    'verrouiller les champs',
    'commentaires',
    'annotations',
    'imprimer',
    'non modifiable',
  ],
  labels: {
    start: 'Aplatir le PDF',
    working: 'Aplatissement en cours…',
    done: 'Votre PDF est prêt',
    options: {
      what: {
        label: 'Que faut-il aplatir ?',
        choices: {
          both: 'Champs et commentaires',
          forms: 'Champs de formulaire seulement',
          comments: 'Commentaires et dessins seulement',
        },
      },
    },
  },
  variants: {},
};
