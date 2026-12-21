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
const slot = z.object({ mobile: size, tablet: size, desktop: size });

/** An origin with its scheme, so that a content policy allows nothing else. */
const secureOrigin = origin.refine((value) => value.startsWith('https://'), {
  error: 'must use https',
});

const siteConfigSchema = z
  .object({
    SITE_NAME: z.string().trim().min(1).default('PDF Tools'),
    locales: z
      .array(locale)
      .min(1)
      .refine((list) => new Set(list).size === list.length, { error: 'must not repeat a locale' })
      .default(['en', 'ar']),
    defaultLocale: locale.default('en'),
    origins: z.object({
      shell: origin.default('http://localhost:4321'),
      tool: origin.default('http://localhost:4322'),
      api: origin.default('http://localhost:8080'),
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
    }),
    ads: z.object({
      /** Empty space that is kept between an ad and everything else, the tool frame above all. */
      adMinDistancePx: z
        .string()
        .regex(/^\d+$/, 'must be a whole number of pixels')
        .transform(Number)
        .default(120),
      /** The only places for ads, and the space reserved there on each kind of screen. */
      slots: z.record(z.string().regex(/^[a-z]+(-[a-z]+)*$/), slot).default({
        'tool-middle': { mobile: [250, 250], tablet: [728, 90], desktop: [728, 90] },
        'tool-end': { mobile: [250, 250], tablet: [300, 250], desktop: [300, 250] },
      }),
    }),
    /**
     * Third parties that shell pages may load scripts and frames from (D-026). Empty until a
     * recorded decision names an ad provider. On purpose not read from the environment.
     */
    thirdParty: z
      .object({ scriptOrigins: z.array(secureOrigin), frameOrigins: z.array(secureOrigin) })
      .default({ scriptOrigins: [], frameOrigins: [] }),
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
  // Ads run on the shell origin, so documents must be handled on another one (D-011).
  .refine((config) => config.origins.tool !== config.origins.shell, {
    path: ['origins', 'tool'],
    error: 'must differ from the shell origin',
  });

export type SiteConfig = z.infer<typeof siteConfigSchema>;

/** Builds the site config from defaults plus environment overrides. Throws on invalid input. */
export function loadSiteConfig(env: Env = {}): SiteConfig {
  const result = siteConfigSchema.safeParse({
    SITE_NAME: env.SITE_NAME,
    locales: env.SITE_LOCALES?.split(',').map((item) => item.trim()),
    defaultLocale: env.SITE_DEFAULT_LOCALE,
    origins: { shell: env.SHELL_ORIGIN, tool: env.TOOL_ORIGIN, api: env.API_ORIGIN },
    source: { repository: env.SOURCE_REPOSITORY, revision: env.SOURCE_REVISION },
    flags: { ads: env.FEATURE_ADS },
    ads: { adMinDistancePx: env.AD_MIN_DISTANCE_PX },
  });
  if (!result.success) {
    throw new Error(`Invalid site config\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
