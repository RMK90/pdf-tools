import type { LocalContent } from '../types.ts';

export const compressImage: LocalContent = {
  page: {
    title: 'Compresser image gratuit en ligne - réduire JPG et PNG',
    description:
      'Compressez des images sans changer leur largeur ni leur hauteur. Choisissez la qualité et comparez la taille avant et après. Gratuit et sans inscription.',
    h1: 'Compresser une image',
    intro:
      'Allégez vos photos pour un e-mail ou un site web. Vous choisissez la qualité, et la largeur et la hauteur ne changent pas.',
    howTo: [
      'Ajoutez une ou plusieurs images.',
      'Choisissez une qualité. Équilibrée est un bon début.',
      'Cliquez sur Compresser les images, comparez et téléchargez.',
    ],
    faq: [
      {
        question: 'Quelle qualité choisir ?',
        answer:
          'Commencez par Équilibrée et regardez les visages, les lettres et le ciel. Si vous voyez des défauts, choisissez « Meilleure qualité ». « Fichier le plus petit » est pour les aperçus et les messages.',
      },
      {
        question: 'Comment compresser une image à un nombre de Ko précis ?',
        answer:
          'Utilisez « Redimensionner une image ». Saisissez-y la limite, et vous obtenez la meilleure qualité possible.',
      },
      {
        question: "Pourquoi mon image n'est-elle pas plus légère ?",
        answer:
          "Elle était sans doute déjà compressée. Si la nouvelle version n'est pas plus petite, vous récupérez votre original.",
      },
      {
        question: 'Mes images sont-elles envoyées sur un serveur ?',
        answer: 'Non. Elles sont compressées sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Un JPG perd un peu de détail fin. Un PNG est limité à 256 couleurs et garde la transparence. S'il en a moins, il ne perd rien.",
      'Un WebP reste un WebP. Les autres formats deviennent des JPG.',
      "Le lieu, la date et les données de l'appareil photo sont supprimés, sauf si vous récupérez votre original.",
      "Ne compressez pas un JPG deux fois. Repartez de l'original avec une qualité plus basse.",
      "Pour imprimer, choisissez « Meilleure qualité » ou envoyez l'original.",
    ],
  },
  name: 'Compresser des images',
  summary: 'Réduisez la taille de vos JPG et PNG.',
  keywords: [
    'compresser jpg',
    'compresser png',
    'compresser photo',
    'réduire',
    'alléger',
    'moins lourd',
    'poids',
    'qualité',
    'webp',
  ],
  labels: {
    start: 'Compresser les images',
    working: 'Compression en cours…',
    done: 'Vos images sont prêtes',
    options: {
      quality: {
        label: 'Qualité',
        choices: { high: 'Meilleure qualité', medium: 'Équilibrée', low: 'Fichier le plus petit' },
        hints: {
          high: "Difficile à distinguer de l'original.",
          medium: 'Pour les sites web et les e-mails.',
          low: 'Des défauts peuvent se voir. Pour les aperçus et les messages.',
        },
      },
    },
  },
  variants: {},
};
