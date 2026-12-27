import { countChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const pageNumbers: LocalContent = {
  page: {
    title: "Numéroter les pages d'un PDF gratuit en ligne",
    description:
      "Numérotez les pages d'un PDF, en haut ou en bas, comme 1, 1 / 9 ou Page 1 sur 9. Gratuit, sans inscription et sans envoyer votre fichier.",
    h1: "Numéroter les pages d'un PDF",
    intro:
      "Choisissez la place et le format des numéros, et voyez-les sur la page avant d'enregistrer. Vous pouvez sauter la couverture et commencer à n'importe quel numéro. Rien n'est envoyé sur Internet.",
    howTo: [
      'Choisissez la position et le format.',
      'Pour sauter la couverture, mettez 2 dans « Première page numérotée ».',
      'Cliquez sur Numéroter les pages et téléchargez.',
    ],
    faq: [
      {
        question: 'Comment laisser la couverture sans numéro ?',
        answer:
          'Mettez 2 dans « Première page numérotée ». La deuxième page reçoit alors le premier numéro.',
      },
      {
        question: 'Et si les pages ont déjà des numéros ?',
        answer:
          "Les nouveaux s'ajoutent par-dessus et les anciens restent. Ils font partie de la page et ne peuvent pas être enlevés ici.",
      },
      {
        question: 'Un numéro couvre mon texte. Que faire ?',
        answer:
          "Mettez-le dans un autre coin, ou réduisez la distance au bord ou la taille des caractères. L'aperçu montre le résultat.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Les numéros sont ajoutés sur votre appareil.',
      },
    ],
    goodToKnow: [
      'Dans « 1 / 9 », le total est le dernier numéro utilisé. Une couverture sans numéro ne compte pas.',
      "« Page 1 sur 9 » existe aussi dans d'autres langues, et il y a aussi des chiffres en écriture arabe (١ ٢ ٣).",
      'Plusieurs fichiers à numéroter à la suite ? Utilisez la numérotation Bates.',
      "Fusionnez ou réorganisez d'abord, numérotez en dernier : les numéros suivront l'ordre définitif.",
      "Les numéros font partie de la page : ils s'impriment et se voient dans tous les lecteurs.",
    ],
  },
  name: 'Numéroter les pages',
  summary: 'Ajoute des numéros de page, dans le format voulu.',
  keywords: ['numéro de page', 'numérotation', 'pagination', 'paginer', 'folio', 'compter'],
  labels: {
    start: 'Numéroter les pages',
    working: 'Numérotation en cours…',
    done: 'Votre PDF est prêt',
    options: {
      position: {
        label: 'Position',
        choices: {
          'top-left': 'En haut à gauche',
          'top-center': 'En haut au centre',
          'top-right': 'En haut à droite',
          'bottom-left': 'En bas à gauche',
          'bottom-center': 'En bas au centre',
          'bottom-right': 'En bas à droite',
        },
      },
      format: { label: 'Format', choices: { number: '1', of: '1 / 9', ...countChoices } },
      digits: { label: 'Chiffres', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      firstPage: { label: 'Première page numérotée' },
      start: { label: 'Commencer à' },
      margin: { label: 'Distance au bord en mm' },
      size: { label: 'Taille des caractères en points' },
      bold: { label: 'Gras' },
    },
  },
  variants: {},
};
