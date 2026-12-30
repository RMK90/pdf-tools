import { formatOf, photoText } from '../measured/index.ts';
import type { PageContent } from '../types.ts';

/** The pages for a pair of formats, by the id of the variant. */
type Pair = 'png-to-jpg' | 'jpg-to-png' | 'webp-to-jpg' | 'webp-to-png' | 'jfif-to-jpg';

const [jpg, png, webp] = (['jpg', 'png', 'webp'] as const).map(
  (format) => formatOf('fr', format).file,
) as [string, string, string];

const note = `Mesuré avec une photo d'essai de ${photoText('fr').megapixels} mégapixels, enregistrée dans chaque format.`;

const uploaded = {
  question: 'Mes images sont-elles envoyées sur un serveur ?',
  answer: 'Non. Elles sont converties sur votre appareil.',
} as const;

interface Own {
  readonly description: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly items: readonly (readonly [name: string, text: string])[];
  readonly next: { readonly text: string; readonly variant?: Pair };
  readonly faq: readonly (readonly [question: string, answer: string])[];
  readonly goodToKnow: readonly string[];
}

function pageOf(from: string, to: string, own: Own): PageContent {
  const { description, intro, howTo, items, next, faq, goodToKnow } = own;
  return {
    title: `${from} en ${to} gratuit en ligne - convertir sans inscription`,
    description,
    h1: `Convertir ${from} en ${to}`,
    intro,
    howTo,
    details: {
      heading: `Différences entre ${from} et ${to}`,
      note,
      items: items.map(([name, text]) => ({ name, text })),
      next,
    },
    faq: [...faq.map(([question, answer]) => ({ question, answer })), uploaded],
    goodToKnow,
  };
}

