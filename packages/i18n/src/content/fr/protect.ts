import type { LocalContent } from '../types.ts';

export const protect: LocalContent = {
  page: {
    title: 'Protéger PDF par mot de passe gratuit en ligne',
    description:
      "Protégez un PDF avec un mot de passe et un chiffrement AES-256, pour qu'il ne s'ouvre qu'avec lui. Gratuit, sans inscription et sans rien envoyer.",
    h1: 'Protéger un PDF par mot de passe',
    intro:
      "Il suffit d'un code pour protéger un PDF avec mot de passe : sans lui, personne ne l'ouvre. Vous pouvez aussi limiter l'impression, la copie et la modification. Rien n'est envoyé sur Internet.",
    howTo: [
      'Saisissez deux fois un mot de passe.',
      'Choisissez ce que vous voulez limiter, si besoin.',
      'Cliquez sur Protéger le PDF et téléchargez.',
    ],
    faq: [
      {
        question: 'La protection est-elle solide ?',
        answer:
          "Le fichier est chiffré en AES-256, ce qu'un PDF offre de plus sûr. Elle vaut ce que vaut votre mot de passe : prenez-le long et difficile à deviner.",
      },
      {
        question: "Et si j'oublie le mot de passe ?",
        answer:
          "Personne ne pourra plus ouvrir le fichier, nous non plus. Le mot de passe n'est conservé nulle part : gardez votre original en lieu sûr.",
      },
      {
        question: "Les limites d'impression et de copie marchent-elles vraiment ?",
        answer:
          'Seulement dans les programmes qui les respectent. Qui a le mot de passe peut en trouver un qui les ignore : comptez sur le mot de passe, pas sur elles.',
      },
      {
        question: 'Mon fichier ou mon mot de passe sont-ils envoyés sur un serveur ?',
        answer:
          'Non. Le fichier est chiffré sur votre appareil, et le mot de passe ne le quitte pas.',
      },
    ],
    goodToKnow: [
      "Pour changer le mot de passe d'un PDF protégé, ouvrez-le ici avec l'actuel et choisissez-en un nouveau.",
      "Une signature numérique n'est plus valable ensuite. Protégez d'abord le fichier, puis signez-le.",
      "Le mot de passe peut avoir jusqu'à 127 lettres et chiffres. Certains programmes gèrent mal les accents et les émojis.",
      'Transmettez le mot de passe autrement que le fichier, par exemple par téléphone.',
      'Fusionner ou convertir le fichier plus tard peut lui enlever son mot de passe : protégez-le en dernier.',
    ],
  },
  name: 'Protéger un PDF',
  summary: 'Verrouille un PDF par mot de passe.',
  keywords: [
    'protéger pdf avec mot de passe',
    'mettre un mot de passe',
    'verrouiller',
    'chiffrer',
    'crypter',
    'sécuriser',
    'code',
    'AES',
    'cadenas',
  ],
  labels: {
    start: 'Protéger le PDF',
    working: 'Chiffrement en cours…',
    done: 'Votre PDF est prêt',
    options: {
      noPrinting: { label: "Interdire l'impression" },
      noCopying: { label: 'Interdire la copie du texte et des images' },
      noEditing: { label: 'Interdire de modifier, de commenter et de remplir les formulaires' },
    },
  },
  variants: {},
};
