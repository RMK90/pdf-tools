import { lastRuns, runOnGitHub, type Run } from '../ci/github-run.ts';

export type LiveSite = 'staging' | 'production';

const WORKFLOW = 'live.yml';

/** The name of a run, as "run-name" in the workflow writes it. */
export const checkTitle = (site: LiveSite, commit: string) => `smoke of ${site} ${commit}`;

/**
 * The branch whose workflow checks a site. A version can be published from its commit alone, when "main" has gone on
 * since staging was checked, and GitHub starts nothing for a commit.
 */
export const refFor = (branch: string): string => (branch === 'HEAD' ? 'main' : branch);

/** Why a version must not go public, from the checks of staging, newest first, if at all. */
export function stagingProblem(
  runs: readonly Run[],
  commits: readonly string[],
): string | undefined {
  const titles = commits.map((commit) => checkTitle('staging', commit));
  const newest = runs.find(({ displayTitle }) => titles.includes(displayTitle));
  if (newest === undefined) return 'The check of staging has not run for this version.';
  if (newest.status !== 'completed') return 'The check of staging is not finished.';
  if (newest.conclusion !== 'success') return 'The check of staging did not pass.';
  return undefined;
}

/** The last checks of a site, newest first. */
export const checkRuns = (): readonly Run[] => lastRuns(WORKFLOW);

/**
 * Starts the short checks of a deployed site on GitHub, whose connection to it is sound, and waits for
 * them. Says why the site is not good, or nothing.
 */
export const checkOnGitHub = (
  site: LiveSite,
  commit: string,
  ref: string,
): Promise<string | undefined> =>
  runOnGitHub({
    workflow: WORKFLOW,
    title: checkTitle(site, commit),
    ref,
    fields: { site, suite: 'smoke', commit },
    what: `check of ${site}`,
  });
