import type { LocalContent } from '../types.ts';

export const addText: LocalContent = {
  page: {
    title: 'Écrire sur un PDF gratuit en ligne - ajouter du texte',
    description:
      'Écrivez sur un PDF en ligne : cliquez où vous voulez et tapez. Ajoutez aussi des coches et des dates. Gratuit, sans inscription et sans rien envoyer.',
    h1: 'Écrire sur un PDF',
    intro:
      'Cliquez là où vous voulez écrire, et ajoutez des coches, des croix ou la date. Le texte déjà présent dans le fichier ne peut pas être modifié.',
    howTo: [
      'Choisissez un texte, une coche ou la date, et cliquez sur la page.',
      'Écrivez. Faites glisser pour déplacer, et ajustez la taille et la couleur.',
      'Cliquez sur Enregistrer et téléchargez.',
    ],
    faq: [
      {
        question: 'Puis-je modifier le texte déjà présent dans le PDF ?',
        answer:
          "Non, seulement en ajouter. Pour corriger un mot, changez-le dans le document d'origine et exportez-le à nouveau en PDF.",
      },
      {
        question: 'Le fond blanc supprime-t-il ce qui est dessous ?',
        answer:
          'Non, il le couvre seulement, et le texte dessous peut encore être copié. Pour supprimer des données privées, utilisez « Caviarder un PDF ».',
      },
      {
        question: 'Comment remplir un PDF sans champs de formulaire ?',
        answer:
          'Cliquez sur une ligne et tapez votre réponse, et utilisez la coche ou la croix pour les cases. Si le PDF a de vrais champs, « Remplir un formulaire PDF » est plus rapide.',
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Votre texte est ajouté sur votre appareil. Il disparaît quand vous fermez la page : enregistrez avant.',
      },
    ],
    goodToKnow: [
      "Le gras est disponible, mais pas l'italique. Les accents, le ç, le œ et les guillemets français fonctionnent.",
      'Le texte ajouté peut être sélectionné et recherché.',
      "Jusqu'à 500 éléments par fichier et 1 000 caractères par zone de texte.",
    ],
  },
  name: 'Ajouter du texte',
  summary: 'Ajoutez du texte, des coches et des dates à un PDF.',
  keywords: [
    'ajouter texte pdf',
    'écrire dans un pdf',
    'insérer du texte',
    'annoter',
    'zone de texte',
    'coche',
    'case à cocher',
    'date',
  ],
  labels: {
    start: 'Enregistrer',
    working: 'Enregistrement…',
    done: 'Votre PDF est prêt',
    options: {},
  },
  variants: {},
};
