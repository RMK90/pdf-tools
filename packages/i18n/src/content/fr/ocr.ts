import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF gratuit en ligne - PDF scanné en texte',
    description:
      "Rendez un PDF scanné interrogeable pour chercher et copier son texte, ou extrayez le texte d'une image. Gratuit et sans inscription.",
    h1: "Reconnaître le texte d'un PDF scanné",
    intro:
      "Obtenez une copie de votre PDF avec un texte que vous pouvez chercher, sélectionner et copier. L'aspect des pages ne change pas.",
    howTo: [
      'Choisissez un PDF scanné, ou des images de ses pages.',
      'La lecture démarre automatiquement.',
      'Téléchargez le PDF, ou copiez le texte.',
    ],
    faq: [
      {
        question: "Qu'est-ce qui ne peut pas être lu ?",
        answer:
          "L'écriture à la main, les imprimés anciens et les mauvaises photos : sombres, floues ou de travers. L'arabe avec ses voyelles est moins bien lu, et elles sont souvent fausses. Vérifiez les noms et les nombres.",
      },
      {
        question: 'Puis-je modifier le PDF ensuite ?',
        answer:
          'Non. Chaque page reste une image, avec un texte invisible par-dessus pour chercher et copier. Pour changer les mots, copiez-les dans un éditeur de texte.',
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
          'Non. Il est lu sur votre appareil. Seules les données de la langue sont téléchargées, avant que vous choisissiez un fichier.',
      },
    ],
    goodToKnow: [
      'Les pages qui ont déjà du texte ne changent pas.',
      'Plusieurs images forment un seul PDF, avec une page pour chacune.',
      "Une page de côté ne peut pas être lue. Faites-la d'abord pivoter avec « Pivoter les pages ».",
      'Vous pouvez arrêter à tout moment et garder les pages déjà lues.',
      "La signature numérique est retirée, car la copie n'est plus le fichier signé.",
    ],
  },
  name: 'OCR PDF',
  summary: 'Rend un PDF scanné interrogeable.',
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
      failed: 'Échec du téléchargement.',
      retry: 'Réessayer',
      second: 'Seconde langue',
      none: 'Aucune',
      choice: '{language} ({size})',
      hint: 'Pour les pages en deux langues seulement. Les autres sont un peu moins bien lues avec elle.',
      digits: 'Les chiffres ٠ à ٩ sont souvent mal lus. Vérifiez chaque nombre.',
      waiting:
        'Les données de la langue sont encore en cours de téléchargement. Votre fichier sera lu dès leur arrivée.',
      lost: "Les données de la langue n'ont pas été téléchargées : votre fichier n'est pas encore lu. Vérifiez votre connexion.",
      firstOnly:
        'Seul le premier fichier a été ajouté. Vous pouvez choisir plusieurs images ensemble, mais un seul PDF à la fois.',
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
      givenUp: plural(
        'La lecture de la page {pages} prendrait trop de temps, donc elle reste telle quelle. Un scan plus net peut aider.',
        'La lecture des pages {pages} prendrait trop de temps, donc elles restent telles quelles. Un scan plus net peut aider.',
      ),
      check: 'Relisez le texte avant de vous y fier, surtout les noms et les nombres.',
      save: 'Enregistrer en TXT',
      hasTextTitle: 'Ce fichier a déjà du texte',
      hasText:
        "Vous pouvez déjà chercher et copier le texte de chaque page : il n'y avait rien à lire.",
      noWordsTitle: 'Aucun texte trouvé',
      noWords:
        "Aucun mot lisible n'a été trouvé. Il n'y a pas de copie à télécharger, car elle n'aurait rien de nouveau.",
      otherLetters:
        "Les pages sont peut-être dans une autre langue. Ajoutez-la comme seconde langue, puis choisissez de nouveau le fichier. Il n'y a pas de copie à télécharger, car elle n'aurait rien de nouveau.",
      turned:
        "Une page semble de côté ou à l'envers. Faites-la pivoter avec « Pivoter les pages », puis choisissez de nouveau le fichier. Il n'y a pas de copie à télécharger, car elle n'aurait rien de nouveau.",
      addLanguage: 'Ajouter une langue',
      refusedTitle: "Le PDF n'a pas passé le contrôle",
      refused:
        "La copie aurait été différente de votre fichier : elle ne peut pas être téléchargée. Votre original n'a pas changé. Vous pouvez toujours copier le texte.",
      refusedAt:
        "La copie n'a pas passé le contrôle à la page {page} : elle ne peut pas être téléchargée. Votre original n'a pas changé. Vous pouvez toujours copier le texte.",
    },
  },
  variants: {},
};
