import type { Locale } from '@pdf-tools/i18n';

/** How this site writes in each language, see "Writing" in docs/KEYWORDS.md. For the tests only. */
export interface WritingRules {
  /** Words that sell, and words that people do not use for what they mean. */
  readonly banned: RegExp;
  /** In the one question about privacy, and in no other. */
  readonly privacy: RegExp;
  readonly ads: RegExp;
  /**
   * Says how a result looks. What came out of measuring examples is typical, not promised: every file
   * is different. Such a sentence has a word of "typical", or says what the size suits.
   */
  readonly outcomes: RegExp;
  readonly typical: RegExp;
  /** How a text names something on the screen. The group is the name. */
  readonly quoted: RegExp;
  /** Where steps name a button without quotation marks. The group begins with its name. */
  readonly clicked?: RegExp;
  readonly limits: Limits;
}

/** In words and in characters. A language that needs more of them for the same says so. */
interface Limits {
  readonly steps: number;
  readonly stepWords: number;
  readonly answerWords: number;
  readonly lineWords: number;
  readonly lines: number;
  readonly leastWords: number;
  readonly title: number;
  readonly description: readonly [least: number, most: number];
}

const LIMITS: Limits = {
  steps: 3,
  stepWords: 14,
  answerWords: 35,
  lineWords: 28,
  lines: 5,
  leastWords: 180,
  title: 60,
  description: [120, 155],
};

export const writingRules: Readonly<Record<Locale, WritingRules>> = {
  en: {
    banned:
      /\b(easily|simply|seamless(ly)?|effortless(ly)?|powerful|pictures?|gr[ae]y|declines?|dots per inch)\b/i,
    privacy: /\b(uploaded|offline)\b/i,
    ads: /\bads?\b/i,
    outcomes:
      /\b(stays?|clear|sharp|readable|easy to read|hardly|enough|difference|keeps?|room|print)\b/i,
    typical: /\busually\b/i,
    quoted: /“([^”]+)”/g,
    clicked: /\b(?:Click|Tap) ([A-Z][^.]*)/g,
    limits: LIMITS,
  },
  ar: {
    banned: /(?<!\p{L})(بسهولة|ببساطة|بسلاسة|بلا عناء|ترفض الأداة|لا تقبل الأداة)(?!\p{L})/u,
    privacy: /(تُرفع|يُرفع|بدون إنترنت|دون إنترنت)/,
    ads: /إعلان/,
    outcomes:
      /(?<!\p{L})[وف]?(يبقى|تبقى|بقاء|بقائها|واضحة?|حادة|مقروء|صالحة?|تصلح|يكاد|يكفي|فرق|تحتفظ|يتسع|الاحتفاظ)/u,
    typical: /عادةً/,
    quoted: /«([^»]+)»/g,
    limits: LIMITS,
  },
  es: {
    // The first line sells. The second is said on one side of the ocean only, or is not "tú".
    banned: new RegExp(
      `(?<!\\p{L})(?:${[
        'fácil(?:es|mente)?|(?:simple|sencilla|cómoda|rápida)mente|sin (?:esfuerzo|complicaciones)|en segundos|potentes?|intuitiv[oa]s?|perfect[oa]s?|al instante|de forma (?:sencilla|rápida)',
        'ordenador(?:es)?|computador(?:a|as|es)?|móvil(?:es)?|celular(?:es)?|ficheros?|vosotros|ustedes|usted|haga clic|seleccione|pulse|cliquea|pincha',
      ].join('|')})(?!\\p{L})`,
      'iu',
    ),
    privacy: /(?<!\p{L})(se suben?|sin conexión)(?!\p{L})/iu,
    ads: /(?<!\p{L})(anuncios?|publicidad)(?!\p{L})/iu,
    outcomes:
      /(?<!\p{L})(quedan?|nítid[oa]s?|clar[oa]s?|legibles?|leerse|verse|apenas|suficientes?|diferencias?|conservan?|caben|imprimir)(?!\p{L})/iu,
    typical: /(?<!\p{L})(normalmente|suelen?)(?!\p{L})/iu,
    quoted: /“([^”]+)”/g,
    clicked: /(?<!\p{L})(?:Haz clic en|Toca) (\p{Lu}[^.]*)/gu,
    limits: LIMITS,
  },
  pt: {
    // The first line sells. The second is said in Portugal only.
    banned: new RegExp(
      `(?<!\\p{L})(?:${[
        'fácil|fáceis|facilmente|(?:simples|rapida|instantanea|tranquila)mente|sem (?:esforço|complicação|complicações)|em segundos|num instante|poderos[oa]s?|intuitiv[oa]s?|perfeit[oa]s?|de forma (?:simples|fácil|rápida)',
        'ficheiros?|utilizador(?:es)?|descarreg\\p{L}*|ecrãs?|telemóve(?:l|is)|palavras?-passe|registos?|contactos?|sec(?:ção|ções)|partilh\\p{L}*|vós|vosso',
      ].join('|')})(?!\\p{L})`,
      'iu',
    ),
    // Something can also be sent by e-mail, so the question names a server.
    privacy: /(?<!\p{L})(enviad[oa]s? para algum servidor|sem internet)(?!\p{L})/iu,
    ads: /(?<!\p{L})(anúncios?|publicidade)(?!\p{L})/iu,
    outcomes:
      /(?<!\p{L})(ficam?|nítid[oa]s?|clar[oa]s?|legíve(?:l|is)|ler|quase|bastante|suficientes?|diferenças?|mant[êé]m|(?<!que )cabem?|imprimir)(?!\p{L})/iu,
    typical: /(?<!\p{L})(normalmente|costumam?)(?!\p{L})/iu,
    quoted: /“([^”]+)”/g,
    clicked: /(?<!\p{L})(?:Clique em|Toque em) (\p{Lu}[^.]*)/gu,
    limits: LIMITS,
  },
};

/** What stands in quotation marks and is an example, not something on the screen. In any language. */
export const examples: readonly string[] = [
  'ABC-000123',
  'Please wait',
  'Page 3 of 12',
  'Página 3 de 12',
  'صفحة 3 من 12',
  'صفحة ١ من ٩',
];
