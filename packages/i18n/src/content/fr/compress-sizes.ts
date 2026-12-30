import { documentsAt, photoText } from '../measured/index.ts';
import type { Details, Question } from '../types.ts';

/** What a page for one size says besides its steps. */
export interface OwnText {
  /** For search engines. No two start alike: see page-heads.test.ts. */
  readonly description: string;
  readonly details: Details;
  readonly faq: readonly Question[];
  readonly goodToKnow: readonly string[];
}
type Items = readonly [typed: string, scans: string, photos: string];
type Asked = readonly [question: string, answer: string];

const scanDpi = documentsAt('fr', '2mb').dpi('scan', 1);

const textOf = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `Ce qui tient dans ${size}`,
    note: `Mesuré avec nos fichiers d'essai : scans à ${scanDpi} dpi, photos de ${photoText('fr').megapixels} mégapixels. Les vôtres peuvent différer.`,
    items: [
      { name: 'Documents de texte', text: typed },
      { name: 'Scans en couleur', text: scans },
      { name: 'Photos de téléphone, une par page', text: photos },
    ],
    next,
  },
  faq: [
    ...questions.map(([question, answer]) => ({ question, answer })),
    {
      question: 'Mon fichier est-il envoyé sur un serveur ?',
      answer: 'Non. Il est compressé sur votre appareil.',
    },
  ],
  goodToKnow,
});

function at100kb(): OwnText {
  const at = documentsAt('fr', '100kb');
  return textOf(
    '100 Ko',
    'Ramenez un PDF à 100 Ko ou moins pour un formulaire strict. En général, une lettre ou une page scannée y tient. Gratuit et sans inscription.',
    [
      `10 pages de texte faisaient ${at.fits('typed', 10)} et n'ont demandé aucun changement. 50 pages sont restées à ${at.misses('typed', 50)}, rien qu'en lettres et en polices, qui ne diminuent pas.`,
      `Une page tient de justesse : ${at.fits('scan', 1)} à ${at.dpi('scan', 1)} dpi, floue mais lisible. Deux pages ne sont pas passées sous ${at.misses('scan', 2)}.`,
      `Une photo tient à ${at.dpi('photos', 1)} dpi, et deux à ${at.dpi('photos', 2)}. Cinq, non : elles sont restées à ${at.misses('photos', 5)}.`,
    ],
    {
      text: 'Deux pages scannées ? Elles tiennent dans la taille suivante : {page}',
      variant: '200kb',
    },
    [
      [
        'Pourquoi mon scan de deux pages reste-t-il au-dessus de 100 Ko ?',
        `Une page scannée est une seule grande image, et la nôtre demandait environ ${at.leastPage('scan')} même à la plus basse résolution. Retirez une page, ou scannez en noir et blanc.`,
      ],
      [
        'Un scan aussi petit se lit-il encore ?',
        "Les titres et le texte courant, oui. Les notes de bas de page et les tampons peuvent se perdre : regardez la première page avant de l'envoyer.",
      ],
    ],
    "Le texte qui ne vient pas d'un scan reste net à toutes les tailles, car ce n'est pas une image.",
    "Un scan en noir et blanc est dès le départ bien plus léger qu'un scan en couleur.",
  );
}

function at200kb(): OwnText {
  const at = documentsAt('fr', '200kb');
  return textOf(
    '200 Ko',
    "Faites tenir un PDF dans 200 Ko, pour déposer une attestation ou une pièce d'identité. Une page scannée reste en général claire. Gratuit, sans inscription.",
    [
      `Un rapport de 50 pages fait ${at.fits('typed', 50)} avec ses polices : il passe sans changement. 200 pages, c'est trop : ${at.misses('typed', 200)}.`,
      `Une page garde ${at.dpi('scan', 1)} dpi, claire à l'écran. À deux, elles descendent à ${at.dpi('scan', 2)}. Cinq sont restées à ${at.misses('scan', 5)}.`,
      `Une photo garde ${at.dpi('photos', 1)} dpi, deux en gardent ${at.dpi('photos', 2)}, et cinq tiennent de peu à ${at.dpi('photos', 5)}. Dix sont restées à ${at.misses('photos', 10)}.`,
    ],
    {
      text: 'Deux pages scannées en petits caractères se lisent mieux avec plus de place : {page}',
      variant: '300kb',
    },
    [
      [
        "200 Ko suffisent-ils pour une attestation ou une pièce d'identité ?",
        `Oui, pour une page en couleur : la nôtre faisait ${at.fits('scan', 1)}. Placez le recto et le verso de la pièce sur une même feuille avant de scanner.`,
      ],
      [
        "J'ai cinq pages scannées. Que faire ?",
        'Envoyez seulement les pages demandées, répartissez-les dans deux fichiers, ou scannez-les à nouveau en noir et blanc.',
      ],
    ],
    'Chaque page de plus ajoute son papier au fichier, et le papier prend plus de place que les mots.',
    `Les images ne descendent jamais sous ${at.dpi('scan', 2)} dpi : un long scan peut donc dépasser la limite.`,
  );
}

