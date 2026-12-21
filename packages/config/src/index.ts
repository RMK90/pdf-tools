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
    features: z.object({
      ads: z.stringbool({ truthy: ['true'], falsy: ['false'] }).default(false),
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
    features: { ads: env.FEATURE_ADS },
  });
  if (!result.success) {
    throw new Error(`Invalid site config\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
