import type { LocalContent } from '../types.ts';

export const extractPages: LocalContent = {
  page: {
    title: "Extraire des pages d'un PDF gratuit en ligne",
    description:
      "Extrayez des pages d'un PDF et enregistrez-les dans un nouveau PDF, ou chacune dans son propre fichier. Gratuit, sans inscription et sans rien envoyer.",
    h1: "Extraire des pages d'un PDF",
    intro:
      'Enregistrez les pages dont vous avez besoin dans un nouveau PDF, ou chacune dans son propre fichier. Votre original ne change pas.',
    howTo: [
      'Cliquez sur les pages voulues, ou tapez leurs numéros : 1-3, 5.',
      'Activez « Un fichier par page » pour les avoir séparément.',
      'Cliquez sur Extraire les pages et téléchargez.',
    ],
    faq: [
      {
        question: 'Puis-je enregistrer chaque page dans un fichier ?',
        answer:
          'Oui. Sélectionnez les pages, ou Toutes, et activez « Un fichier par page ». Téléchargez-les une par une ou dans un ZIP, avec le numéro de page dans chaque nom.',
      },
      {
        question: 'Les pages perdent-elles en qualité ?',
        answer:
          'Non. Elles sont copiées telles quelles : le texte reste sélectionnable, et les images et la taille de page sont les mêmes.',
      },
      {
        question: 'Comment tout garder sauf quelques pages ?',
        answer:
          "Utilisez « Supprimer des pages d'un PDF ». Vous obtenez le fichier sans les pages que vous marquez.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Les pages sont copiées sur votre appareil, et cela fonctionne hors ligne une fois le fichier ouvert.',
      },
    ],
    goodToKnow: [
      "Les pages gardent leur ordre d'origine. Pour le changer, réorganisez ensuite le nouveau fichier.",
      "Les commentaires, les champs, et les liens et signets entre les pages extraites sont conservés. Pas le titre ni l'auteur.",
      "Si le PDF est protégé par un mot de passe, le nouveau fichier garde le même. Les restrictions d'impression ou de copie ne sont pas reprises.",
      "Fonctionne bien jusqu'à environ 200 Mo et 4 000 pages sur un ordinateur, ou 60 Mo sur un téléphone.",
    ],
  },
  name: 'Extraire des pages',
  summary: 'Enregistrez les pages choisies dans un nouveau PDF.',
  keywords: [
    'garder des pages',
    'récupérer des pages',
    'séparer des pages',
    'sélectionner des pages',
    'copier des pages',
  ],
  labels: {
    start: 'Extraire les pages',
    working: 'Extraction en cours…',
    done: 'Vos pages sont prêtes',
    options: { separate: { label: 'Un fichier par page' } },
  },
  variants: {},
};
