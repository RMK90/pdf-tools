import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const zip: LocalContent = {
  page: {
    title: 'PDF en ZIP gratuit - compresser des fichiers en ligne',
    description:
      "Mettez un PDF en ZIP ou réunissez des fichiers de tout type. Ajoutez un mot de passe ou faites tenir le ZIP dans un e-mail. Rien n'est envoyé.",
    h1: 'PDF en ZIP',
    intro:
      'Réunissez PDF, photos et tout autre fichier dans un seul ZIP. Ajoutez un mot de passe, ou réduisez les fichiers pour un envoi par e-mail.',
    howTo: [
      'Ajoutez vos fichiers, de tout type.',
      'Choisissez un mot de passe si besoin.',
      'Cliquez sur Créer le ZIP et téléchargez-le.',
    ],
    faq: [
      {
        question: 'Que ne peut pas faire un ZIP ?',
        answer:
          'Il ne réduit presque pas les PDF ni les photos, déjà compressés. Et le mot de passe ne masque pas les noms des fichiers, sauf si vous cochez « Masquer aussi les noms des fichiers ».',
      },
      {
        question: 'Quels programmes ouvrent un ZIP avec mot de passe ?',
        answer:
          "Sous Windows, un programme comme 7-Zip : Windows seul ne peut pas l'ouvrir. Sur un téléphone, une application. Sur un Mac, il peut falloir un programme comme Keka.",
      },
      {
        question: 'Comment compresser un fichier ZIP pour un mail ?',
        answer:
          "Dans « Plus d'options », choisissez la limite de votre messagerie. Les images perdent en qualité jusqu'à ce que le ZIP passe. Si c'est impossible, aucun fichier n'est modifié, et vous pouvez créer plusieurs ZIP.",
      },
      {
        question: 'Mes fichiers sont-ils envoyés sur un serveur ?',
        answer: "Non. Le ZIP est créé sur votre appareil, et le mot de passe n'en sort pas.",
      },
    ],
    goodToKnow: [
      "Les pièces jointes peuvent grossir de 37 % à l'envoi. Pour une limite de 25 Mo, le ZIP fait donc 18,2 Mo au plus.",
      "Le mot de passe accepte jusqu'à 99 lettres anglaises, chiffres et symboles. Pour les autres lettres, les programmes divergent.",
      'Les données cachées sont supprimées des PDF, JPG, PNG et WebP. Les fichiers Word, les vidéos et les autres ne sont pas examinés.',
      'Les noms en double reçoivent un numéro, comme report (2).pdf.',
      "Jusqu'à 1 000 fichiers et 500 Mo à la fois. Ajoutez les fichiers, pas les dossiers.",
    ],
  },
  name: 'Créer un ZIP',
  summary: 'Réunit vos fichiers dans un seul ZIP.',
  keywords: [
    'compresser fichier zip pour mail',
    'compresser des fichiers',
    'créer un zip',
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
        choices: { none: 'Sans mot de passe', aes: 'Avec mot de passe' },
        hints: {
          none: "Tout le monde peut l'ouvrir.",
          aes: "AES-256. Pour l'ouvrir, il faut un programme comme 7-Zip sous Windows et une application sur un téléphone.",
        },
      },
      hideNames: { label: 'Masquer aussi les noms des fichiers' },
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
      megabytes: { label: "Limite de l'e-mail en Mo" },
      thinScans: {
        label:
          'Autoriser moins de 120 pixels par pouce pour les scans : les petits caractères peuvent devenir difficiles à lire',
      },
      clean: {
        label:
          "Supprimer les données cachées des PDF et celles de l'appareil photo dans les photos",
      },
    },
    says: {
      folder: "C'est un dossier, ou il est illisible. Ajoutez les fichiers eux-mêmes.",
      letters:
        'Utilisez seulement des lettres anglaises, des chiffres et des symboles, 99 au plus.',
      leftTitle: 'Certains fichiers ont encore des données cachées',
      leftWhy:
        "Aucun ZIP n'a encore été créé. Les données cachées n'ont pas pu être supprimées de ces fichiers :",
      'why-locked': "Il faut un mot de passe pour l'ouvrir.",
      'why-signed': 'Il porte une signature numérique, qui serait perdue.',
      'why-kind': "Ce format d'image n'est pas pris en charge.",
      'why-refused': "Aucune copie sans données cachées n'a pu être créée.",
      leaveOut: plural('Laisser ce fichier de côté', 'Laisser ces fichiers de côté'),
      asTheyAre: plural("L'ajouter sans le modifier", 'Les ajouter sans les modifier'),
      packed: plural('{count} fichier, {size} en tout', '{count} fichiers, {size} en tout'),
      'opens-none': "Windows, macOS, iPhone et Android l'ouvrent sans autre programme.",
      'opens-aes':
        "Il a un mot de passe (AES-256). Pour l'ouvrir, il faut un programme comme 7-Zip sous Windows et une application sur un téléphone.",
      fits: 'Il tient dans un e-mail de {limit}.',
      tooLarge:
        'Il ne tient pas dans un e-mail de {limit}. Le ZIP fait {size}, et la limite est de {room}. Envoyez moins de fichiers à la fois.',
      smaller: plural('{count} fichier a été réduit', '{count} fichiers ont été réduits'),
      change: 'De {before} à {after}, soit {saving} de moins',
      nothingSmaller: "Aucun fichier n'a dû être réduit.",
      noneSmaller: "Aucun fichier n'a été réduit.",
      cleaned: plural(
        '{count} PDF ou image a été examiné, et les données cachées trouvées ont été supprimées.',
        '{count} PDF et images ont été examinés, et les données cachées trouvées ont été supprimées.',
      ),
      others: plural(
        "{count} fichier d'un autre type n'a pas été examiné. Il peut contenir des données cachées.",
        "{count} fichiers d'un autre type n'ont pas été examinés. Ils peuvent contenir des données cachées.",
      ),
      packedAsTheyWere: 'Ajoutés avec leurs données cachées',
      wereLeftOut: 'Laissés de côté',
      twoSteps:
        "Les noms des fichiers sont masqués. Pour l'ouvrir, extrayez avec le mot de passe le ZIP qu'il contient, puis ouvrez celui-ci.",
      sizeTitle: 'Il ne tient pas dans un seul e-mail',
      sizeWhy:
        "Aucun ZIP n'a encore été créé, et aucun fichier n'a été modifié. Pour un e-mail de {limit}, le ZIP peut faire {room} au plus. Même avec chaque fichier réduit au maximum, il ferait {least}.",
      tooLargeAlone: plural(
        "Ce fichier est trop lourd pour un e-mail, même réduit au maximum. Créer plusieurs ZIP n'y change rien, il serait donc laissé de côté :",
        "Ces fichiers sont trop lourds pour un e-mail, même réduits au maximum. Créer plusieurs ZIP n'y change rien, ils seraient donc laissés de côté :",
      ),
      mustShrink: plural(
        'Pour tenir dans un e-mail, ce fichier doit être réduit :',
        'Pour tenir dans un e-mail, ces fichiers doivent être réduits :',
      ),
      scansKept:
        "Les scans gardent au moins 120 pixels par pouce. Vous pouvez changer cela dans « Plus d'options ».",
      sendSeveral: plural("Créer {count} ZIP pour l'e-mail", 'Créer {count} ZIP, un par e-mail'),
      sendOne: plural("L'ajouter sans le modifier, {size}", 'Créer un seul ZIP quand même, {size}'),
      severalDone: plural('Votre ZIP est prêt', 'Vos {count} ZIP sont prêts'),
      eachFits: plural(
        'Il tient dans un e-mail de {limit}.',
        'Chaque ZIP tient dans un e-mail de {limit}. Envoyez-en un par e-mail.',
      ),
      stayedOut: plural(
        'Laissé de côté, car trop lourd pour un e-mail',
        'Laissés de côté, car trop lourds pour un e-mail',
      ),
      changeScans:
        'De {before} à {after}, soit {saving} de moins. Ses scans ont maintenant {dpi} pixels par pouce.',
      saveAll: plural('Enregistrer le ZIP', 'Enregistrer les {count} ZIP'),
      mayAsk: 'Votre navigateur peut demander si plusieurs téléchargements sont autorisés.',
      oneOf: 'fichiers {number} sur {total}.zip',
    },
  },
  variants: {},
};
