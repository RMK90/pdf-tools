import type { LocalContent } from '../types.ts';

export const inspect: LocalContent = {
  page: {
    title: "Lire les métadonnées et données cachées d'un PDF en ligne",
    description:
      "Voyez ce qu'un PDF contient sans le montrer : métadonnées, commentaires, texte caché, pièces jointes, scripts. Enregistrez une copie sans eux.",
    h1: "Voir et supprimer les données cachées d'un PDF",
    intro:
      "Vous pouvez lire les métadonnées d'un PDF en ligne, mais aussi ses commentaires, son texte caché, ses pièces jointes et ses scripts. Enregistrez ensuite une copie sans eux.",
    howTo: [
      'Choisissez un PDF et lisez le rapport.',
      'Décochez ce que vous gardez, puis cliquez sur « Enregistrer une copie nettoyée ».',
    ],
    faq: [
      {
        question: 'Les mots sous un rectangle noir sont-ils encore dans le fichier ?',
        answer:
          'Vous pouvez le vérifier ici. Si le fichier contient encore des mots sous un rectangle ou une image, le rapport les montre. Il ne trouve ni les mots dans les images, ni ceux qui sont couverts en partie.',
        next: { text: 'Pour noircir des mots et les supprimer vraiment : {page}', tool: 'redact' },
      },
      {
        question: "Qu'est-ce qui ne peut pas être trouvé ?",
        answer:
          'Les mots dans les images, le contenu des pièces jointes, les mots couverts en partie et les images sous un rectangle. Le rapport dit ce qui a été cherché. Il peut y avoir autre chose.',
      },
      {
        question: 'Peut-on vérifier ici si un PDF contient un virus ?',
        answer:
          "Non, ce n'est pas une recherche de virus. On voit ce qu'un fichier contient et peut faire, comme des scripts et des liens, mais pas s'ils causent des dégâts. Rien ne quitte votre appareil.",
      },
      {
        question: 'Comment enlever des noms que tout le monde voit ?',
        answer: 'Cet outil ne touche pas aux mots visibles.',
        next: { text: 'Pour les supprimer pour de bon : {page}', tool: 'redact' },
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer: 'Non. Il est lu sur votre appareil, et le rapport y reste aussi.',
      },
    ],
    goodToKnow: [
      "Le texte caché peut être blanc, sous une forme, hors de la page ou sur un calque masqué. Cliquez sur les mots du rapport pour voir l'endroit.",
      'Les pages gardent leur aspect, sauf là où commentaires, réponses ou texte pâle ont disparu. Si autre chose devait changer, vous ne recevez aucun fichier.',
      "Les signets et les balises pour lecteurs d'écran sont conservés. Ils peuvent répéter des mots des pages.",
      'Les liens web, les réponses de formulaire et le texte recherchable des scans sont conservés si vous ne les cochez pas.',
      "La signature numérique est toujours supprimée, car la copie n'est plus le fichier signé.",
    ],
  },
  name: 'Voir les données cachées',
  summary: "Voyez ce qu'un PDF contient en plus de ses pages, et supprimez-le.",
  keywords: [
    'lire métadonnées pdf en ligne',
    'métadonnées',
    'données cachées',
    'texte caché',
    'calques',
    'commentaires',
    'pièces jointes',
    'nettoyer pdf',
    'inspecter',
  ],
  labels: {
    start: 'Enregistrer une copie nettoyée',
    working: 'Suppression et vérification…',
    done: 'Votre copie est prête',
    options: {
      'covered-text': { label: 'Texte sous un rectangle ou une image' },
      'hidden-text': { label: 'Texte caché' },
      'scan-text': { label: 'Texte recherchable des pages scannées' },
      'hidden-layers': { label: 'Calques masqués' },
      comments: { label: 'Commentaires' },
      properties: { label: 'Propriétés' },
      attachments: { label: 'Pièces jointes' },
      scripts: { label: 'Scripts' },
      launch: { label: "Lancement d'autres programmes" },
      submit: { label: 'Envoi des données du formulaire' },
      'web-links': { label: 'Liens web' },
      thumbnails: { label: 'Miniatures' },
      'private-notes': { label: 'Données laissées par des programmes' },
      answers: { label: 'Réponses dans les champs de formulaire' },
      'faint-text': { label: 'Texte très pâle' },
      'tiny-text': { label: 'Texte très petit' },
    },
  },
  variants: {},
};
