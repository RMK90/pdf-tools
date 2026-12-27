import type { OwnText } from './compress-sizes.ts';
import { photoText, picturesAt, wideShape } from '../measured/index.ts';
import type { Details } from '../types.ts';

type Items = readonly [busy: string, calm: string, use: string];
type Asked = readonly [question: string, answer: string];

const photo = photoText('fr');
const note = `Mesuré avec deux photos d'essai de ${photo.megapixels} mégapixels (${photo.pixels}). La qualité d'un JPG va de 1 à 100.`;

const uploaded = {
  question: 'Mon image est-elle envoyée sur un serveur ?',
  answer: 'Non. Elle est redimensionnée sur votre appareil.',
};

const textOf = (
  size: string,
  description: string,
  [busy, calm, use]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `Ce qui reste d'une photo de téléphone à ${size}`,
    note,
    items: [
      { name: 'Une photo pleine de détails', text: busy },
      { name: 'Une photo calme, comme un portrait', text: calm },
      { name: 'À quoi cela convient', text: use },
    ],
    next,
  },
  faq: [...questions.map(([question, answer]) => ({ question, answer })), uploaded],
  goodToKnow,
});

function at20kb(): OwnText {
  const at = picturesAt('fr', '20kb');
  return textOf(
    '20 Ko',
    'Compressez une image à 20 Ko ou moins, pour une signature ou une petite photo de formulaire. Vous recevez la meilleure qualité possible. Gratuit.',
    [
      `Elle est descendue à ${at.pixels('busy')} pixels, en qualité ${at.quality('busy')}, environ un dixième de la largeur d'origine.`,
      `Moins de détail a laissé la place à ${at.pixels('calm')} pixels, en qualité ${at.quality('calm')}.`,
      "Une petite photo à côté d'un nom, ou une signature. On reconnaît les visages, mais un texte dans la photo ne se lit pas.",
    ],
    {
      text: 'Si le formulaire le permet, prenez plus du double : {page}',
      variant: '50kb',
    },
    [
      [
        'Pourquoi mon image a-t-elle des carrés à 20 Ko ?',
        "Très peu d'octets doivent couvrir toute l'image. Rognez d'abord sur le visage ou la signature : tous iront à la partie qui compte.",
      ],
      [
        "Puis-je envoyer la photo d'un document en 20 Ko ?",
        'Pas une page lisible. Une seule ligne passe, comme une signature ou un numéro, si vous rognez au plus près.',
      ],
    ],
    'Un mur uni derrière la personne aide : il prend peu de place et en laisse plus au visage.',
    "Photographiez la signature en bonne lumière, à l'encre foncée sur du papier blanc.",
    "Sur un grand écran, une telle image ne remplit qu'un coin.",
  );
}

function at50kb(): OwnText {
  const at = picturesAt('fr', '50kb');
  return textOf(
    '50 Ko',
    "Réduisez une photo à 50 Ko ou moins, pour le portrait d'un formulaire ou d'un profil. La qualité ne baisse que du nécessaire. Gratuit et sans inscription.",
    [
      `Elle a gardé ${at.pixels('busy')} pixels en qualité ${at.quality('busy')} : on la reconnaît, mais sans texture fine.`,
      `Elle a gardé ${at.pixels('calm')} pixels en qualité ${at.quality('calm')}, environ un cinquième de la largeur d'origine.`,
      'Un portrait de formulaire ou de profil, grand comme un timbre ou une carte. Agrandi, il devient flou.',
    ],
    {
      text: "Pour une photo que quelqu'un va ouvrir et regarder, montez d'un cran : {page}",
      variant: '100kb',
    },
    [
      [
        'On me demande 50 Ko et des pixels exacts. Puis-je saisir les deux ?',
        `Oui. Avec moins de pixels que ${at.pixels('busy')}, l'image est même plus belle, car chacun reçoit plus d'octets. Si vous en demandez bien plus, vous pouvez en recevoir moins.`,
      ],
      [
        'JPG ou PNG pour 50 Ko ?',
        "JPG pour toute photo. Un PNG ne diminue qu'en perdant des pixels, et il en resterait très peu. Prenez PNG pour un logo simple.",
      ],
    ],
    'Les petites lettres, comme le nom sur un badge, se perdent à cette taille.',
    "Rognez d'abord la photo à la tête et aux épaules : le visage garde plus de détail.",
  );
}

