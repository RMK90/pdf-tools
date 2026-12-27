import type { LocalContent } from '../types.ts';

export const reorder: LocalContent = {
  page: {
    title: "Réorganiser les pages d'un PDF gratuit en ligne",
    description:
      "Réorganisez les pages d'un PDF en les faisant glisser à leur place, et pivotez ou supprimez celles qu'il faut. Gratuit et sans inscription.",
    h1: "Réorganiser les pages d'un PDF",
    intro:
      "Faites glisser les pages dans leur nouvel ordre. Vous pouvez organiser les pages d'un PDF en une fois, car vous pouvez aussi les pivoter et les supprimer ici. Rien n'est envoyé sur Internet.",
    howTo: [
      "Faites glisser chaque page. Sur un téléphone, maintenez d'abord le doigt dessus.",
      'Pivotez ou supprimez des pages si besoin.',
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: 'Comment déplacer plusieurs pages à la fois ?',
        answer:
          "Sélectionnez-les, puis faites-en glisser une : les autres suivent dans l'ordre. Sur un ordinateur, Maj+clic sélectionne un intervalle et Ctrl+clic (Cmd+clic sur un Mac) ajoute des pages.",
      },
      {
        question: 'Puis-je annuler un changement ?',
        answer:
          "Oui. Annuler et Rétablir avancent pas à pas, et « Revenir à l'ordre d'origine » vous ramène au début.",
      },
      {
        question: 'Puis-je réorganiser les pages au clavier ?',
        answer:
          'Oui. Allez sur une page avec les flèches, puis appuyez sur Alt et une flèche pour la déplacer. R la fait pivoter et Suppr la marque pour suppression.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Les pages sont réorganisées sur votre appareil, et cela marche hors ligne une fois le fichier ouvert.',
      },
    ],
    goodToKnow: [
      'Les liens et les signets mènent toujours à la bonne page. La liste des signets garde son propre ordre.',
      "Si le PDF exige un mot de passe, le nouveau fichier le garde. Les limites d'impression ou de copie ne sont pas reprises.",
      "Fonctionne bien jusqu'à environ 200 Mo et 4 000 pages sur un ordinateur, ou 60 Mo sur un téléphone.",
    ],
  },
  name: 'Réorganiser les pages',
  summary: 'Déplace, pivote ou supprime des pages.',
  keywords: [
    'organiser pages pdf',
    'déplacer des pages',
    'trier',
    "changer l'ordre",
    'réordonner',
    'ranger',
  ],
  labels: {
    start: 'Enregistrer',
    working: 'Enregistrement…',
    done: 'Votre PDF est prêt',
    options: {},
  },
  variants: {},
};
