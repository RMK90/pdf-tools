import type { LocalContent } from '../types.ts';

export const deletePages: LocalContent = {
  page: {
    title: "Supprimer des pages d'un PDF gratuit en ligne",
    description:
      "Supprimez des pages d'un PDF et gardez le reste dans un nouveau fichier. Cliquez sur celles qui sont de trop ou tapez leurs numéros. Gratuit.",
    h1: "Supprimer des pages d'un PDF",
    intro:
      'Cliquez sur les pages en trop et enregistrez le reste dans un nouveau fichier. Votre original ne change pas.',
    howTo: [
      'Cliquez sur les pages à supprimer, ou tapez leurs numéros : 2, 4-6.',
      'Cliquez sur Supprimer les pages et téléchargez.',
    ],
    faq: [
      {
        question: 'Peut-on récupérer les pages supprimées ?',
        answer:
          'Pas à partir du nouveau fichier : elles sont supprimées, pas masquées. Votre original les contient toujours : gardez-le au cas où.',
      },
      {
        question: 'Comment supprimer les pages blanches ?',
        answer:
          'Cliquez sur chacune. Elles ne sont pas repérées automatiquement, car une page qui semble vide peut porter un tampon ou une note.',
      },
      {
        question: 'Les numéros de page imprimés changent-ils ?',
        answer:
          'Non. Un numéro imprimé fait partie de sa page : il y aura un saut là où vous avez supprimé des pages.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Les pages sont supprimées sur votre appareil, et cela fonctionne hors ligne une fois le fichier ouvert.',
      },
    ],
    goodToKnow: [
      'Les signets et les liens qui mènent à une page supprimée disparaissent avec elle.',
      'Il doit rester au moins une page.',
      "Si le PDF est protégé par un mot de passe, le nouveau fichier garde le même. Les restrictions d'impression ou de copie ne sont pas reprises.",
      "Fonctionne bien jusqu'à environ 200 Mo et 4 000 pages sur un ordinateur, ou 60 Mo sur un téléphone.",
    ],
  },
  name: 'Supprimer des pages',
  summary: "Retirez d'un PDF les pages en trop.",
  keywords: ['enlever des pages', 'effacer des pages', 'retirer', 'pages blanches', 'pages vides'],
  labels: {
    start: 'Supprimer les pages',
    working: 'Suppression en cours…',
    done: 'Votre PDF est prêt',
    options: {},
  },
  variants: {},
};
