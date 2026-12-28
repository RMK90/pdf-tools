import type { PageContent } from '../types.ts';

/** See the English file, and "ID photos" in docs/KEYWORDS.md. */
export const idPhotoPages: Readonly<Record<string, PageContent>> = {
  'id-photo': {
    title: "Recadrer une photo d'identité en ligne - 35 x 45 mm",
    description:
      "Recadrez une photo au format photo d'identité, 35 x 45 mm ou celui d'un autre pays. Choisissez le document et enregistrez. Gratuit, sans envoi.",
    h1: "Recadrer une photo au format photo d'identité",
    summary: 'Pour papiers, visas et formulaires, en millimètres ou en pixels exacts.',
    intro:
      "Pour un CV, une carte d'étudiant, un visa ou un club : choisissez le pays et le document, déplacez le cadre et enregistrez votre photo d'identité en ligne, au bon format.",
    howTo: [
      'Ajoutez une photo, puis choisissez le pays et le document.',
      'Déplacez le cadre pour que la tête soit entre les lignes.',
      "Cliquez sur Rogner l'image et téléchargez.",
    ],
    keywords: [
      'photo 35x45 en pixel',
      "format photo d'identité",
      "photo d'identité en ligne",
      'photo cv',
      'passeport',
    ],
    details: {
      heading: "Format photo d'identité : ce que demandent les administrations",
      note: "Lu dans les documents de chaque administration en décembre 2026. « Formats par pays », au-dessus de l'outil, mène aux autres pays et régions.",
      items: [
        {
          name: "France, carte d'identité et passeport",
          text: "35 x 45 mm, avec un visage de 32 à 36 mm. Le fond est uni et clair, et le blanc y est interdit. La photo vient d'un photographe ou d'une cabine agréée.",
        },
        {
          name: 'France, permis et carte Vitale',
          text: "Le permis en ligne prend une photo avec un code, d'un photographe ou d'une cabine agréés. La carte Vitale demande aussi une photo de professionnel, de 50 à 2000 Ko.",
        },
        {
          name: 'Canada, passeport',
          text: '50 x 70 mm, avec un visage de 31 à 36 mm. Un photographe doit la prendre : une photo faite à la maison ne convient pas.',
        },
      ],
      next: {
        text: 'Pour un voyage aux États-Unis, voyez {page}.',
        variant: 'us-visa',
      },
    },
    faq: [
      {
        question: "Puis-je faire ma photo d'identité moi-même ?",
        answer:
          "Pas pour la carte d'identité, le passeport ou le permis français : il faut un photographe ou une cabine agréée. Pour un CV, une carte de club ou certains visas, oui.",
      },
      {
        question: 'Combien fait une photo 35x45 en pixel ?',
        answer:
          '413 x 531 pixels à 300 points par pouce. Le fichier est enregistré avec ces dimensions.',
      },
      {
        question: "L'outil change-t-il le fond de la photo ?",
        answer:
          'Non, le fond reste tel quel. Placez-vous devant un mur uni et clair, avec la lumière du jour en face de vous.',
      },
      {
        question: 'Comment imprimer plusieurs photos sur une feuille ?',
        answer:
          'Ouvrez « Planche à imprimer » sous le résultat et choisissez 10 x 15 cm ou A4. Imprimez à 100 %, sinon les photos sont trop petites.',
      },
      {
        question: 'Mon portrait est-il envoyé sur un serveur ?',
        answer: 'Non. Votre navigateur recadre la photo, et elle reste sur votre appareil.',
      },
    ],
    goodToKnow: [
      "Les deux lignes montrent seulement où va la tête. L'outil ne regarde pas le visage.",
      "Sous « Plus d'options », tapez les dimensions de votre formulaire, un poids minimal et maximal, ou recadrez une signature.",
      "Vous recevez un JPG, sans le lieu ni les données de l'appareil.",
    ],
  },
  'us-visa': {
    title: 'Photo visa USA 5 x 5 cm - recadrer gratuitement en ligne',
    description:
      'Photo de visa américain au format 2 x 2 pouces ou 600 x 600 pixels : placez la tête entre les lignes et gardez un fichier sous 240 Ko. Gratuit.',
    h1: 'Recadrer une photo pour un visa américain',
    intro:
      'Le format de la photo pour un visa américain est carré : 2 x 2 pouces, soit environ 5 x 5 cm. Ajoutez la vôtre et enregistrez-la pour le papier ou pour le formulaire DS-160.',
    howTo: [
      'Ajoutez une photo sur fond blanc.',
      'Placez la tête entre les deux lignes.',
      "Cliquez sur Rogner l'image et enregistrez le JPG.",
    ],
    keywords: ['photo visa américain', 'format photo visa américain', 'photo visa usa', 'ds-160'],
    details: {
      heading: 'Les chiffres de la photo de visa',
      note: "Des pages photo du département d'État et des instructions de l'USCIS, décembre 2026.",
      items: [
        {
          name: 'Sur papier',
          text: '51 x 51 mm, avec 25 à 35 mm du menton au sommet du crâne. Le fond est blanc ou presque blanc.',
        },
        {
          name: 'Avec le DS-160',
          text: 'Un JPG carré de 600 x 600 à 1200 x 1200 pixels et de 240 Ko au plus. La tête occupe 50 à 69 % de la hauteur.',
        },
        {
          name: 'Pour la green card',
          text: 'Le formulaire I-485 demande deux photos identiques en couleur de 2 x 2 pouces, sur papier fin et brillant, sans retouche.',
        },
      ],
      next: {
        text: 'Pour un autre pays ou un autre document, voyez {page}.',
        variant: 'photo-sizes',
      },
    },
    faq: [
      {
        question: "L'ambassade prend-elle une photo que j'ai faite ?",
        answer:
          "L'ambassade ou le consulat décide pour chaque photo. Cette page règle le format, les pixels et le poids. Elle ne juge ni le visage ni le fond.",
      },
      {
        question: 'Est-ce la même photo que pour la France ?',
        answer:
          'Non. La photo française mesure 35 x 45 mm sur un fond clair mais pas blanc. Celle du visa américain est carrée, sur fond blanc.',
      },
      {
        question: 'Que faire si le formulaire refuse mon fichier ?',
        answer:
          'Choisissez « Visa, demande en ligne » dans la liste des documents. La photo est alors enregistrée en 600 x 600 pixels, avec 240 Ko au plus.',
      },
      {
        question: 'La photo de mon visa passe-t-elle sur un serveur ?',
        answer: 'Non. Tout se passe dans votre navigateur, et la photo reste chez vous.',
      },
    ],
    goodToKnow: [
      "Une photo de moins de 600 pixels doit être agrandie et devient floue. Prenez l'original de l'appareil.",
      'Coupez le filtre de beauté du téléphone avant de prendre la photo.',
      'Pour le papier, « Planche à imprimer » sous le résultat place six photos sur un tirage de 4 x 6 pouces. Imprimez à 100 %, sans bordure.',
    ],
  },
};