function at100kb(): OwnText {
  const at = picturesAt('fr', '100kb');
  return textOf(
    '100 Ko',
    'Ramenez une image à 100 Ko ou moins, pour une candidature ou un message. Les visages restent en général clairs, et vous comparez avant de télécharger.',
    [
      `Elle est passée à ${at.pixels('busy')} pixels en qualité ${at.quality('busy')}, moins d'un quart de la largeur d'origine.`,
      `Elle est passée à ${at.pixels('calm')} pixels en qualité ${at.quality('calm')}, plus grande et plus propre.`,
      'Des portraits pour une candidature, des images dans un message ou en petit sur un site. Un panneau en grandes lettres se lit, une page de texte non.',
    ],
    {
      text: 'Pour lire une page photographiée, prenez la taille suivante : {page}',
      variant: '200kb',
    },
    [
      [
        "Pourquoi deux photos n'ont-elles pas les mêmes pixels à la fin ?",
        `Le détail prend de la place. Un motif fin change d'un pixel à l'autre, une zone unie non. La photo calme a donc gardé ${at.pixels('calm')} pixels, et l'autre ${at.pixels('busy')}.`,
      ],
      [
        'Vaut-il mieux une petite image nette ou une grande image floue ?',
        "Pour un visage, en général la petite. Saisissez moins de pixels à côté de la limite de 100 Ko, et l'image devient plus nette.",
      ],
    ],
    "La qualité baisse d'abord. Des pixels ne sont enlevés que si cela ne suffit pas.",
    'Un arrière-plan flou, comme en mode portrait, laisse plus de place au visage.',
  );
}

function at200kb(): OwnText {
  const at = picturesAt('fr', '200kb');
  const more = picturesAt('fr', '500kb');
  return textOf(
    '200 Ko',
    "Réduisez une image à 200 Ko ou moins, pour un site web ou la photo d'une page. Vous recevez la meilleure qualité possible. Gratuit et sans inscription.",
    [
      `Il est resté ${at.pixels('busy')} pixels en qualité ${at.quality('busy')}. Sur un téléphone, elle ressemble beaucoup à l'originale.`,
      `Il est resté ${at.pixels('calm')} pixels en qualité ${at.quality('calm')}, plus que n'en affichent beaucoup d'écrans.`,
      "Des images pour un site ou une petite annonce, et la photo d'une page qui remplit le cadre. Les caractères normaux se lisent alors.",
    ],
    {
      text: "Si vous pouvez envoyer plus, l'image y gagne beaucoup : {page}",
      variant: '500kb',
    },
    [
      [
        'Comment photographier un document pour que 200 Ko suffisent ?',
        'Tenez le téléphone droit au-dessus de la page, remplissez le cadre et prenez la lumière du jour. La table et les ombres gaspillent la place des lettres.',
      ],
      [
        'Ma limite est de 500 Ko. 200 Ko, est-ce plus sûr ?',
        `Non, vous perdez seulement du détail : la même photo a gardé ${more.pixels('busy')} pixels à 500 Ko et ${at.pixels('busy')} ici. Le résultat ne dépasse jamais la limite.`,
      ],
    ],
    "S'il y a plusieurs pages, faites-en un PDF au lieu d'envoyer plusieurs photos.",
    "Un site web se charge plus vite avec des images de ce poids qu'avec des photos entières de téléphone.",
  );
}

function at500kb(): OwnText {
  const at = picturesAt('fr', '500kb');
  return textOf(
    '500 Ko',
    'Compressez une photo à 500 Ko ou moins, une taille pensée pour le plein écran. Vous recevez la meilleure qualité possible. Gratuit et sans inscription.',
    [
      `Le résultat a ${at.pixels('busy')} pixels en qualité ${at.quality('busy')}, environ trois cinquièmes de la largeur d'origine.`,
      `Le résultat a ${at.pixels('calm')} pixels en qualité ${at.quality('calm')}, trois quarts de la largeur d'origine.`,
      'Le plein écran, les photos de documents en petits caractères et les petits tirages sur papier.',
    ],
    {
      text: "Pour qu'une photo calme garde tous ses pixels, doublez la limite : {page}",
      variant: '1mb',
    },
    [
      [
        'Pourquoi moins de pixels, et pas seulement moins de qualité ?',
        `Sous une qualité de ${at.quality('busy')} environ, tout le monde voit des carrés et des bords colorés. Quelques pixels de moins ne se remarquent pas avant de zoomer.`,
      ],
      [
        'Faut-il rogner avant ou après ?',
        "Avant. Rognez d'abord l'originale, puis ramenez le résultat à 500 Ko. Toute la limite sert alors à la partie que vous voulez montrer.",
      ],
    ],
    'Vous pourrez encore couper la moitié de la largeur ensuite et en avoir assez pour un site web.',
    "Beaucoup d'applications de messagerie réduisent les photos à l'envoi. Envoyez la vôtre comme fichier pour qu'elle arrive intacte.",
  );
}

function at1mb(): OwnText {
  const at = picturesAt('fr', '1mb');
  // The words below say that this photograph keeps all of its pixels.
  if (!at.keepsPixels('calm') || at.keepsPixels('busy')) throw new Error('Rewrite the 1 MB page');
  return textOf(
    '1 Mo',
    'Passez une photo sous 1 Mo. En général, elle garde presque tous ses pixels, assez pour un tirage courant sur papier. Gratuit, sans inscription ni envoi.',
    [
      `Elle a perdu environ un dixième de sa largeur et de sa hauteur, jusqu'à ${at.pixels('busy')} pixels en qualité ${at.quality('busy')}.`,
      `Elle a gardé ses ${at.pixels('calm')} pixels. Seule la qualité a baissé, à ${at.quality('calm')}.`,
      "Les tirages de format courant, les présentations et les archives, si vous gardez l'originale ailleurs.",
    ],
    {
      text: "Pour ne perdre aucun pixel d'une photo pleine de détails : {page}",
      variant: '2mb',
    },
    [
      [
        'Une photo de 1 Mo convient-elle pour imprimer ?',
        `Oui, pour un album ou un cadre de bureau : même la photo pleine de détails a gardé ${at.pixels('busy')} pixels. Pour une affiche, envoyez l'originale.`,
      ],
      [
        'Le téléphone utilisé compte-t-il ?',
        "Un peu seulement. Plus de mégapixels, c'est plus à enlever, et les résultats se ressemblent. Ce qu'on voit sur la photo compte davantage.",
      ],
    ],
    'Une photo avec de grandes zones unies garde plus de pixels que celle qui est pleine de petites formes.',
    'Vous envoyez plusieurs photos par e-mail ? Dix comme celle-ci font environ 10 Mo.',
  );
}

