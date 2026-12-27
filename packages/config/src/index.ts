import { z } from 'zod';

export type Env = Readonly<Record<string, string | undefined>>;

const locale = z.string().regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/, 'must be a locale code');

const origin = z.string().refine(
  (value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && url.origin === value;
  },
  { error: 'must be an http(s) origin with no path, for example https://example.org' },
);

/** Width and height in CSS pixels. */
const size = z.tuple([z.int().positive(), z.int().positive()]);
/** A place for an ad. On a kind of screen without a size, it is not there. */
const slot = z.object({
  /** Each place can be left out by itself while ads are on. */
  enabled: z.boolean().default(true),
  mobile: size.optional(),
  tablet: size.optional(),
  desktop: size.optional(),
});
type AdSlot = z.infer<typeof slot>;
/** More than this many on one page would crowd a phone. */
const MOST_ADS_ON_PHONES = 3;

/** The text of the privacy page about ads is of this day, and the one without them of the other. */
const PRIVACY_UPDATED = { withAds: '2026-12-26', withoutAds: '2026-12-26' };

/** Where a build goes. Staging and production are published, development stays on this computer. */
const siteEnvs = ['development', 'staging', 'production'] as const;

/** Origins of this computer, which a published build must never point to. */
function isLocal(value: string): boolean {
  const { hostname } = new URL(value);
  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '[::1]' ||
    hostname === '0.0.0.0' ||
    /^127\./.test(hostname)
  );
}

const DEVELOPMENT_ORIGINS = {
  shell: 'http://localhost:4321',
  tool: 'http://localhost:4322',
  api: 'http://localhost:8080',
};

/** Stands for a value that only the owner can give. No production build accepts one. */
const PLACEHOLDERS = {
  OPERATOR_NAME: '[OPERATOR NAME]',
  CONTACT_EMAIL: 'contact@placeholder.invalid',
  GOVERNING_LAW_EN: '[GOVERNING LAW]',
  GOVERNING_LAW_AR: '[القانون الواجب التطبيق]',
} as const;

/** What a page shows while a setting is missing. */
export const placeholderTexts: readonly string[] = Object.values(PLACEHOLDERS);

/** Every environment variable that the config reads. */
export const siteSettings = [
  'SITE_ENV',
  'SITE_NAME',
  'SITE_LOCALES',
  'SITE_DEFAULT_LOCALE',
  'SHELL_ORIGIN',
  'TOOL_ORIGIN',
  'API_ORIGIN',
  'SOURCE_REPOSITORY',
  'SOURCE_REVISION',
  'FEATURE_ADS',
  'AD_MIN_DISTANCE_PX',
  'AD_SLOTS',
  'AD_UNITS',
  'ADS_SINCE',
  'OPERATOR_NAME',
  'CONTACT_EMAIL',
  'GOVERNING_LAW_EN',
  'GOVERNING_LAW_AR',
  'GOOGLE_SITE_VERIFICATION',
  'BING_SITE_VERIFICATION',
] as const;

const text = z.string().trim().min(1);
/** What a search engine gives to prove that a site is one's own. */
const token = z.string().regex(/^[\w-]+$/, 'must be the value alone, without markup');

