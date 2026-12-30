import type { LocalContent } from '../types.ts';

export const fillForm: LocalContent = {
  page: {
    title: 'Remplir PDF en ligne gratuit - sans inscription',
    description:
      "Remplissez les champs d'un formulaire PDF directement sur la page, puis gardez-les modifiables ou figez vos réponses. Gratuit et sans rien envoyer.",
    h1: 'Remplir un formulaire PDF',
    intro:
      'Tapez vos réponses dans les champs, directement sur la page. Gardez-les modifiables, ou figez-les.',
    howTo: [
      'Remplissez les champs. Tab passe au suivant.',
      'Choisissez si les réponses pourront être modifiées.',
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: "Pourquoi mon formulaire n'a-t-il pas de champs ?",
        answer:
          'Il ressemble à un formulaire, mais ses lignes et ses cases sont dessinées. Utilisez « Écrire sur un PDF » pour mettre du texte par-dessus.',
      },
      {
        question: 'Pourquoi certains formulaires officiels ne fonctionnent-ils pas ici ?',
        answer:
          "Ils utilisent le format XFA et affichent souvent seulement « Please wait ». Peu de programmes savent les lire. Demandez un formulaire PDF ordinaire à l'expéditeur.",
      },
      {
        question: 'Les totaux sont-ils calculés ?',
        answer:
          "Non. Pour votre sécurité, les scripts d'un document ne sont jamais exécutés ici. Tapez vous-même les totaux et relisez vos réponses, car le formulaire ne le fera pas.",
      },
      {
        question: "Ce que j'écris est-il envoyé sur un serveur ?",
        answer:
          'Non. Le formulaire est rempli et enregistré sur votre appareil, et vos réponses ne sont pas conservées.',
      },
    ],
    goodToKnow: [
      'Les réponses figées deviennent du texte ordinaire. Elles ne se modifient plus comme des champs.',
      'Si vous modifiez un champ dans un autre programme, la police peut être différente.',
      'Les champs de signature restent vides. Pour signer, utilisez ensuite « Signer un PDF ».',
      "Les champs qu'un script aurait calculés gardent leur valeur.",
    ],
  },
  name: 'Remplir un formulaire',
  summary: "Remplissez les champs d'un formulaire PDF.",
  keywords: [
    'formulaire',
    'champs',
    'compléter',
    'demande',
    'sans inscription',
    'remplir et signer',
    'cases',
  ],
  labels: {
    start: 'Enregistrer',
    working: 'Enregistrement…',
    done: 'Votre PDF est prêt',
    options: { flatten: { label: "Figer les réponses, pour qu'elles ne soient plus modifiables" } },
  },
  variants: {},
};
