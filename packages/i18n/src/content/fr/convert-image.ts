import { convertImagePages } from './convert-image-pages.ts';
import type { LocalContent } from '../types.ts';

export const convertImage: LocalContent = {
  page: {
    title: "Convertisseur d'images gratuit - JPG, PNG, WebP et plus",
    description:
      'Convertissez des images en JPG, PNG ou WebP, une seule ou plusieurs à la fois. Les GIF et les BMP sont acceptés aussi. Gratuit et sans inscription.',
    h1: 'Convertir une image',
    intro:
      'Convertissez vos images en JPG, PNG ou WebP, une par une ou plusieurs à la fois. Les fichiers GIF et BMP sont acceptés aussi.',
    howTo: [
      'Ajoutez des images, même de formats différents.',
      'Choisissez le nouveau format.',
      'Cliquez sur Convertir les images et téléchargez-les, ou un ZIP.',
    ],
    faq: [
      {
        question: 'Vaut-il mieux convertir une image en JPG ou en PNG ?',
        answer:
          "JPG pour les photos : léger et accepté partout. PNG pour les captures d'écran et les logos : exact, avec la transparence. WebP pour le web : souvent plus léger, mais pas lisible partout.",
      },
      {
        question: 'Les images perdent-elles en qualité ?',
        answer:
          'En PNG, non. En JPG et en WebP, elles sont enregistrées en haute qualité, et vous ne devriez pas voir de différence.',
      },
      {
        question: 'Convertir en PNG supprime-t-il le fond ?',
        answer:
          "Non. Les zones transparentes le restent en PNG et en WebP, et deviennent blanches en JPG, mais aucune n'est créée.",
      },
      {
        question: 'Mes images sont-elles envoyées sur un serveur ?',
        answer: 'Non. Elles sont converties sur votre appareil.',
      },
    ],
    goodToKnow: [
      'Formats lus : JPG, JPEG, JFIF, PNG, WebP, GIF et BMP. AVIF et HEIC ne fonctionnent que dans les navigateurs qui savent les afficher.',
      "Le lieu et les données de l'appareil photo sont supprimés. Une image déjà dans le format choisi reste inchangée, avec ses données.",
      'Certains navigateurs ne peuvent pas enregistrer en WebP. Vous voyez alors un message, pas un fichier dans un autre format.',
      'Vous voulez les images dans un seul document ? Convertissez-les en PDF.',
    ],
  },
  name: 'Convertir des images',
  summary: 'Convertissez des images en JPG, PNG ou WebP.',
  keywords: [
    'convertir image en jpg',
    'convertir image en png',
    'convertisseur',
    'jpeg',
    'webp',
    'jfif',
    'avif',
    'gif',
    'bmp',
    'changer de format',
    'photo',
  ],
  labels: {
    start: 'Convertir les images',
    working: 'Conversion en cours…',
    done: 'Vos images sont prêtes',
    options: {
      format: {
        label: 'Nouveau format',
        choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
        hints: {
          jpg: 'Léger, pour les photos. La transparence devient blanche.',
          png: 'Exact, pour les dessins et les captures. Ne supprime pas le fond.',
          webp: "Souvent le plus léger. Tous les programmes ne l'ouvrent pas.",
        },
      },
    },
  },
  variants: convertImagePages,
};
