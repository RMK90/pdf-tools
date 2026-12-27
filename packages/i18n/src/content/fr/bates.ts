import type { LocalContent } from '../types.ts';

export const bates: LocalContent = {
  page: {
    title: 'Numérotation Bates pour PDF gratuit en ligne',
    description:
      "Ajoutez une numérotation Bates à un ou plusieurs PDF à la fois. Les numéros se suivent d'un fichier à l'autre, avec votre propre préfixe. Gratuit.",
    h1: 'Ajouter une numérotation Bates à des PDF',
    intro:
      "Donnez à chaque page un numéro unique, comme ABC-000123, sur plusieurs PDF. La liste montre le premier et le dernier de chaque fichier avant de commencer. Rien n'est envoyé sur Internet.",
    howTo: [
      "Ajoutez vos fichiers et faites-les glisser pour les mettre dans l'ordre.",
      'Indiquez le texte, le premier numéro et le nombre de chiffres.',
      'Cliquez sur Ajouter la numérotation et téléchargez.',
    ],
    faq: [
      {
        question: "Qu'est-ce que la numérotation Bates ?",
        answer:
          "Une numérotation continue pour un ensemble de documents : « ABC-000123 » désigne une seule page. Elle sert aux cabinets d'avocats, aux auditeurs et aux archives.",
      },
      {
        question: 'Comment continuer une série déjà commencée ?',
        answer:
          'Mettez le numéro suivant comme premier numéro, avec le même texte et le même nombre de chiffres.',
      },
      {
        question: 'Est-ce que je reçois un seul PDF ou plusieurs ?',
        answer:
          "Autant que vous en avez ajouté, un par un ou dans un ZIP. Pour un seul fichier, fusionnez-les d'abord.",
      },
      {
        question: 'Mes fichiers sont-ils envoyés sur un serveur ?',
        answer: 'Non. Ils sont numérotés sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Les numéros suivent l'ordre de la liste. Déplacez un fichier, et son intervalle change aussitôt.",
      'Avec trois chiffres, 1000 vient après 999. Prenez assez de chiffres dès le début, pour que fichiers et listes se trient bien.',
      "Les numéros sont du texte qu'on peut rechercher : un éditeur de PDF peut donc les changer. Protégez les fichiers si cela compte.",
      "Le texte et le numéro désignent ensemble une seule page : n'utilisez jamais deux fois un intervalle.",
    ],
  },
  name: 'Numérotation Bates',
  summary: 'Numérote plusieurs PDF en une seule série.',
  keywords: [
    'tampon bates',
    'plusieurs pdf',
    'juridique',
    'dossier',
    'pièces',
    'série',
    'numéroter',
  ],
  labels: {
    start: 'Ajouter la numérotation',
    working: 'Ajout de la numérotation…',
    done: 'Vos PDF sont prêts',
    options: {
      prefix: { label: 'Texte avant le numéro' },
      start: { label: 'Premier numéro' },
      length: { label: 'Nombre de chiffres, zéros compris' },
      suffix: { label: 'Texte après le numéro' },
      position: {
        label: 'Position',
        choices: {
          'bottom-right': 'En bas à droite',
          'bottom-center': 'En bas au centre',
          'bottom-left': 'En bas à gauche',
          'top-right': 'En haut à droite',
          'top-center': 'En haut au centre',
          'top-left': 'En haut à gauche',
        },
      },
      digits: { label: 'Chiffres', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distance au bord en mm' },
      size: { label: 'Taille des caractères en points' },
      bold: { label: 'Gras' },
    },
  },
  variants: {},
};