function at300kb(): OwnText {
  const at = documentsAt('fr', '300kb');
  return textOf(
    '300 Ko',
    'Réduisez un PDF à 300 Ko ou moins pour un formulaire avec une limite. Une ou deux pages scannées restent en général lisibles. Gratuit et sans inscription.',
    [
      `Lettres, contrats et rapports passent tels quels : 50 pages faisaient ${at.fits('typed', 50)}. 200 pages sont restées à ${at.misses('typed', 200)}.`,
      `Une page à ${at.dpi('scan', 1)} dpi ressemble beaucoup au papier, et deux se partagent la place à ${at.dpi('scan', 2)}. Le maximum est d'environ ${at.most('scan')} pages.`,
      `Deux photos gardent ${at.dpi('photos', 2)} dpi, et cinq, ${at.dpi('photos', 5)}. Dix, c'est trop : ${at.misses('photos', 10)}.`,
    ],
    { text: 'Cinq pages scannées tiennent dans la suivante : {page}', variant: '500kb' },
    [
      [
        'Pourquoi mon résultat est-il bien en dessous de 300 Ko ?',
        `La qualité baisse par paliers fixes, et vous obtenez le meilleur résultat sous la limite. Nos cinq photos ont donné ${at.fits('photos', 5)}, car le palier d'avant était trop lourd.`,
      ],
      [
        'Faut-il envoyer deux pages scannées dans un seul fichier ?',
        `Elles sont plus nettes dans deux fichiers. Seule, notre page a gardé ${at.dpi('scan', 1)} dpi. Avec une autre, chacune est descendue à ${at.dpi('scan', 2)}.`,
      ],
    ],
    '300 Ko est un maximum, pas une taille à remplir.',
    `Cinq pages scannées ne sont pas entrées, à ${at.misses('scan', 5)} : retirez celles qui ne servent pas.`,
  );
}

function at500kb(): OwnText {
  const at = documentsAt('fr', '500kb');
  return textOf(
    '500 Ko',
    'Compressez votre PDF à 500 Ko ou moins, pour un dossier avec quelques scans. Vous obtenez la meilleure qualité possible. Gratuit et sans inscription.',
    [
      `Un livre entier y tient. Nos 200 pages faisaient ${at.fits('typed', 200)} avec leurs polices, et n'ont demandé aucun changement.`,
      `Seule, une page a ${at.dpi('scan', 1)} dpi. Deux descendent à ${at.dpi('scan', 2)} et cinq entrent tout juste à ${at.dpi('scan', 5)}. Dix faisaient encore ${at.misses('scan', 10)}.`,
      `Cinq photos le remplissent à ${at.dpi('photos', 5)} dpi. Dix entrent à ${at.dpi('photos', 10)}, assez pour les regarder, pas pour les imprimer.`,
    ],
    { text: 'Pour dix pages scannées, prenez celle-ci : {page}', variant: '1mb' },
    [
      [
        'Puis-je imprimer le scan ensuite ?',
        `Une seule page, oui : à ${at.dpi('scan', 1)} dpi, les lettres ont des bords propres sur papier. À cinq, elles sont floues : gardez l'original.`,
      ],
      [
        "Combien de pages d'un contrat tiennent dans 500 Ko ?",
        `200 s'il vient d'un traitement de texte, mais seulement ${at.most('scan')} environ s'il a été scanné en couleur.`,
      ],
    ],
    'Pour un contrat signé, prenez le document de texte et ajoutez seulement la page de signature scannée. Vous économisez presque toute la place.',
    `Deux pages scannées à ${at.dpi('scan', 2)} dpi se lisent bien à l'écran.`,
  );
}

