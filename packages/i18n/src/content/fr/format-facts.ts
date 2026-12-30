import type { OwnText } from './compress-sizes.ts';
import { formatOf, pagePicture, photoText } from '../measured/index.ts';

const names = {
  size: 'Poids',
  quality: 'Qualité',
  clear: 'Zones transparentes',
  when: 'À quoi cela convient',
} as const;

const own = (
  description: string,
  heading: string,
  note: string,
  [size, quality, clear, when]: readonly [string, string, string, string],
  next: OwnText['details']['next'],
  faq: OwnText['faq'],
  goodToKnow: OwnText['goodToKnow'],
): OwnText => ({
  description,
  details: {
    heading,
    note,
    items: [
      { name: names.size, text: size },
      { name: names.quality, text: quality },
      { name: names.clear, text: clear },
      { name: names.when, text: when },
    ],
    next,
  },
  faq,
  goodToKnow,
});

const photoNote = `Mesuré avec une photo d'essai de ${photoText('fr').megapixels} mégapixels, enregistrée dans chaque format.`;
const pageNote = "Mesuré avec deux pages A4 d'essai, une de texte et une scannée en couleur.";
const imagesUploaded = {
  question: 'Mes images sont-elles envoyées sur un serveur ?',
  answer: 'Non. Le PDF est créé sur votre appareil.',
} as const;
const fileUploaded = {
  question: 'Mon fichier est-il envoyé sur un serveur ?',
  answer: 'Non. Les images sont créées sur votre appareil.',
} as const;

const photo = {
  jpg: formatOf('fr', 'jpg'),
  png: formatOf('fr', 'png'),
  webp: formatOf('fr', 'webp'),
};
const page = (kind: 'typed' | 'scan', format: 'jpg' | 'png', dpi: 72 | 150 | 300) =>
  pagePicture('fr', kind, format, dpi);

/** Pictures into a PDF, by the id of the variant. */
export const picturesToPdfFacts: Readonly<Record<'jpg' | 'png' | 'webp', OwnText>> = {
  jpg: own(
    "Convertissez vos JPG en PDF sans perte de qualité. Réunissez plusieurs photos dans un seul fichier, dans l'ordre de votre choix. Gratuit, sans inscription.",
    'Le JPG dans un PDF',
    photoNote,
    [
      `Le PDF est aussi lourd que ses images : un JPG de ${photo.jpg.file} a donné un PDF de ${photo.jpg.pdf}.`,
      "Rien n'est perdu. Un PDF peut contenir un JPG tel que l'appareil photo l'a enregistré.",
      "Le JPG n'en a pas. Elles sont devenues blanches ou noires à l'enregistrement en JPG.",
      'Les photos, et les papiers photographiés avec un téléphone.',
    ],
    {
      text: "Les captures d'écran et les dessins ont des bords plus propres dans ce format : {page}",
      variant: 'png',
    },
    [
      {
        question: 'Comment garder léger un PDF avec beaucoup de JPG ?',
        answer:
          "Créez d'abord le PDF en pleine qualité, puis compressez-le à la taille voulue. Toutes les images diminuent alors ensemble et se ressemblent.",
      },
      {
        question: 'JPEG et JPG, est-ce la même chose ?',
        answer:
          "Oui. Les anciens systèmes n'acceptaient que trois lettres à la fin du nom, d'où les deux formes.",
      },
      imagesUploaded,
    ],
    [
      'Les photos sont affichées dans le bon sens, quelle que soit la façon dont vous teniez le téléphone.',
      "Le lieu, la date et les données de l'appareil photo ne sont pas repris dans le PDF.",
      "Un même PDF peut contenir des JPG, des PNG et d'autres formats.",
    ],
  ),
  png: own(
    'Passez vos PNG en PDF avec tous leurs pixels et leurs zones transparentes, plusieurs images dans un fichier et dans votre ordre. Gratuit.',
    'Le PNG dans un PDF',
    photoNote,
    [
      `Élevé avec des photos : la nôtre faisait ${photo.png.file} en PNG et ${photo.png.pdf} dans le PDF, mais ${photo.jpg.file} en JPG. Les captures d'écran et les dessins simples sont légers.`,
      'Chaque pixel est gardé : les lignes fines et les lettres sont propres.',
      'Elles restent transparentes. Sur une page vide, vous y voyez du blanc.',
      "Les captures d'écran, les schémas, les logos et les signatures à fond transparent.",
    ],
    { text: 'Pour les photos, ce format est bien plus léger : {page}', variant: 'jpg' },
    [
      {
        question: 'Mon PDF avec des images PNG est énorme. Que faire ?',
        answer: `Enregistrez les photos en JPG et recommencez : la nôtre faisait ${photo.jpg.file} au lieu de ${photo.png.file}. Ou compressez le PDF, ce qui le fait pour vous.`,
      },
      {
        question: "Les captures d'écran sont-elles lisibles dans le PDF ?",
        answer:
          "Oui, comme sur votre écran. Pour les longues, laissez la taille de page sur « Comme l'image », car une page A4 les rétrécit.",
      },
      imagesUploaded,
    ],
    [
      "La transparence d'un logo ou d'une signature est conservée dans le PDF.",
      'Vous pouvez mêler des PNG, des JPG, des WebP, des GIF et des BMP dans un PDF.',
    ],
  ),
  webp: own(
    "Convertissez vos WebP en PDF, pour que les images prises sur un site s'ouvrent partout. Plusieurs dans un fichier. Gratuit et sans inscription.",
    'Le WebP dans un PDF',
    photoNote,
    [
      `Le PDF est plus lourd que l'image : un WebP de ${photo.webp.file} est devenu un PDF de ${photo.webp.pdf}, car un PDF ne peut pas contenir de WebP.`,
      'Les photos sont réenregistrées en JPG de haute qualité, ce que vous ne devriez pas remarquer. Un WebP sans perte garde chaque pixel.',
      'Elles restent transparentes.',
      "Les images d'un site web, pour quelqu'un qui a besoin d'un fichier lisible partout.",
    ],
    {
      text: 'Vous avez la même image dans ce format ? Utilisez-la, car elle est ajoutée telle quelle : {page}',
      variant: 'jpg',
    },
    [
      {
        question: 'Pourquoi mon image est-elle un WebP ?',
        answer:
          "Les sites web l'utilisent pour charger leurs pages plus vite. En enregistrant une image, vous obtenez le fichier de la page, que beaucoup de programmes ne savent pas ouvrir.",
      },
      {
        question: "Puis-je mêler des WebP et d'autres images dans un PDF ?",
        answer:
          'Oui. Ajoutez ensemble des WebP, JPG, PNG, GIF et BMP. Chaque image a sa propre page.',
      },
      imagesUploaded,
    ],
    [
      "D'un WebP animé, seule la première image est utilisée.",
      'De très grandes photos WebP peuvent perdre un peu de résolution sur un téléphone.',
      "Pour imprimer un WebP, convertissez-le d'abord en PDF. Presque toutes les imprimantes acceptent un PDF.",
    ],
  ),
};

