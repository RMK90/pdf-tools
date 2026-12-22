/** A site on Cloudflare: a Worker that serves a build folder at its own workers.dev address. */
export interface Target {
  readonly worker: string;
  readonly origin: string;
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

/** An environment for a staging build: the given one, with the site settings of staging. */
export function stagingEnv(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return {
    ...withoutSiteSettings(base),
    SITE_ENV: 'staging',
    SHELL_ORIGIN: stagingTargets.shell.origin,
    TOOL_ORIGIN: stagingTargets.tool.origin,
  };
}

/** Leaves out any site settings that this computer's environment may hold. */
export function withoutSiteSettings(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(base).filter(
      ([name]) => !['SITE_ENV', 'SHELL_ORIGIN', 'TOOL_ORIGIN', 'API_ORIGIN'].includes(name),
    ),
  );
}
