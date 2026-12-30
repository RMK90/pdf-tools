import type { LocalContent } from '../types.ts';

export const protect: LocalContent = {
  page: {
    title: 'Protéger PDF par mot de passe gratuit en ligne',
    description:
      "Protégez un PDF avec un mot de passe et un chiffrement AES-256, pour qu'il ne s'ouvre qu'avec lui. Gratuit, sans inscription et sans rien envoyer.",
    h1: 'Protéger un PDF par mot de passe',
    intro:
      "Verrouillez un PDF pour qu'il ne s'ouvre qu'avec votre mot de passe. Vous pouvez aussi restreindre l'impression, la copie et la modification.",
    howTo: [
      'Saisissez deux fois un mot de passe.',
      'Choisissez ce que vous voulez restreindre, si besoin.',
      'Cliquez sur Protéger le PDF et téléchargez.',
    ],
    faq: [
      {
        question: 'La protection est-elle solide ?',
        answer:
          'Le fichier est chiffré en AES-256, la méthode la plus solide pour un PDF. Tout dépend de votre mot de passe : choisissez-le long et difficile à deviner.',
      },
      {
        question: "Et si j'oublie le mot de passe ?",
        answer:
          "Personne ne pourra plus ouvrir le fichier, nous non plus. Le mot de passe n'est conservé nulle part : gardez votre original en lieu sûr.",
      },
      {
        question: "Les restrictions d'impression et de copie fonctionnent-elles vraiment ?",
        answer:
          'Seulement dans les programmes qui les respectent. Une personne qui a le mot de passe peut en trouver un qui les ignore : fiez-vous au mot de passe, pas à elles.',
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
  summary: 'Verrouillez un PDF par mot de passe.',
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