/** Pages of a PDF as pictures, by the id of the variant. */
export const pdfToPicturesFacts: Readonly<Record<'jpg' | 'png', OwnText>> = {
  jpg: own(
    'Convertissez un PDF en JPG en haute qualité : une image de chaque page, ou seulement de celles de votre choix. Gratuit et sans inscription.',
    'Vos pages en JPG',
    pageNote,
    [
      `Une page scannée à 150 dpi faisait ${page('scan', 'jpg', 150).size}, contre ${page('scan', 'png', 150).size} en PNG. Une page de texte, ${page('typed', 'jpg', 150).size}, contre ${page('typed', 'png', 150).size}.`,
      'Haute, mais pas exacte. En zoomant beaucoup, on voit de légers défauts autour des lettres.',
      'Aucune. Les pages ont un fond blanc.',
      "Les pages avec des photos, les scans, et toute messagerie ou tout site qui n'accepte pas les PDF.",
    ],
    {
      text: "Pour des pages de texte et de dessins, comparez l'autre format : {page}",
      variant: 'png',
    },
    [
      {
        question: 'Combien pèse une page en JPG ?',
        answer: `Notre page scannée : ${page('scan', 'jpg', 72).size} à 72 dpi, ${page('scan', 'jpg', 150).size} à 150 et ${page('scan', 'jpg', 300).size} à 300. À 150 dpi, une page A4 fait ${page('scan', 'jpg', 150).pixels} pixels.`,
      },
      {
        question: 'Puis-je refaire un PDF avec les JPG ?',
        answer:
          "Oui, avec « Convertir des images en PDF ». Les pages ont le même aspect, mais leur texte ne peut plus être sélectionné ni recherché : gardez l'original.",
      },
      fileUploaded,
    ],
    [
      "Une page donne un JPG. Plusieurs sont réunies dans un ZIP, numérotées dans l'ordre.",
      "Les liens, les champs et le texte recherchable ne font pas partie d'une image.",
    ],
  ),
  png: own(
    "Enregistrez les pages d'un PDF en PNG, avec des lettres et des lignes exactes : toutes, ou celles de votre choix. Gratuit et sans inscription.",
    'Vos pages en PNG',
    pageNote,
    [
      `Faible avec du texte, élevé avec des scans. À 300 dpi, notre page de texte faisait ${page('typed', 'png', 300).size}, et la page scannée ${page('scan', 'png', 300).size}.`,
      "Exacte. Réenregistrer l'image ne change rien.",
      "Aucune. Les pages sont dessinées sur du blanc : elles ressemblent à du papier sur n'importe quel fond.",
      'Le texte, les tableaux, les graphiques et les plans, et les images que vous voulez retoucher.',
    ],
    {
      text: 'Pour les scans et les photos, celui-ci est bien plus léger : {page}',
      variant: 'jpg',
    },
    [
      {
        question: 'Quelle résolution choisir pour un PNG ?',
        answer: `150 dpi pour les présentations et les sites (${page('typed', 'png', 150).pixels} pixels pour une page A4), et 300 dpi pour imprimer ou rogner un détail (${page('typed', 'png', 300).pixels} pixels).`,
      },
      {
        question: 'Le PNG convient-il à un scan ?',
        answer: `Seulement pour le retoucher ou en reconnaître le texte. Il ressemble à un JPG, mais une page à 150 dpi fait ${page('scan', 'png', 150).size} au lieu de ${page('scan', 'jpg', 150).size}.`,
      },
      fileUploaded,
    ],
    [
      'Les lettres sont redessinées à la résolution choisie : elles sont nettes avec chacune.',
      'Une page donne un PNG. Plusieurs sont réunies dans un ZIP.',
    ],
  ),
};