const siteConfigSchema = z
  .object({
    siteEnv: z.enum(siteEnvs).default('development'),
    SITE_NAME: z.string().trim().min(1).default('PDF Tools'),
    locales: z
      .array(locale)
      .min(1)
      .refine((list) => new Set(list).size === list.length, { error: 'must not repeat a locale' })
      .default(['en', 'ar', 'es', 'pt', 'fr', 'de', 'it']),
    defaultLocale: locale.default('en'),
    /** Set by the environment. While developing, each has a default on this computer. */
    origins: z.object({
      shell: origin,
      tool: origin,
      /** Not given while no tool uses a server. */
      api: origin.optional(),
    }),
    /** Every page links to the exact source it was built from (AGPL section 13). */
    source: z.object({
      repository: z.url({ protocol: /^https$/ }).default('https://github.com/RMK90/pdf-tools'),
      revision: z
        .string()
        .regex(/^[0-9a-f]{40}$/, 'must be a full commit SHA')
        .optional(),
    }),
    flags: z.object({
      ads: z.stringbool({ truthy: ['true'], falsy: ['false'] }).default(false),
      /** There are none yet. On purpose not read from the environment. */
      analytics: z.boolean().default(false),
    }),
    ads: z.object({
      /**
       * The only company whose script the pages may load, and the owner's account there. Public: it is
       * in ads.txt. On purpose not read from the environment.
       */
      provider: z
        .object({ name: text, publisher: z.string().regex(/^pub-\d+$/) })
        .default({ name: 'Google AdSense', publisher: 'pub-8148155136735662' }),
      /** The ad unit of each place, by the number that AdSense gives it. A place without one is not there. */
      units: z
        .record(z.string(), z.string().regex(/^\d+$/, 'must be a number of AdSense'))
        .default({}),
      /** Empty space that is kept between an ad and the tool frame, in every direction. */
      adMinDistancePx: z
        .string()
        .regex(/^\d+$/, 'must be a whole number of pixels')
        .transform(Number)
        .default(120),
      /**
       * The only places for ads, and the space reserved there on each kind of screen: phones,
       * from 48rem, and from 72rem. The first word is the kind of page. AD_SLOTS changes which are
       * used.
       */
      slots: z.record(z.string().regex(/^(?:home|tool)(-[a-z]+)+$/), slot).default({
        'home-top': { enabled: true, mobile: [320, 100], tablet: [728, 90], desktop: [970, 90] },
        'home-side': { enabled: true, desktop: [300, 600] },
        'home-side-lower': { enabled: true, desktop: [300, 250] },
        'home-feed': { enabled: true, mobile: [300, 250], tablet: [728, 90], desktop: [728, 90] },
        'home-end': { enabled: true, mobile: [300, 250], tablet: [728, 90], desktop: [970, 250] },
        // Above and beside the tool: built and tested, and off for launch (D-074).
        'tool-top': { enabled: false, tablet: [728, 90], desktop: [970, 90] },
        'tool-beside': { enabled: false, desktop: [300, 600] },
        'tool-below': { enabled: true, mobile: [300, 250], tablet: [728, 90], desktop: [728, 90] },
        'tool-content': {
          enabled: true,
          mobile: [300, 250],
          tablet: [336, 280],
          desktop: [336, 280],
        },
        'tool-side': { enabled: true, desktop: [300, 250] },
        // Off for the start: short pages would have many ads for little text (D-107).
        'tool-side-lower': { enabled: false, desktop: [300, 600] },
        'tool-end': { enabled: true, mobile: [300, 250], tablet: [728, 90], desktop: [970, 250] },
      }),
    }),
    /** Serves the files of both sites, and so sees the requests for them (D-031). */
    hosting: z.object({ provider: text }).default({ provider: 'Cloudflare' }),
    /** Who answers for the site, as the legal pages say. */
    operator: z.object({
      name: text.default(PLACEHOLDERS.OPERATOR_NAME),
      contactEmail: z.email().default(PLACEHOLDERS.CONTACT_EMAIL),
      /** As it reads in a sentence, in the language of each page. */
      governingLaw: z.object({
        en: text.default(PLACEHOLDERS.GOVERNING_LAW_EN),
        ar: text.default(PLACEHOLDERS.GOVERNING_LAW_AR),
      }),
    }),
    /** When the text of a legal page last changed. Change it together with the text. */
    legal: z.object({
      privacyUpdated: z.iso.date().default(PRIVACY_UPDATED.withoutAds),
      termsUpdated: z.iso.date().default('2026-12-23'),
    }),
    /** Shown on every page of the shell once given. */
    verification: z.object({ google: token.optional(), bing: token.optional() }),
    /** Limits per job for tools that run in the browser, over all files together (D-025). */
    limits: z
      .object({
        desktop: z.object({ bytes: z.int().positive(), pages: z.int().positive() }),
        mobile: z.object({ bytes: z.int().positive() }),
        refuseAboveBytes: z.int().positive(),
      })
      .default({
        desktop: { bytes: 200_000_000, pages: 4000 },
        mobile: { bytes: 60_000_000 },
        refuseAboveBytes: 500_000_000,
      }),
  })
  .refine((config) => config.locales.includes(config.defaultLocale), {
    path: ['defaultLocale'],
    error: 'must be one of locales',
  })
  .superRefine((config, context) => {
    if (config.siteEnv === 'development') return;
    for (const [name, value] of Object.entries(config.origins)) {
      if (value !== undefined && (isLocal(value) || !value.startsWith('https://'))) {
        context.addIssue({
          code: 'custom',
          path: ['origins', name],
          message: `must be a public https origin in ${config.siteEnv}`,
        });
      }
    }
  })
  // Ads run on the shell origin, so documents must be handled on another one (D-011).
  .refine((config) => config.origins.tool !== config.origins.shell, {
    path: ['origins', 'tool'],
    error: 'must differ from the shell origin',
  });

