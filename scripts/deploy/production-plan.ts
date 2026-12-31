import { exampleSettings } from '@pdf-tools/config/example';
import type { Settings } from './targets.ts';

export interface ProductionPlan {
  readonly settings: Settings;
  /** Does everything except uploading. */
  readonly dryRun: boolean;
  /** Uses a made-up site: CI tests this path without the settings of the real one. */
  readonly example: boolean;
}

/** Decides from the command line and the settings file what to do, or says why not. */
export function productionPlan(args: readonly string[], file: Settings): ProductionPlan {
  const dryRun = args.includes('--dry-run');
  const example = args.includes('--example');
  const unknown = args.filter(
    (arg) => !/^--(dry-run|example|browser-tests-from-ci|confirm(=.*)?)$/.test(arg),
  );
  if (unknown.length > 0) throw new Error(`Unknown option ${unknown.join(' ')}`);
  if (example && !dryRun) throw new Error('--example works with --dry-run only');

  // The languages are those of the public site, since a fault can be in one language alone (S45).
  const { SITE_LOCALES = exampleSettings.SITE_LOCALES } = file;
  const settings: Settings = example ? { ...exampleSettings, SITE_LOCALES } : file;
  const missing = ['SHELL_ORIGIN', 'TOOL_ORIGIN'].filter((name) => settings[name] === undefined);
  if (missing.length > 0) {
    throw new Error(
      `The site has no domain yet: ${missing.join(' and ')} in scripts/deploy/production.env. See docs/LAUNCH.md.`,
    );
  }
  const confirmation = `--confirm=${new URL(settings.SHELL_ORIGIN ?? '').hostname}`;
  if (!dryRun && !args.includes(confirmation)) {
    throw new Error(`This publishes the site for everyone. To go ahead, add ${confirmation}`);
  }
  return { settings, dryRun, example };
}
