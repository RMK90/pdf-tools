import { appendFileSync } from 'node:fs';
import { loadSiteConfig } from '@pdf-tools/config';
import { liveSites } from './targets.ts';

/**
 * The commit that the live shell was built from, read from its link to the source (AGPL). Only a
 * full commit of this repository is accepted, since the answer comes from outside and is checked out.
 */
export function revisionIn(html: string, repository: string): string {
  const escaped = repository.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const found = new Set(
    [...html.matchAll(new RegExp(`${escaped}/tree/([0-9a-f]+)\\b`, 'g'))].map((match) => match[1]),
  );
  const [revision, ...others] = [...found];
  if (revision === undefined || others.length > 0 || !/^[0-9a-f]{40}$/.test(revision)) {
    throw new Error('The live site does not name exactly one full commit of this repository');
  }
  return revision;
}

/** Asks the live shell for its commit. */
export async function liveRevision(origin: string, env: NodeJS.ProcessEnv): Promise<string> {
  const response = await fetch(`${origin}/`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`The live shell answered ${String(response.status)}`);
  return revisionIn(await response.text(), loadSiteConfig(env).source.repository);
}

// Run as a script: prints the revision, and gives it to the next steps of a GitHub workflow.
if (import.meta.main) {
  const { env, targets } = liveSites(process.env);
  const revision = await liveRevision(targets.shell.origin, env);
  console.log(revision);
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `revision=${revision}\n`);
}
