import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF gratuit en ligne - PDF scanné en texte',
    description:
      "Transformez un PDF scanné en un PDF où chercher et copier du texte, ou récupérez le texte d'une image. Gratuit et sans inscription.",
    h1: "Reconnaître le texte d'un PDF scanné",
    intro:
      "Vous recevez une copie de votre PDF scanné avec un texte à chercher, à sélectionner et à copier. L'aspect des pages ne change pas. Vous pouvez aussi enregistrer le texte seul, ou passer d'une image au texte. Rien n'est envoyé sur Internet.",
    howTo: [
      'Choisissez un PDF scanné, ou des images de ses pages.',
      'Patientez. La lecture commence toute seule.',
      'Téléchargez le PDF, ou copiez le texte.',
    ],
    faq: [
      {
        question: "Qu'est-ce qui ne peut pas être lu ?",
        answer:
          "L'écriture à la main, les imprimés anciens et les mauvaises photos : sombres, floues ou de travers. L'arabe avec toutes ses voyelles est moins bien lu, et les voyelles sont souvent fausses. Vérifiez toujours les noms et les nombres.",
      },
      {
        question: 'Puis-je modifier le PDF ensuite ?',
        answer:
          'Non. La page reste une image, avec un texte invisible par-dessus pour chercher et copier. Pour changer les mots, copiez-les dans un logiciel de texte.',
        next: {
          text: 'Pour modifier le texte dans Word, utilisez {page}.',
          tool: 'pdf-to-word/scan',
        },
      },
      {
        question: 'Quelles langues sont lues ?',
        answer:
          'Français, anglais, arabe, espagnol, portugais, allemand et italien. Si vos pages contiennent deux de ces langues, choisissez la seconde avant de choisir le fichier.',
      },
      {
        question: 'Le nombre de pages est-il limité ?',
        answer:
          "Non, ni le nombre de fichiers par jour. Un fichier peut avoir jusqu'à 500 Mo. Les longs fichiers prennent du temps, surtout sur un téléphone.",
      },
      {
        question: 'Mon fichier est-il envoyé sur un serveur ?',
        answer:
          'Non. Il est lu sur votre appareil. Seule la langue est chargée, avant que vous choisissiez un fichier.',
      },
    ],
    goodToKnow: [
      'Les pages qui ont déjà du texte ne changent pas.',
      'Plusieurs images forment un seul PDF, avec une page pour chacune.',
      'Une page couchée ne peut pas être lue. Tournez-la avant avec « Pivoter les pages ».',
      'Vous pouvez arrêter à tout moment et garder les pages déjà lues.',
      "La signature numérique est retirée, car la copie n'est plus le fichier signé.",
    ],
  },
  name: 'PDF avec texte (OCR)',
  summary: 'Lit le texte des scans, pour le chercher et le copier.',
  keywords: [
    'ocr',
    'ocr pdf gratuit en ligne',
    'pdf scanné en texte',
    'image en texte',
    'reconnaissance de texte',
    'rendre un pdf interrogeable',
    'scanner',
  ],
  labels: {
    start: 'Lire le texte',
    working: 'Lecture du texte…',
    done: 'Votre PDF avec texte',
    options: {},
    says: {
      language: 'Langue des pages : {language} ({size})',
      languageWith:
        'Langue des pages : {language} ({size}), avec {helper} ({helperSize}) pour les nombres et les lettres latines',
      loading: 'Chargement…',
      ready: 'Prêt',
      failed: 'Échec du chargement.',
      retry: 'Réessayer',
      second: 'Seconde langue',
      none: 'Aucune',
      choice: '{language} ({size})',
      hint: 'Pour les pages en deux langues seulement. Les autres sont un peu moins bien lues avec elle.',
      digits: 'Les chiffres ٠ à ٩ sont souvent mal lus. Vérifiez chaque nombre.',
      waiting: 'La langue se charge encore. Votre fichier sera lu dès son arrivée.',
      lost: "La langue ne s'est pas chargée : votre fichier n'est pas encore lu. Vérifiez votre connexion.",
      firstOnly:
        'Seul le premier fichier a été pris. Plusieurs images peuvent aller ensemble, mais les PDF vont un par un.',
      read: '{done} pages lues sur {total}',
      stop: 'Arrêter et garder ces pages',
      added: plural(
        'Vous pouvez maintenant chercher et copier le texte de {count} page.',
        'Vous pouvez maintenant chercher et copier le texte de {count} pages.',
      ),
      unread: plural(
        'La page {pages} a été difficile à lire. Il peut manquer beaucoup de texte.',
        'Les pages {pages} ont été difficiles à lire. Il peut manquer beaucoup de texte.',
      ),
      hadText: plural(
        "La page {pages} avait déjà du texte et n'a pas changé.",
        "Les pages {pages} avaient déjà du texte et n'ont pas changé.",
      ),
      withoutWords: plural(
        'Aucun texte trouvé sur la page {pages}.',
        'Aucun texte trouvé sur les pages {pages}.',
      ),
      notReached: plural(
        "La page {pages} n'a pas été lue, car vous avez arrêté.",
        "Les pages {pages} n'ont pas été lues, car vous avez arrêté.",
      ),
      check: 'Relisez le texte avant de vous y fier, surtout les noms et les nombres.',
      save: 'Enregistrer en TXT',
      hasTextTitle: 'Ce fichier a déjà du texte',
      hasText: "Chaque page a un texte à chercher et à copier : il n'y avait rien à lire.",
      noWordsTitle: 'Aucun texte trouvé',
      noWords:
        "Aucun mot lisible n'a été trouvé. Il n'y a pas de copie, car elle n'aurait rien de nouveau.",
      otherLetters:
        "Les pages sont peut-être dans une autre langue. Ajoutez-la comme seconde langue, puis choisissez de nouveau le fichier. Il n'y a pas de copie, car elle n'aurait rien de nouveau.",
      turned:
        "Une page semble couchée ou à l'envers. Tournez-la avec « Pivoter les pages », puis choisissez de nouveau le fichier. Il n'y a pas de copie, car elle n'aurait rien de nouveau.",
      addLanguage: 'Ajouter une langue',
      refusedTitle: "Le PDF n'a pas passé le contrôle",
      refused:
        "La copie n'aurait pas été comme votre fichier : vous ne la recevez donc pas. Votre original n'a pas changé. Vous pouvez quand même prendre le texte.",
      refusedAt:
        "La copie a échoué à la page {page} : vous ne la recevez donc pas. Votre original n'a pas changé. Vous pouvez quand même prendre le texte.",
    },
  },
  variants: {},
};
