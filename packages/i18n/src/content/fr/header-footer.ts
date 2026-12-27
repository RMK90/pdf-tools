import { languageChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const headerFooter: LocalContent = {
  page: {
    title: 'Ajouter en-tête et pied de page à un PDF gratuit',
    description:
      'Ajoutez un en-tête et un pied de page à un PDF, avec le numéro de page, la date ou votre propre texte. Gratuit, sans inscription et sans rien envoyer.',
    h1: 'Ajouter un en-tête et un pied de page à un PDF',
    intro:
      "Tapez un titre, un nom ou une note directement sur la page, à l'un des six endroits possibles. Le numéro de page et la date du jour sont à un clic. Rien n'est envoyé sur Internet.",
    howTo: [
      'Cliquez en haut ou en bas de la page et écrivez.',
      'Ajoutez le numéro de page ou la date avec les boutons.',
      'Cliquez sur Ajouter en-tête et pied et téléchargez.',
    ],
    faq: [
      {
        question: 'Comment ajouter « Page 3 sur 12 » ?',
        answer:
          'Cliquez à un endroit, puis sur « Page X sur Y ». Vous verrez {page} et {pages}, qui deviennent les bons numéros sur chaque page. Les mots autour se modifient.',
      },
      {
        question: 'Dans quelle langue est la date ?',
        answer:
          'En français, ou dans celle que vous choisissez sous « Langue de la date et du nombre de pages ». Vous pouvez aussi taper la date vous-même.',
      },
      {
        question: 'Et si le PDF a déjà un en-tête ?',
        answer:
          "L'ancien reste et le vôtre s'ajoute par-dessus. Changez la distance au bord s'ils se chevauchent.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Le texte est ajouté sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Un texte long reste sur une ligne et peut toucher celui d'à côté. L'aperçu le montre.",
      'Si le document se lit de droite à gauche, les deux côtés sont intervertis.',
      "Le texte va sur toutes les pages. Pour épargner la couverture, séparez-la d'abord et fusionnez-la à la fin.",
    ],
  },
  name: 'En-tête et pied de page',
  summary: 'Ajoute un titre, le numéro de page ou la date à chaque page.',
  keywords: ['entête', 'haut de page', 'bas de page', 'date', 'titre', 'papier à en-tête'],
  labels: {
    start: 'Ajouter en-tête et pied',
    working: "Ajout de l'en-tête et du pied…",
    done: 'Votre PDF est prêt',
    options: {
      direction: {
        label: 'Sens du document',
        choices: { ltr: 'De gauche à droite', rtl: 'De droite à gauche' },
      },
      language: { label: 'Langue de la date et du nombre de pages', choices: languageChoices },
      headerStart: { label: 'En-tête, début' },
      headerCenter: { label: 'En-tête, centre' },
      headerEnd: { label: 'En-tête, fin' },
      footerStart: { label: 'Pied, début' },
      footerCenter: { label: 'Pied, centre' },
      footerEnd: { label: 'Pied, fin' },
      digits: { label: 'Chiffres', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distance au bord en mm' },
      size: { label: 'Taille des caractères en points' },
      bold: { label: 'Gras' },
    },
  },
  variants: {},
};
