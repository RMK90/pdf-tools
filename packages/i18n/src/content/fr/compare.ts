import type { LocalContent } from '../types.ts';

export const compare: LocalContent = {
  page: {
    title: 'Comparer PDF en ligne gratuit - trouver les différences',
    description:
      'Comparez deux PDF côte à côte et voyez leurs différences dans les mots, les dessins et les pages. Gratuit, et les deux restent sur votre appareil.',
    h1: 'Comparer deux PDF',
    intro:
      "Voyez ce qui a changé entre deux versions d'un contrat, d'un rapport ou d'un plan. Les changements sont marqués sur les deux pages, et une liste vous mène de l'un à l'autre.",
    howTo: [
      "Ajoutez d'abord l'ancienne version, puis la nouvelle.",
      'Cliquez sur Comparer les PDF.',
      'Parcourez les changements avec les flèches ou la liste.',
    ],
    faq: [
      {
        question: "Qu'est-ce qui compte comme différence ?",
        answer:
          'Les mots changés, ajoutés ou supprimés, les pages nouvelles ou absentes, une autre taille de page et tout ce qui a un autre aspect. Un mot seulement passé à la ligne ne compte pas.',
      },
      {
        question: 'Puis-je comparer des PDF scannés ?',
        answer:
          "Seulement d'après leur aspect, car un scan ne contient pas de mots. Deux scans d'une même feuille diffèrent toujours un peu : attendez-vous à beaucoup de fausses marques.",
      },
      {
        question: 'Pourquoi tant de marques si le texte est le même ?',
        answer:
          'Les tableaux et les images descendus dans la page y paraissent différents. Cherchez dans la liste les lignes qui citent des mots.',
      },
      {
        question: 'Mes fichiers sont-ils envoyés sur un serveur ?',
        answer: 'Non. Ils sont comparés sur votre appareil.',
      },
    ],
    goodToKnow: [
      'Servez-vous-en pour savoir quoi lire, pas pour éviter de lire. Le texte des images et les notes masquées ne sont pas comparés mot à mot.',
      'Une page déplacée apparaît comme supprimée à un endroit et nouvelle à un autre, ou comme modifiée.',
      'Des polices peu courantes peuvent créer de fausses différences.',
    ],
  },
  name: 'Comparer des PDF',
  summary: 'Montre ce qui a changé entre deux versions.',
  keywords: ['différences', 'versions', 'changements', 'modifications', 'côte à côte', 'deux pdf'],
  labels: {
    start: 'Comparer les PDF',
    working: 'Comparaison en cours…',
    done: 'Différences',
    options: {},
  },
  variants: {},
};
