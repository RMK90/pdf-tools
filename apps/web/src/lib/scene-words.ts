import type { Locale } from '@pdf-tools/i18n';

/**
 * Things that a page about picture sizes could say a photograph shows. The pages describe what was
 * measured, so they may name only what the test photographs hold ("photoShows" beside the measured
 * data). For the tests only.
 */
export type Scene =
  'leaves' | 'hair' | 'grass' | 'branches' | 'bricks' | 'fabric' | 'tree' | 'snow' | 'market';

const word = (forms: string) => new RegExp(`(?<!\\p{L})(?:${forms})(?!\\p{L})`, 'iu');

/** Every language names every scene, or the type check fails. */
export const sceneWords: Readonly<Record<Locale, Readonly<Record<Scene, RegExp>>>> = {
  en: {
    // "leaves" is a verb too, so only where it names something.
    leaves: /\bLeaves and\b|\b(?:of|the|at) leaves\b|\bfoliage\b/,
    hair: word('hairs?'),
    grass: word('grass'),
    branches: word('branch(?:es)?|twigs?'),
    bricks: word('bricks?'),
    fabric: word('fabrics?|cloth'),
    tree: word('trees?'),
    snow: word('snow'),
    market: word('markets?'),
  },
  ar: {
    leaves: /أوراق الشجر/u,
    hair: /الشعر(?!\p{L})/u,
    grass: /العشب/u,
    branches: /الأغصان/u,
    bricks: /حجارة|الطوب/u,
    fabric: /القماش/u,
    tree: /شجرة/u,
    snow: /الثلج|كالثلج/u,
    market: /سوق(?!\p{L})/u,
  },
  es: {
    leaves: word('hojas'),
    hair: word('pelo|cabello'),
    grass: word('hierba|césped'),
    branches: word('ramas?'),
    bricks: word('ladrillos?'),
    fabric: word('telas?'),
    tree: word('árbol(?:es)?'),
    snow: word('nieve'),
    market: word('mercados?'),
  },
  de: {
    leaves: word('Blätter|Laub'),
    hair: word('Haare?'),
    grass: word('Gras|Wiese'),
    branches: word('Zweige|Äste'),
    bricks: word('Ziegel'),
    fabric: word('Stoffe?'),
    tree: word('Baum|Bäume'),
    snow: word('Schnee'),
    market: word('Marktplatz|Markt'),
  },
  it: {
    leaves: word('foglie'),
    hair: word('capelli'),
    grass: /(?<!\p{L})erba(?!\p{L})/iu,
    branches: word('rami'),
    bricks: word('mattoni'),
    fabric: word('stoffa|tessuto'),
    tree: word('alber[oi]'),
    snow: word('neve'),
    market: word('mercat[oi]'),
  },
  fr: {
    leaves: word('feuilles|feuillage'),
    hair: word('cheveux'),
    grass: word('herbe'),
    branches: word('branches'),
    bricks: word('briques?'),
    fabric: word('tissus?'),
    tree: word('arbres?'),
    snow: word('neige'),
    market: word('marchés?'),
  },
  pt: {
    leaves: word('folhas'),
    hair: word('cabelos?'),
    grass: word('grama'),
    branches: word('galhos?'),
    bricks: word('tijolos?'),
    fabric: word('tecidos?'),
    tree: word('árvores?'),
    snow: word('neve'),
    market: word('feira|mercados?'),
  },
};