export type SiteConfig = z.infer<typeof siteConfigSchema>;

/** Builds the site config from defaults plus environment overrides. Throws on invalid input. */
export function loadSiteConfig(env: Env = {}): SiteConfig {
  const isDevelopment = (env.SITE_ENV ?? 'development') === 'development';
  const adsSince = env.ADS_SINCE ?? PRIVACY_UPDATED.withAds;
  const origins = {
    shell: env.SHELL_ORIGIN,
    tool: env.TOOL_ORIGIN,
    api: env.API_ORIGIN,
  };
  if (isDevelopment) {
    for (const name of ['shell', 'tool', 'api'] as const)
      origins[name] ??= DEVELOPMENT_ORIGINS[name];
  }
  const result = siteConfigSchema.safeParse({
    siteEnv: env.SITE_ENV,
    SITE_NAME: env.SITE_NAME,
    locales: env.SITE_LOCALES?.split(',').map((item) => item.trim()),
    defaultLocale: env.SITE_DEFAULT_LOCALE,
    origins,
    source: { repository: env.SOURCE_REPOSITORY, revision: env.SOURCE_REVISION },
    flags: { ads: env.FEATURE_ADS },
    ads: { adMinDistancePx: env.AD_MIN_DISTANCE_PX, units: unitsIn(env.AD_UNITS) },
    // The privacy page has another text with ads, which starts to be true on the day they start.
    legal: env.FEATURE_ADS === 'true' ? { privacyUpdated: adsSince } : {},
    operator: {
      name: env.OPERATOR_NAME,
      contactEmail: env.CONTACT_EMAIL,
      governingLaw: { en: env.GOVERNING_LAW_EN, ar: env.GOVERNING_LAW_AR },
    },
    verification: { google: env.GOOGLE_SITE_VERIFICATION, bing: env.BING_SITE_VERIFICATION },
  });
  if (!result.success) {
    throw new Error(`Invalid site config\n${z.prettifyError(result.error)}`);
  }
  checkAds(result.data);
  if (env.AD_SLOTS !== undefined) {
    // A copy, since the default is one object for every config.
    result.data.ads = {
      ...result.data.ads,
      slots: enableOnly(result.data.ads.slots, env.AD_SLOTS),
    };
  }
  const crowded = tooManyOnPhones(result.data.ads.slots);
  if (crowded.length > 0) {
    throw new Error(`Invalid site config\nToo many ads on phones: ${crowded.join(', ')}`);
  }
  if (result.data.siteEnv === 'production') {
    // The default name stands for no site, so the real one must be given, even if it is the same.
    const missing = [
      ...(env.SITE_NAME === undefined ? ['SITE_NAME'] : []),
      ...placeholdersIn(result.data),
      ...(result.data.flags.ads
        ? ['ADS_SINCE', 'AD_UNITS'].filter((name) => env[name] === undefined)
        : []),
    ];
    if (missing.length > 0) {
      throw new Error(`A production build needs real values for ${missing.join(', ')}`);
    }
  }
  return result.data;
}

/** Reads "place=number, place=number". What is not of that form is left for the schema to refuse. */
function unitsIn(list: string | undefined): Record<string, string> | undefined {
  return (list &&
    Object.fromEntries(
      list
        .split(',')
        .map((item) => item.trim().split('='))
        .map(([name = '', unit = '']) => [name, unit]),
    )) as Record<string, string> | undefined;
}

