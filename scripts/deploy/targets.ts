import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { loadSiteConfig, siteSettings } from '@pdf-tools/config';

/** A site on Cloudflare: a Worker that serves a build folder at an address. */
export interface Target {
  readonly worker: string;
  readonly origin: string;
  /** The name of our own that it answers to. Without one it is at workers.dev. */
  readonly host?: string;
  /** The app folder that holds the build of this site. */
  readonly folder: (name: string) => string;
}

/**
 * The workers.dev subdomain of the Cloudflare account. Public: it is part of both addresses.
 * Chosen by the owner in S06.
 */
const ACCOUNT_SUBDOMAIN = 'pdf-tools-staging';

function target(worker: string, app: string): Target {
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(ACCOUNT_SUBDOMAIN)) {
    throw new Error('Set the workers.dev subdomain of the Cloudflare account in targets.ts');
  }
  return {
    worker,
    origin: `https://${worker}.${ACCOUNT_SUBDOMAIN}.workers.dev`,
    folder: (name) => `${app}/${name}`,
  };
}

export const stagingTargets = {
  shell: target('pdf-tools-staging-shell', 'apps/web'),
  tool: target('pdf-tools-staging-tool', 'apps/tool-frame'),
} as const;

/** Where each app writes its staging build. */
export const STAGING_FOLDER = 'dist-staging';

/** What staging takes from the settings of the public site, so that people review what goes live. */
const SHOWN_ON_STAGING = [
  'SITE_NAME',
  'OPERATOR_NAME',
  'CONTACT_EMAIL',
  'GOVERNING_LAW_EN',
  'GOVERNING_LAW_AR',
  'AD_UNITS',
  'ADS_SINCE',
];

/**
 * Made-up ad units, for as long as the owner has none. Google answers them with an empty ad, so the
 * places show where ads will be.
 */
const EXAMPLE_UNITS = Object.entries(loadSiteConfig({}).ads.slots)
  .filter(([, { enabled }]) => enabled)
  .map(([name], at) => `${name}=${String(1_000_000_000 + at)}`)
  .join(',');

/** An environment for a staging build: the given one, with the settings of staging and test ads. */
export function stagingEnv(
  base: NodeJS.ProcessEnv,
  settings: Settings = readSettings(),
): NodeJS.ProcessEnv {
  const shown = Object.entries(settings).filter(([name]) => SHOWN_ON_STAGING.includes(name));
  return {
    ...withoutSiteSettings(base),
    FEATURE_ADS: 'true',
    AD_UNITS: EXAMPLE_UNITS,
    ...Object.fromEntries(shown),
    SITE_ENV: 'staging',
    // Also those that wait for the owner before they go to the public site.
    SITE_LOCALES: 'en,ar,es,pt,fr,de,it',
    SHELL_ORIGIN: stagingTargets.shell.origin,
    TOOL_ORIGIN: stagingTargets.tool.origin,
  };
}

/** Leaves out any site settings that this computer's environment may hold. */
export function withoutSiteSettings(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const known: readonly string[] = siteSettings;
  return Object.fromEntries(Object.entries(base).filter(([name]) => !known.includes(name)));
}

export type Settings = Readonly<Record<string, string | undefined>>;

/** What the owner fills in for the launch, see docs/LAUNCH.md. Part of the repository. */
export const PRODUCTION_SETTINGS = fileURLToPath(new URL('production.env', import.meta.url));

/** Where each app writes its production build. */
export const PRODUCTION_FOLDER = 'dist-live';

/** The settings of a file, without those that are left blank. */
export function readSettings(text = readFileSync(PRODUCTION_SETTINGS, 'utf8')): Settings {
  const given = Object.entries(parseEnv(text)).filter(([, value]) => value !== '');
  const known: readonly string[] = siteSettings;
  const unknown = given.filter(([name]) => !known.includes(name)).map(([name]) => name);
  if (unknown.length > 0) throw new Error(`Unknown settings: ${unknown.join(', ')}`);
  return Object.fromEntries(given);
}

/** An environment for a production build: the given one, with the settings of the file only. */
export function productionEnv(base: NodeJS.ProcessEnv, settings: Settings): NodeJS.ProcessEnv {
  return { ...withoutSiteSettings(base), ...settings, SITE_ENV: 'production' };
}

export function productionTargets(settings: Settings): Readonly<Record<'shell' | 'tool', Target>> {
  const at = (worker: string, app: string, name: string): Target => {
    const origin = settings[name];
    if (origin === undefined) throw new Error(`${name} is not set`);
    return { worker, origin, host: new URL(origin).hostname, folder: (out) => `${app}/${out}` };
  };
  return {
    shell: at('pdf-tools-shell', 'apps/web', 'SHELL_ORIGIN'),
    tool: at('pdf-tools-tool', 'apps/tool-frame', 'TOOL_ORIGIN'),
  };
}

/** The published sites that the live checks look at: staging, unless LIVE_SITE says production. */
export function liveSites(base: NodeJS.ProcessEnv) {
  if (base.LIVE_SITE !== 'production') {
    return { targets: stagingTargets, env: stagingEnv(base), folder: STAGING_FOLDER };
  }
  const settings = readSettings();
  return {
    targets: productionTargets(settings),
    env: productionEnv(base, settings),
    folder: PRODUCTION_FOLDER,
  };
}
