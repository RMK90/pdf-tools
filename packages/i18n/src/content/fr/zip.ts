import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const zip: LocalContent = {
  page: {
    title: 'PDF en ZIP gratuit - compresser des fichiers en ligne',
    description:
      "Mettez un PDF en ZIP ou réunissez des fichiers de tout type. Ajoutez un mot de passe ou faites tenir le ZIP dans un e-mail. Rien n'est envoyé.",
    h1: 'PDF en ZIP',
    intro:
      'Réunissez PDF, photos, documents et tout autre fichier dans un seul ZIP. Ajoutez un mot de passe si besoin. Vous pouvez aussi compresser un fichier ZIP pour un mail.',
    howTo: [
      'Ajoutez vos fichiers, de tout type.',
      'Choisissez un mot de passe si besoin.',
      'Cliquez sur Créer le ZIP et téléchargez-le.',
    ],
    faq: [
      {
        question: 'Que ne peut pas faire un ZIP ?',
        answer:
          'Seul, il ne réduit presque pas les PDF ni les photos, déjà compressés. Il ne cache pas non plus les noms des fichiers : tout le monde les voit, même avec un mot de passe.',
      },
      {
        question: 'Quel mot de passe choisir ?',
        answer:
          "Le fort (AES-256) pour tout ce qui est privé. Windows ne l'ouvre pas seul : il faut un programme comme 7-Zip. Le faible s'ouvre dans Windows 10, mais il peut être cassé.",
      },
      {
        question: 'Comment faire tenir le ZIP dans un e-mail ?',
        answer:
          "Dans « Plus d'options », choisissez la limite de votre messagerie. Les images des PDF et les photos perdent en qualité jusqu'à ce que le ZIP passe. Sinon, vous en êtes informé.",
      },
      {
        question: 'Mes fichiers sont-ils envoyés sur un serveur ?',
        answer: "Non. Le ZIP est créé sur votre appareil, et le mot de passe n'en sort pas.",
      },
    ],
    goodToKnow: [
      'Un e-mail peut alourdir les pièces jointes de 37 %. Pour un e-mail de 25 Mo, le ZIP fait donc 18,2 Mo au plus.',
      'Sur un téléphone, un ZIP avec un mot de passe fort demande une application. Sur un Mac, il peut falloir un programme comme Keka.',
      'Les données cachées sont enlevées des PDF, JPG, PNG et WebP. Les fichiers Word, les vidéos et les autres ne sont pas examinés.',
      'Les fichiers de même nom reçoivent un numéro, comme report (2).pdf.',
      "Jusqu'à 1 000 fichiers et 500 Mo à la fois. Ajoutez les fichiers, pas les dossiers.",
    ],
  },
  name: 'Créer un ZIP',
  summary: 'Réunit des fichiers dans un ZIP, avec mot de passe si besoin.',
  keywords: [
    'compresser fichier zip pour mail',
    'compresser des fichiers',
    'créer un zip',
    'zip avec mot de passe',
    'zipper',
    'pièce jointe',
    'aes',
    '7-zip',
  ],
  labels: {
    start: 'Créer le ZIP',
    working: 'Compression et vérification…',
    done: 'Votre ZIP est prêt',
    options: {
      password: {
        label: 'Mot de passe',
        choices: {
          none: 'Sans mot de passe',
          strong: 'Mot de passe fort',
          weak: 'Mot de passe faible',
        },
        hints: {
          none: "Tout le monde peut l'ouvrir.",
          strong: "AES-256. Windows ne l'ouvre pas seul : il faut un programme comme 7-Zip.",
          weak: "S'ouvre dans Windows 10 sans autre programme, et Windows 11 peut le refuser. Il peut être cassé : pas pour des fichiers privés.",
        },
      },
      email: {
        label: 'Tenir dans un e-mail',
        choices: {
          off: 'Toute taille',
          mb10: '10 Mo',
          mb20: '20 Mo',
          mb25: '25 Mo',
          other: 'Autre taille',
        },
      },
      megabytes: { label: "Taille de l'e-mail en Mo" },
      clean: { label: "Enlever d'abord les données cachées des PDF et celles de l'appareil photo" },
    },
    says: {
      folder: "C'est un dossier, ou il est illisible. Ajoutez les fichiers eux-mêmes.",
      letters: 'Utilisez seulement des lettres anglaises, des chiffres et des signes, 99 au plus.',
      leftTitle: 'Certains fichiers ont encore leurs données cachées',
      leftWhy:
        "Aucun ZIP n'est encore créé. Les données cachées n'ont pas pu être enlevées de ces fichiers :",
      'why-locked': "Il faut un mot de passe pour l'ouvrir.",
      'why-signed': "Il porte une signature numérique, qu'une copie modifiée perdrait.",
      'why-kind': "Ce type d'image ne peut pas être traité ici.",
      'why-refused': "Aucune copie sans données cachées n'a pu être créée.",
      leaveOut: plural('Laisser ce fichier de côté', 'Laisser ces fichiers de côté'),
      asTheyAre: plural("L'ajouter tel quel", 'Les ajouter tels quels'),
      packed: plural('{count} fichier, {size} en tout', '{count} fichiers, {size} en tout'),
      'opens-none': "Windows, macOS, iPhone et Android l'ouvrent sans autre programme.",
      'opens-strong':
        "Avec un mot de passe fort. Pour l'ouvrir, il faut un programme comme 7-Zip sous Windows, et une application sur un téléphone.",
      'opens-weak':
        "Avec un mot de passe faible. Windows 10 et macOS l'ouvrent sans autre programme. Il peut être cassé, ne comptez pas dessus.",
      fits: 'Il tient dans un e-mail de {limit}.',
      tooLarge:
        'Il ne tient pas dans un e-mail de {limit}. Il devrait faire {room} au plus, et il fait {size}. Envoyez moins de fichiers à la fois.',
      smaller: plural('{count} fichier a été réduit', '{count} fichiers ont été réduits'),
      change: 'De {before} à {after}, soit {saving} de moins',
      nothingSmaller: "Aucun fichier n'a dû être réduit.",
      nothingToShrink: "Aucun des fichiers n'a pu être réduit.",
      cleaned: plural(
        '{count} PDF ou image a été examiné, et les données cachées trouvées ont été enlevées.',
        '{count} PDF et images ont été examinés, et les données cachées trouvées ont été enlevées.',
      ),
      others: plural(
        "{count} fichier d'un autre type n'a pas été examiné. Il peut contenir des données cachées.",
        "{count} fichiers d'un autre type n'ont pas été examinés. Ils peuvent contenir des données cachées.",
      ),
      packedAsTheyWere: 'Ajoutés avec leurs données cachées',
      wereLeftOut: 'Laissés de côté',
    },
  },
  variants: {},
};