function checkAds({ ads, flags, legal }: SiteConfig): void {
  const unknown = Object.keys(ads.units).filter((name) => !Object.hasOwn(ads.slots, name));
  if (unknown.length > 0) {
    throw new Error(`Invalid site config\nAD_UNITS names unknown places: ${unknown.join(', ')}`);
  }
  if (flags.ads && legal.privacyUpdated < PRIVACY_UPDATED.withAds) {
    throw new Error('Invalid site config\nADS_SINCE is before the text about ads was written');
  }
}

/** Google counts no views or clicks of ads that are asked for as a test. */
export function isAdTest({ siteEnv }: Pick<SiteConfig, 'siteEnv'>): boolean {
  return siteEnv !== 'production';
}

/** Uses the places of a comma-separated list, or "all", and no others. */
function enableOnly(slots: Record<string, AdSlot>, list: string): Record<string, AdSlot> {
  const names = list
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  const unknown = names.filter((name) => name !== 'all' && !Object.hasOwn(slots, name));
  if (unknown.length > 0) {
    throw new Error(`Invalid site config\nAD_SLOTS names unknown places: ${unknown.join(', ')}`);
  }
  return Object.fromEntries(
    Object.entries(slots).map(([name, place]) => [
      name,
      { ...place, enabled: names.includes('all') || names.includes(name) },
    ]),
  );
}

/** The kinds of page that would show more ads on a phone than one page may. */
export function tooManyOnPhones(slots: Readonly<Record<string, AdSlot>>): string[] {
  return ['home', 'tool'].filter((kind) => {
    const shown = Object.entries(slots).filter(
      ([name, { enabled, mobile }]) =>
        name.startsWith(`${kind}-`) && enabled && mobile !== undefined,
    );
    return shown.length > MOST_ADS_ON_PHONES;
  });
}

/** The settings that still hold a placeholder. */
export function placeholdersIn({ operator }: Pick<SiteConfig, 'operator'>): string[] {
  const values: Record<keyof typeof PLACEHOLDERS, string> = {
    OPERATOR_NAME: operator.name,
    CONTACT_EMAIL: operator.contactEmail,
    GOVERNING_LAW_EN: operator.governingLaw.en,
    GOVERNING_LAW_AR: operator.governingLaw.ar,
  };
  return Object.entries(values)
    .filter(([, value]) => placeholderTexts.includes(value))
    .map(([name]) => name);
}

/**
 * Browsers that have been here once never ask over plain http again. Not for other names of the
 * domain, which may have uses of their own.
 */
export function strictTransport({
  siteEnv,
}: Pick<SiteConfig, 'siteEnv'>): Readonly<Record<string, string>> {
  return siteEnv === 'production' ? { 'Strict-Transport-Security': 'max-age=31536000' } : {};
}

/** What the privacy page depends on. The page states these, and a build fails when they differ. */
export interface PrivacyFacts {
  /** Where the tools run: 1 is the browser. */
  readonly tiers: readonly number[];
  readonly thirdParties: readonly string[];
  readonly analytics: boolean;
  readonly ads: boolean;
  readonly hosting: string;
}

export function privacyFacts(
  { ads, flags, hosting }: Pick<SiteConfig, 'ads' | 'flags' | 'hosting'>,
  tiers: readonly number[],
): PrivacyFacts {
  return {
    tiers: [...new Set(tiers)].sort(),
    thirdParties: flags.ads ? [ads.provider.name] : [],
    analytics: flags.analytics,
    ads: flags.ads,
    hosting: hosting.provider,
  };
}

/** A staging site must not show up in search results, nor compete with the real one later. */
export function isHiddenFromSearch(config: Pick<SiteConfig, 'siteEnv'>): boolean {
  return config.siteEnv === 'staging';
}

/**
 * Pages marked "noindex" stay crawlable elsewhere, because crawlers must read the mark to obey it.
 * Staging is closed to them as a whole.
 */
export function robotsTxt(config: Pick<SiteConfig, 'siteEnv'>, sitemap?: string): string {
  if (isHiddenFromSearch(config)) return 'User-agent: *\nDisallow: /\n';
  return `User-agent: *\nAllow: /\n${sitemap === undefined ? '' : `\nSitemap: ${sitemap}\n`}`;
}
