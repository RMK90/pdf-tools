import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Déverrouiller PDF gratuit - enlever le mot de passe',
    description:
      "Déverrouillez un PDF : supprimez son mot de passe et les restrictions d'impression, de copie et de modification. Gratuit, sans inscription et sans envoi.",
    h1: "Enlever le mot de passe d'un PDF",
    intro:
      "Obtenez une copie qui s'ouvre sans mot de passe. Les restrictions d'impression, de copie et de modification sont supprimées aussi.",
    howTo: [
      'Saisissez le mot de passe, si le fichier le demande.',
      'Cliquez sur Déverrouiller le PDF et téléchargez.',
    ],
    faq: [
      {
        question: "Peut-on supprimer le mot de passe d'un PDF sans le connaître ?",
        answer:
          "Seulement s'il s'ouvre sans : ses restrictions d'impression, de copie et de modification sont alors supprimées. Aucun mot de passe n'est deviné, et un mot de passe oublié ne peut pas être retrouvé.",
      },
      {
        question: "Comment déverrouiller un PDF pour le modifier ou l'imprimer ?",
        answer:
          "Cliquez sur Déverrouiller le PDF. Si le fichier s'ouvre sans mot de passe, vous n'avez rien à saisir. Votre copie n'a plus aucune restriction.",
      },
      {
        question: 'Ai-je le droit de déverrouiller un PDF ?',
        answer:
          "Oui, s'il est à vous ou si vous avez l'autorisation. La loi et tout accord sur le document s'appliquent toujours.",
      },
      {
        question: 'Mon fichier ou mon mot de passe sont-ils envoyés sur un serveur ?',
        answer:
          'Non. Le fichier est déverrouillé sur votre appareil, et le mot de passe ne le quitte pas.',
      },
    ],
    goodToKnow: [
      'Les pages, le texte, les signets, les liens, les commentaires et les champs restent tels quels.',
      "Une signature numérique n'est plus valable dans la copie déverrouillée.",
      "Si le fichier n'avait ni mot de passe ni restrictions, il reste inchangé.",
      'Mot de passe oublié ? Demandez-le à la personne qui vous a envoyé le fichier.',
    ],
  },
  name: 'Déverrouiller un PDF',
  summary: "Supprimez le mot de passe d'un PDF.",
  keywords: [
    'enlever mot de passe pdf',
    'supprimer mot de passe pdf',
    'débloquer',
    'déprotéger',
    'déchiffrer',
    'ouvrir un pdf protégé',
    'restrictions',
  ],
  labels: {
    start: 'Déverrouiller le PDF',
    working: 'Déverrouillage en cours…',
    done: 'Votre PDF est prêt',
    options: {},
  },
  variants: {},
};