export const convertImagePages: Readonly<Record<Pair, PageContent>> = {
  'png-to-jpg': pageOf('PNG', 'JPG', {
    description:
      'Convertissez vos PNG en JPG, bien plus léger pour les photos et lisible partout. Plusieurs à la fois, gratuit, sans inscription et sans rien envoyer.',
    intro:
      'Une photo enregistrée en PNG pèse plusieurs fois plus que nécessaire. Convertissez-la en JPG, une seule image ou tout un dossier à la fois.',
    howTo: [
      'Ajoutez vos images PNG.',
      'Cliquez sur Convertir les images et téléchargez-les, ou un ZIP.',
    ],
    items: [
      ['Poids', `Notre photo faisait ${png} en PNG et ${jpg} en JPG.`],
      [
        'Zones transparentes',
        'Elles deviennent blanches : un logo sans fond se retrouve dans un cadre blanc.',
      ],
      [
        'Bords nets',
        "Les lettres et les lignes fines peuvent présenter de légers défauts. Laissez les captures d'écran en PNG.",
      ],
    ],
    next: { text: "Vous en avez besoin dans l'autre sens ? {page}", variant: 'jpg-to-png' },
    faq: [
      [
        "Pourquoi ma capture d'écran n'est-elle guère plus légère ?",
        "Un PNG est déjà léger avec de grandes zones d'une seule couleur. Le JPG fait gagner sur les photos, où chaque pixel est un peu différent.",
      ],
      [
        'Puis-je mettre derrière mon logo une autre couleur que le blanc ?',
        "Pas ici. Placez d'abord le logo sur le fond voulu dans un programme de dessin, puis convertissez-le.",
      ],
    ],
    goodToKnow: [
      'Le JPG est enregistré en haute qualité : sur une photo, la différence ne se voit pas à taille normale.',
      'Presque tous les formulaires et les imprimeurs acceptent le JPG. Le PNG, moins souvent.',
      "Gardez le PNG si vous comptez retoucher l'image plus tard.",
    ],
  }),
  'jpg-to-png': pageOf('JPG', 'PNG', {
    description:
      "Enregistrez des photos JPG en PNG pour les programmes et formulaires qui n'acceptent rien d'autre. Beaucoup à la fois, gratuit et sans inscription.",
    intro:
      "Enregistrez un JPG en PNG pour les programmes, les imprimantes et les jeux qui le demandent. Rien de plus n'est perdu, mais le fond n'est pas supprimé.",
    howTo: [
      'Ajoutez vos photos JPG.',
      'Cliquez sur Convertir les images et téléchargez-les, ou un ZIP.',
    ],
    items: [
      ['Poids', `Il augmente : ${jpg} en JPG sont devenus ${png} en PNG.`],
      ['Qualité', "La même. Le PNG garde chaque pixel du JPG, même les défauts qu'il avait."],
      [
        'Fond',
        "Le même. Le PNG permet des zones transparentes, mais convertir une image n'en crée pas.",
      ],
    ],
    next: {
      text: "C'est maintenant trop lourd ? Revenez en arrière avec cette page : {page}",
      variant: 'png-to-jpg',
    },
    faq: [
      [
        'Un JPG est-il plus beau en PNG ?',
        "Non. Ce que le JPG a perdu ne peut pas être récupéré. Mais plus rien ne se perd quand vous retouchez le PNG et l'enregistrez à nouveau.",
      ],
      [
        'Vais-je avoir un fond transparent ?',
        'Non, le blanc reste blanc. Il vous faut pour cela un programme qui détoure le sujet.',
      ],
    ],
    goodToKnow: [
      "Le lieu et les données de l'appareil photo sont supprimés.",
      'Les photos prises de côté sont remises dans le bon sens.',
      "Si un formulaire se plaint seulement de la taille du fichier, compressez le JPG. Le passer en PNG n'aide pas.",
    ],
  }),
  'webp-to-jpg': pageOf('WebP', 'JPG', {
    description:
      "Un WebP pris sur un site ne s'ouvre pas dans votre programme ? Convertissez-le ici en JPG, un seul ou beaucoup. Gratuit, et vos fichiers restent chez vous.",
    intro:
      "Les fichiers WebP sont légers, mais beaucoup d'anciens programmes, d'imprimantes et de formulaires les refusent. En JPG, la même image s'ouvre presque partout.",
    howTo: [
      'Ajoutez vos fichiers WebP.',
      'Cliquez sur Convertir les images et téléchargez-les, ou un ZIP.',
    ],
    items: [
      ['Poids', `Notre photo d'essai est passée de ${webp} en WebP à ${jpg} en JPG.`],
      [
        'Qualité',
        'Elle est réenregistrée en haute qualité. Sur une photo, vous ne devriez rien remarquer.',
      ],
      ['Animation', "Un JPG ne bouge pas. Vous obtenez la première image d'un WebP animé."],
    ],
    next: {
      text: 'Pour un logo ou un dessin avec des zones transparentes : {page}',
      variant: 'webp-to-png',
    },
    faq: [
      [
        'Pourquoi les images prises sur un site finissent-elles en .webp ?',
        "Le site envoie ce format pour que ses pages se chargent plus vite, et votre navigateur enregistre ce qu'il reçoit. L'image n'a aucun défaut.",
      ],
      [
        'Suffit-il de renommer le fichier en .jpg ?',
        'Non. Cela change le nom, pas le contenu, et certains programmes le refusent quand même.',
      ],
    ],
    goodToKnow: [
      'La transparence devient blanche.',
      "Le lieu et les données de l'appareil photo, s'il y en a, sont supprimés.",
      'Vous la voulez dans un document ? Inutile de la convertir : un WebP peut aller directement dans un PDF.',
    ],
  }),
  'webp-to-png': pageOf('WebP', 'PNG', {
    description:
      "Créez un PNG à partir d'un WebP et gardez ses zones transparentes, pour les logos, les stickers et les dessins. Gratuit et sans inscription.",
    intro:
      "Enregistrez un logo, un sticker ou un dessin en PNG : la transparence est conservée et les bords restent nets. Le fond d'une photo n'est pas supprimé.",
    howTo: [
      'Ajoutez vos images WebP.',
      'Cliquez sur Convertir les images et téléchargez-les, ou un ZIP.',
    ],
    items: [
      ['Zones transparentes', 'Elles restent transparentes. Un fond de couleur reste aussi.'],
      ['Qualité', 'Chaque pixel que vous voyez dans le WebP est dans le PNG.'],
      [
        'Poids',
        `Faible avec des aplats de couleur, élevé avec des photos : la nôtre est passée de ${webp} à ${png}.`,
      ],
    ],
    next: {
      text: 'Pour les photos, ce format est bien plus léger : {page}',
      variant: 'webp-to-jpg',
    },
    faq: [
      [
        'Mon sticker est animé. Que devient-il ?',
        'Le PNG montre sa première image et ne bouge pas.',
      ],
      [
        'Puis-je retoucher le PNG ensuite ?',
        "Oui, dans presque tous les programmes de dessin, et l'enregistrer à nouveau n'abîme pas la qualité.",
      ],
    ],
    goodToKnow: [
      'Si le WebP avait déjà des défauts dus à la compression, ils sont aussi dans le PNG.',
      'Les anciens programmes de bureau ouvrent le PNG, mais pas le WebP.',
      'Pour un site web, gardez le WebP. Il se charge plus vite.',
      "Le lieu et les données de l'appareil photo, s'il y en a, sont supprimés.",
    ],
  }),
  'jfif-to-jpg': pageOf('JFIF', 'JPG', {
    description:
      "Convertissez un JFIF en JPG sans rien perdre : c'est le même type d'image avec une autre extension. Beaucoup de fichiers à la fois, gratuit.",
    intro:
      "Windows enregistre parfois les images d'Internet avec l'extension .jfif, et les formulaires les refusent. Ce sont des JPG ordinaires : seule l'extension doit changer.",
    howTo: [
      'Ajoutez les fichiers .jfif.',
      "Cliquez sur Convertir les images. Il n'y a rien à régler.",
    ],
    items: [
      ['Ce qui change', 'Seulement la fin du nom.'],
      [
        'Ce qui est perdu',
        'Rien. Pas un pixel ne change, et le fichier a exactement le même poids.',
      ],
      [
        'Ce qui reste dedans',
        "Tout, y compris le lieu ou la date si le fichier les contient. Redimensionnez l'image pour les supprimer.",
      ],
    ],
    next: { text: "Pour d'autres formats, utilisez la page principale : {page}" },
    faq: [
      [
        "Qu'est-ce qu'un fichier JFIF ?",
        "JFIF est la façon standard d'enregistrer un JPG, et presque tous les JPG la suivent. L'extension n'apparaît qu'à cause d'un réglage de Windows.",
      ],
      [
        'Pourrais-je renommer le fichier moi-même ?',
        "Oui, le résultat est le même. Cela fait gagner du temps avec beaucoup de fichiers, ou sur un appareil qui ne permet pas de changer l'extension.",
      ],
    ],
    goodToKnow: [
      'JPG, JPEG, JFIF et JPE sont quatre extensions du même format.',
      "Comme l'image n'est pas réenregistrée, vous pouvez recommencer autant de fois que vous voulez.",
      'Pour éviter .jfif en enregistrant une image, tapez vous-même .jpg à la fin du nom.',
    ],
  }),
};