function at1mb(): OwnText {
  const at = documentsAt('fr', '1mb');
  return textOf(
    '1 Mo',
    'Passez un PDF sous 1 Mo, pour envoyer plusieurs documents en une fois. Environ cinq pages scannées restent en général claires. Gratuit et sans inscription.',
    [
      `Presque jamais un problème : 200 pages en prenaient moins de la moitié. Seules 1 000 pages de texte pur ont dépassé, avec ${at.misses('typed', 1000)}.`,
      `Une page garde ${at.dpi('scan', 1)} dpi, cinq en gardent ${at.dpi('scan', 5)} et sont claires à l'écran, dix deviennent floues à ${at.dpi('scan', 10)}. Vingt sont restées à ${at.misses('scan', 20)}.`,
      `Cinq photos à ${at.dpi('photos', 5)} dpi, dix à ${at.dpi('photos', 10)} ou vingt à ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Plus de dix pages scannées ? Vingt entrent dans la suivante : {page}',
      variant: '2mb',
    },
    [
      [
        'Comment un fichier peut-il perdre presque tout son poids ?',
        `Les scanners gardent plus de détail que vous n'en voyez. Nos dix pages sont passées de ${at.before('scan', 10)} à ${at.fits('scan', 10)} quand leurs images sont descendues de ${scanDpi} à ${at.dpi('scan', 10)} dpi.`,
      ],
      [
        'Puis-je réunir plusieurs documents dans un fichier de 1 Mo ?',
        'Oui. Environ cinq pages scannées y tiennent bien. Vers dix, les petits caractères souffrent.',
      ],
    ],
    "Ajoutez les documents de texte depuis leur fichier d'origine, sans les imprimer puis les scanner. Ils ne pèsent presque rien et laissent la place aux scans.",
  );
}

function at2mb(): OwnText {
  const at = documentsAt('fr', '2mb');
  return textOf(
    '2 Mo',
    'Ramenez tout PDF à 2 Mo ou moins pour un site qui fixe une limite. Les scans courts restent en général bons à imprimer. Gratuit et sans inscription.',
    [
      `Presque tous passent sans changement. 200 pages faisaient ${at.fits('typed', 200)}, et seules 1 000 pages ont un peu dépassé, avec ${at.misses('typed', 1000)}.`,
      `Une page passe telle qu'elle a été scannée. Cinq gardent ${at.dpi('scan', 5)} dpi, dix en gardent ${at.dpi('scan', 10)} et vingt, ${at.dpi('scan', 20)}.`,
      `Une photo garde ${at.dpi('photos', 1)} dpi, de quoi bien l'imprimer. Cinq en gardent ${at.dpi('photos', 5)}, dix ${at.dpi('photos', 10)} et vingt ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Si dix pages scannées doivent être nettes, prenez un peu plus : {page}',
      variant: '3mb',
    },
    [
      [
        'Mon scan perd-il en qualité à 2 Mo ?',
        `Pas s'il est déjà en dessous : notre page seule faisait ${at.before('scan', 1)} et est restée intacte. Cinq pages descendent à ${at.dpi('scan', 5)} dpi, ce qui s'imprime encore bien.`,
      ],
      [
        'Combien de pages scannées tiennent dans 2 Mo ?',
        `Environ ${at.most('scan')} en couleur, à la plus basse résolution. Moins il y en a, plus chacune garde de détail.`,
      ],
    ],
    'Si le scan est long, divisez le PDF en deux et envoyez les deux parties. Chaque page garde ainsi plus de détail.',
  );
}

function at3mb(): OwnText {
  const at = documentsAt('fr', '3mb');
  const less = documentsAt('fr', '2mb');
  return textOf(
    '3 Mo',
    "Réduisez votre PDF à 3 Mo ou moins, une taille pour les scans d'une dizaine de pages. Les petits caractères restent en général lisibles. Gratuit.",
    [
      `Aucune limite en pratique : même 1 000 pages de texte, à ${at.fits('typed', 1000)}, n'ont pas eu besoin de compression.`,
      `À dix pages, comptez ${at.dpi('scan', 10)} dpi, assez pour les petits caractères. À vingt, ${at.dpi('scan', 20)} seulement, et à cinq, ${at.dpi('scan', 5)}.`,
      `Cinq photos ont ${at.dpi('photos', 5)} dpi, et dix, ${at.dpi('photos', 10)}, ce qui va bien à l'écran et sur papier. Pour vingt, il reste ${at.dpi('photos', 20)} dpi.`,
    ],
    {
      text: 'Vingt pages scannées gardent bien plus de détail ici : {page}',
      variant: '5mb',
    },
    [
      [
        'Vaut-il la peine de prendre 3 Mo plutôt que 2 ?',
        `À dix pages, oui : les scans sont passés de ${less.dpi('scan', 10)} à ${at.dpi('scan', 10)} dpi, et les photos de ${less.dpi('photos', 10)} à ${at.dpi('photos', 10)}. À cinq pages scannées, rien n'a changé.`,
      ],
      [
        'Combien de feuilles scannées entrent dans 3 Mo ?',
        `Vingt en couleur faisaient ${at.fits('scan', 20)}. Le maximum est d'environ ${at.most('scan')}, où les lettres perdent leurs bords.`,
      ],
    ],
    'Vous scannez en recto verso ? Retirez les versos vides, car chacun compte comme une page entière.',
  );
}

