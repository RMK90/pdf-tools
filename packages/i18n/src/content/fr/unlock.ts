import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Déverrouiller PDF gratuit - enlever le mot de passe',
    description:
      "Déverrouillez un PDF dont vous connaissez le mot de passe, et enlevez les limites d'impression, de copie et de modification. Gratuit et sans inscription.",
    h1: "Enlever le mot de passe d'un PDF",
    intro:
      "Saisissez le mot de passe une dernière fois et recevez une copie qui s'ouvre sans lui. Vous pourrez aussi l'imprimer, la copier et la modifier. Rien n'est envoyé sur Internet.",
    howTo: [
      'Saisissez le mot de passe, si le fichier le demande.',
      'Cliquez sur Déverrouiller le PDF et téléchargez.',
    ],
    faq: [
      {
        question: "Peut-on supprimer le mot de passe d'un PDF sans le connaître ?",
        answer:
          "Non. Ici, les mots de passe ne sont ni devinés ni cassés. Si le fichier s'ouvre sans mot de passe, ses limites d'impression, de copie et de modification sont bien enlevées.",
      },
      {
        question: "Mon PDF s'ouvre, mais je ne peux ni l'imprimer ni le copier. Est-ce utile ?",
        answer:
          "Oui. Le fichier a des limites, mais pas de mot de passe à l'ouverture : il n'y a rien à saisir. Votre copie n'a plus de limites.",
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
      "Si le fichier n'avait ni mot de passe ni limites, vous le recevez inchangé.",
      "Mot de passe oublié ? Demandez-le à l'expéditeur du fichier. Il ne peut pas être déduit du PDF.",
    ],
  },
  name: 'Déverrouiller un PDF',
  summary: "Enlève un mot de passe connu et les limites d'impression.",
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
