import type { HomeWords } from './types.ts';

export const home: HomeWords = {
  groups: {
    sign: 'Modifier et signer',
    convert: 'Convertir',
    organise: 'Organiser les pages',
    protect: 'Confidentialité',
    edit: 'Numéros et marques',
    optimise: 'Compresser',
    images: 'Images',
    files: 'Fichiers',
  },
  intro:
    'Modifiez, convertissez, signez et protégez vos PDF gratuitement. Sans compte, et vos documents ne sont jamais transmis à des tiers.',
  ticks: {
    device: 'Vos fichiers restent sur votre appareil',
    tested: "Testé : rien n'est envoyé",
    source: 'Code ouvert',
  },
  card: {
    title: 'Ouvrir un fichier',
    text: "Un PDF s'ouvre dans l'éditeur. Pour un scan, une image ou un ZIP, vous choisissez quoi faire.",
    uploads: "Aucun fichier n'est envoyé.",
    all: 'Voir tous les outils',
  },
  open: {
    drop: "Déposez-le n'importe où",
    question: 'Que voulez-vous faire ?',
    another: 'Choisir un autre fichier',
    scan: 'PDF scanné',
    image: 'Image',
    archive: 'Fichier ZIP',
    files: { one: '{count} fichier', many: '{count} fichiers', other: '{count} fichiers' },
    unknown: "Aucun autre outil ici n'ouvre ce type de fichier.",
    mixed: "Aucun autre outil ici n'accepte ces fichiers ensemble.",
    empty: 'Ce fichier est vide.',
    folder: "C'est un dossier. Choisissez plutôt les fichiers qu'il contient.",
    damaged: 'Ce fichier est endommagé. Certaines pages sont peut-être récupérables.',
    tooLarge: "C'est trop volumineux pour être ouvert ici. La limite est de {limit}.",
    notLoaded: "Le fichier n'a pas pu être ouvert. Vérifiez votre connexion et réessayez.",
    again: 'Avec {tools}, vous choisirez à nouveau le fichier une fois la langue chargée.',
  },
  measured: {
    title: 'Mesuré sur des fichiers publics',
    how: 'Comment nous testons',
    word: { figure: 'Garde la mise en page', on: 'vérifié sur 55 fichiers publics' },
    arabic: {
      figure: '62 % → 91 %',
      on: 'des mots bien copiés dans Chrome, sur une page de chacun de neuf PDF en arabe',
    },
    hidden: { figure: '14 sur 56', on: 'PDF publics contenaient du texte caché' },
    ocr: { figure: '7 langues', on: 'le français et six autres' },
  },
  star: 'Ajoutez une étoile à un outil pour le garder en haut.',
  source: { title: 'Code ouvert', text: 'Tout le monde peut lire le code.' },
  languages: { title: 'Sept langues', text: 'La plupart des outils, dans les sept.' },
  search: {
    pdfTo: 'Compresser un PDF à {size}',
    imageTo: 'Réduire une image à {size}',
    none: 'Aucun résultat',
    noneText: 'Essayez un autre mot, comme « fusionner » ou « signer ».',
    found: {
      one: '{count} résultat. Choisissez avec les flèches, ouvrez avec Entrée.',
      many: '{count} résultats. Choisissez avec les flèches, ouvrez avec Entrée.',
      other: '{count} résultats. Choisissez avec les flèches, ouvrez avec Entrée.',
    },
  },
};