function at5mb(): OwnText {
  const at = documentsAt('fr', '5mb');
  return textOf(
    '5 Mo',
    "Allégez un PDF jusqu'à 5 Mo, pour un e-mail ou un dossier en ligne. Dix pages scannées restent en général presque comme avant. Gratuit et sans inscription.",
    [
      'Rien à faire : 1 000 pages de texte en prenaient moins de la moitié. Un document de texte plus lourd contient des images.',
      `Cinq pages gardent ${at.dpi('scan', 5)} dpi, dix en gardent ${at.dpi('scan', 10)} et vingt, ${at.dpi('scan', 20)}. Toutes se lisent bien, et jusqu'à dix s'impriment bien.`,
      `Dix photos gardent ${at.dpi('photos', 10)} dpi, assez pour un album imprimé. Vingt en gardent ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Pour une grosse pile de scans ou un grand album, prenez plus de place : {page}',
      variant: '10mb',
    },
    [
      [
        'Verra-t-on que le fichier est compressé ?',
        `À peine, jusqu'à dix pages scannées : ${at.dpi('scan', 10)} dpi, c'est ce qu'affichent la plupart des écrans. Pour un fichier plus long, zoomez sur les plus petits caractères.`,
      ],
      [
        'Mon fichier reste au-dessus de 5 Mo. Que faire ?',
        `Il a peut-être plus de ${at.most('scan')} pages scannées, ou beaucoup de dessins et de polices, qui ne diminuent pas. Dans ce cas, divisez le PDF par taille de fichier.`,
      ],
    ],
    'Avant de télécharger, vous pouvez comparer la première page avant et après, côte à côte.',
  );
}

function at10mb(): OwnText {
  const at = documentsAt('fr', '10mb');
  const less = documentsAt('fr', '5mb');
  return textOf(
    '10 Mo',
    'Faites descendre un PDF à 10 Mo ou moins, pour les longs scans et les albums photo trop lourds. Vous obtenez la meilleure qualité possible. Gratuit.',
    [
      "Le texte seul n'en arrive jamais là. Un document de plus de 10 Mo est plein d'images, et celles-ci peuvent être compressées.",
      `Dix pages à ${at.dpi('scan', 10)} dpi se distinguent à peine de l'original, et trente en gardent ${at.dpi('scan', 30)}, encore lisibles. Le maximum est d'environ ${at.most('scan')} pages.`,
      `Dix photos gardent ${at.dpi('photos', 10)} dpi. Trente sont passées de ${at.before('photos', 30)} à moins de 10 Mo, à ${at.dpi('photos', 30)} dpi.`,
    ],
    { text: "Votre limite est plus haute ? Saisissez n'importe quelle taille ici : {page}" },
    [
      [
        "Pourquoi ma pièce jointe est-elle refusée alors qu'elle fait moins de 10 Mo ?",
        "Une pièce jointe grossit pendant l'envoi : un fichier proche de la limite peut la dépasser. Visez plutôt 5 Mo.",
      ],
      [
        'Faut-il utiliser les 10 Mo en entier ?',
        `Oui, si la qualité compte : dix pages scannées ont gardé ici ${at.dpi('scan', 10)} dpi, contre ${less.dpi('scan', 10)} à 5 Mo. Sur un téléphone, on ne voit pas de différence, et le petit fichier arrive plus tôt.`,
      ],
    ],
    'Un très long document garde plus de détail si vous le divisez par taille que si vous mettez tout dans un seul fichier.',
  );
}

/** By the id of the variant. */
export const compressSizes: Readonly<Record<string, OwnText>> = {
  '100kb': at100kb(),
  '200kb': at200kb(),
  '300kb': at300kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '3mb': at3mb(),
  '5mb': at5mb(),
  '10mb': at10mb(),
};