function at2mb(): OwnText {
  const at = picturesAt('fr', '2mb');
  if (!at.keepsPixels('calm') || !at.keepsPixels('busy')) throw new Error('Rewrite the 2 MB page');
  return textOf(
    '2 Mo',
    "Faites passer une image sous 2 Mo. À taille normale, on ne voit en général pas de différence. Les photos de téléphone gardent d'habitude leurs pixels.",
    [
      `Elle a gardé tous ses pixels. Le fichier est passé de ${at.before('busy')} à ${at.size('busy')} par la seule qualité, maintenant de ${at.quality('busy')}.`,
      `Elle les a tous gardés aussi, en qualité ${at.quality('calm')}. L'originale faisait ${at.before('calm')}.`,
      "Presque tout ce que vous feriez avec l'originale : de grands tirages, un rognage plus tard, un envoi à un graphiste.",
    ],
    { text: 'Pour toute autre limite, saisissez-la sur la page principale : {page}' },
    [
      [
        "Voit-on la différence entre une photo de 2 Mo et l'originale ?",
        `Côte à côte et agrandies, peut-être, dans les motifs fins. À taille normale, non : en qualité ${at.quality('busy')}, les changements sont trop petits.`,
      ],
      [
        'Mon image fait déjà moins de 2 Mo. En ai-je besoin ?',
        "Non, envoyez-la telle quelle. La réenregistrer en JPG peut même l'alourdir, mais jamais au-delà de 2 Mo.",
      ],
    ],
    "Vous voulez enlever le lieu et la date ? Ils partent ici aussi, quel que soit le poids de l'image.",
    'Prenez JPG pour les photos. En PNG, une photo de téléphone devrait perdre des pixels pour tenir.',
  );
}

/** The page for an exact size in pixels. */
function at480x640(): OwnText {
  const at = picturesAt('fr', '480x640');
  const [height, width] = [String(wideShape.shownHeight), String(wideShape.keptWidth)];
  return {
    description:
      'Redimensionnez votre image en 480 x 640 pixels, montrée en entier ou remplissant toute la taille. Gratuit, et votre photo ne quitte pas votre appareil.',
    details: {
      heading: 'Ce que devient votre photo en 480 x 640',
      note,
      items: [
        {
          name: 'Une photo de téléphone verticale',
          text: "Presque tous les téléphones prennent des photos de cette forme : rien n'est coupé ni ajouté.",
        },
        {
          name: 'Une photo horizontale',
          text: `« Montrer l'image entière » lui laisse ${height} pixels de haut, avec du blanc en haut et en bas. « Remplir la taille » garde les ${width} % du milieu de la largeur.`,
        },
        {
          name: 'Le poids',
          text: `Nos photos faisaient ${at.size('busy')} et ${at.size('calm')} en qualité ${at.quality('busy')}.`,
        },
      ],
      next: {
        text: 'Pour une autre largeur et une autre hauteur, saisissez-les sur la page principale : {page}',
      },
    },
    faq: [
      {
        question: '480 x 640, est-ce vertical ou horizontal ?',
        answer:
          'Vertical : 480 pixels de large et 640 de haut. Si on vous la demande horizontale, échangez les deux nombres.',
      },
      {
        question: 'Il y a aussi une limite en Ko. Comment saisir les deux ?',
        answer:
          "Saisissez la limite dans « Taille maximale (Ko) ». L'image garde 480 sur 640 pixels, sauf si la limite est très basse. Le résultat indique sa taille.",
      },
      {
        question: 'Mon image est plus petite. Sera-t-elle plus nette ?',
        answer:
          'Non. Elle est étirée, ce qui ajoute des pixels, mais pas de détail. Cherchez une version plus grande.',
      },
      uploaded,
    ],
    goodToKnow: [
      'Les règles des photos de documents officiels varient : vérifiez ce qui est demandé en plus de la taille.',
      "Choisissez PNG si l'espace autour doit être transparent plutôt que blanc.",
      "Le lieu, la date et les données de l'appareil photo sont enlevés.",
    ],
  };
}

/** By the id of the variant. */
export const pictureSizes: Readonly<Record<string, OwnText>> = {
  '20kb': at20kb(),
  '50kb': at50kb(),
  '100kb': at100kb(),
  '200kb': at200kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '480x640': at480x640(),
};
