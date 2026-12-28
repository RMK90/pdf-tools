import type { IdPhotoWords } from './types.ts';

export const fr: IdPhotoWords = {
  documents: {
    passport: 'Passeport',
    'passport-online': 'Passeport, demande en ligne',
    'id-card': "Carte d'identité",
    'id-card-online': "Carte d'identité, demande en ligne",
    visa: 'Visa',
    'visa-online': 'Visa, demande en ligne',
    'driving-licence': 'Permis de conduire',
    'driving-licence-online': 'Permis de conduire, demande en ligne',
    'residence-permit': 'Titre de séjour',
    citizenship: 'Nationalité, citoyenneté',
    'health-card': "Carte d'assurance maladie",
    'green-card': 'Green card (carte verte)',
    'dv-lottery': 'Loterie américaine (DV)',
    'uscis-forms': 'Autres formulaires USCIS',
    'pr-card': 'Carte de résident permanent',
    'pr-card-online': 'Résident permanent, en ligne',
    'pan-photo': 'Photo PAN, certificat numérique',
    'pan-signature': 'Signature PAN, avec certificat',
    'pan-card': 'Carte PAN, formulaire papier',
    'police-clearance': 'Certificat de police, FRRO',
    'carte-vitale': 'Carte Vitale',
    'transport-card': 'Carte de transport',
    'age-card': "Carte de preuve d'âge",
    'usual-photo': 'Photo 3 x 4 (formulaires et cartes)',
    'work-card': 'Livret de travail',
    infantil: 'Photo « infantil »',
    credencial: 'Photo « credencial »',
    'military-card': 'Carte militaire',
    absher: 'Absher, demande en ligne',
    'work-permit': 'Permis de travail',
    'emirates-id': 'Emirates ID',
    dni: "DNI (carte d'identité)",
    'nie-tie': 'NIE ou TIE',
  },
  notices: {
    'ca-passport':
      "Le bureau des passeports du Canada ne prend pas de photo faite à la maison : un photographe doit la prendre. La vôtre sert pour d'autres cartes et formulaires.",
    'de-documents':
      "Les administrations allemandes ne prennent que des photos numériques d'un photographe enregistré ou de leur borne. La vôtre sert pour d'autres cartes et candidatures.",
    'fr-documents':
      "La mairie ne prend que des photos d'un photographe professionnel ou d'une cabine agréée. La vôtre sert pour d'autres cartes et candidatures.",
    'fr-licence':
      "La demande en ligne prend une photo avec un code, d'un photographe ou d'une cabine agréés. La vôtre sert pour d'autres cartes et candidatures.",
    'fr-vitale':
      "L'Assurance maladie demande une photo d'un professionnel ou d'une cabine agréée. La vôtre sert pour d'autres cartes et candidatures.",
    'br-passport':
      'La police fédérale du Brésil prend la photo du passeport au guichet. Seuls les enfants de moins de 5 ans en apportent une, 5 x 7 cm sur fond blanc.',
  },
  visas: { 'us-visa': 'Visa américain', schengen: 'Visa Schengen' },
  tool: {
    country: 'Pays',
    document: 'Document',
    searched: 'Les plus recherchés',
    everyCountry: 'Tous les pays et régions',
    alternates: 'Le format change selon les administrations : regardez votre formulaire.',
    otherSize: 'Autre format',
    sizes: 'Ou un format',
    mm: '{size} mm',
    cm: '{size} cm',
    inch: '{size} pouces',
    pixels: '{pixels} pixels',
    atDpi: '{pixels} pixels à {dpi} ppp',
    asked: "Le format que demande l'administration.",
    usual: "Le format demandé d'habitude. Vérifiez auprès de l'administration.",
    hintLines: 'Déplacez le cadre pour que la tête soit entre les lignes.',
    hintPlain: 'Déplacez le cadre sur la partie à garder.',
    top: 'Sommet du crâne',
    chin: 'Menton',
    least: 'Poids à partir de (Ko)',
    most: "Poids jusqu'à (Ko)",
    form: 'Selon mon formulaire',
    formHint: 'Tapez les chiffres de votre formulaire ou de votre avis.',
    unit: 'Unité',
    unitPixels: 'Pixels',
    unitCm: 'Centimètres',
    width: 'Largeur',
    height: 'Hauteur',
    signature: "C'est une signature",
    within: 'Le fichier pèse {size}, dans vos limites.',
    tooSmall: 'Le fichier ne pèse que {size}. À {pixels} pixels, il ne peut pas peser plus.',
    tooLarge: 'Le fichier pèse encore {size}. À {pixels} pixels, il ne peut pas peser moins.',
    sheet: 'Planche à imprimer',
    paper: 'Papier',
    paperInch: '4 × 6 pouces',
    paperPhoto: '10 × 15 cm',
    paperA4: 'A4',
    fileType: 'Fichier',
    sheetCount: 'Photos sur la planche : {count}',
    sheetHint: 'Imprimez à 100 %, sans « ajuster à la page ».',
    sheetSave: 'Télécharger la planche',
  },
  tables: {
    byCountry: 'Formats par pays',
    other: 'Autres documents',
    others: 'Autres pays et régions',
    newTab: "s'ouvre dans un nouvel onglet",
    marks: 'Ce que veulent dire les marques',
    grades: {
      A: "Sans marque : nous avons lu le format sur une page ou dans un document de l'administration elle-même.",
      B: "† Il vient d'un document officiel vu seulement dans des résultats de recherche, ou lu pour nous par quelqu'un d'autre.",
      C: "* C'est le format demandé d'habitude, selon une entreprise qui vend des photos. Vérifiez auprès de l'administration avant d'imprimer.",
    },
    caption:
      "Formats des photos de passeport, de carte d'identité et de visa, largeur par hauteur. Les pixels sont à 300 ppp.",
    captionOther:
      "Formats des photos pour d'autres documents, largeur par hauteur. Les pixels sont à 300 ppp.",
    source: 'Source, {date}',
    checked:
      'Liste vérifiée pour la dernière fois le {date}. Les formats sans * ont un lien vers leur source, avec le jour où elle a été lue.',
    jump: 'Aller à un pays',
    filter: {
      label: 'Cherchez un pays ou un document',
      placeholder: 'Essayez « Maroc » ou « permis »',
      found: 'Résultats : {count}',
      none: "Aucun résultat. Essayez le nom d'un pays.",
    },
    country: 'Pays',
    passport: 'Passeport',
    idCard: "Carte d'identité",
    visa: 'Visa',
    document: 'Document',
    size: 'Format',
  },
  page: {
    title: "Format photo d'identité par pays - mm et pixels",
    description:
      "Format des photos d'identité, de passeport et de visa par pays, en mm, cm, pouces et pixels, avec la source officielle s'il y en a une. Outil gratuit.",
    h1: "Format des photos d'identité, de passeport et de visa par pays",
    intro:
      "En France et dans la plupart des pays, la photo d'identité mesure 35 x 45 mm, soit 413 x 531 pixels à 300 ppp. Le passeport canadien demande 50 x 70 mm, soit 591 x 827 pixels, et le visa américain 2 x 2 pouces, soit 600 x 600 pixels. Choisissez un format dans le tableau : l'outil s'ouvre avec lui.",
    howTo: [],
    faq: [
      {
        question: "Quelle est la taille d'une photo d'identité en cm, en pouces et en pixels ?",
        answer:
          '35 x 45 mm font 3,5 x 4,5 cm, environ 1,4 x 1,8 pouce, ou 413 x 531 pixels à 300 ppp.',
      },
      {
        question: 'La même photo va-t-elle pour le passeport et le visa ?',
        answer:
          'Seulement si les deux formats sont les mêmes. Le passeport français et le visa Schengen demandent 35 x 45 mm. Pour le visa américain, il faut une autre photo, de 2 x 2 pouces.',
      },
      {
        question: 'Quel est le format de la photo pour un visa américain ou Schengen ?',
        answer:
          'Visa américain : 2 x 2 pouces sur papier, environ 5 x 5 cm, ou une image carrée de 600 x 600 à 1200 x 1200 pixels. Visa Schengen : 35 x 45 mm.',
      },
      {
        question: 'Quel format de photo pour le passeport et la CIN au Maroc ?',
        answer:
          "D'habitude 35 x 45 mm pour les deux, selon une entreprise qui vend des photos. Nous ne l'avons pas lu sur une page officielle : demandez avant d'imprimer.",
      },
      {
        question: 'Quel est le format de la photo de passeport au Canada ?',
        answer:
          '50 x 70 mm, avec un visage de 31 à 36 mm. Un photographe doit prendre la photo. Pour un visa canadien, le format habituel est 35 x 45 mm.',
      },
    ],
    goodToKnow: [],
  },
};
