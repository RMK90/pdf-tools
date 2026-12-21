/** A site on Cloudflare: a Worker that serves a build folder at its own workers.dev address. */
export interface Target {
  readonly worker: string;
  readonly origin: string;
  /** The app folder that holds the build of this site. */
  readonly folder: (name: string) => string;
}

/**
 * The workers.dev subdomain of the Cloudflare account. Public: it is part of both addresses.
 * Set once, when the account is first used.
 */
const ACCOUNT_SUBDOMAIN = process.env.STAGING_SUBDOMAIN ?? '';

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
