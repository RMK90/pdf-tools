import { execFileSync } from 'node:child_process';
import type { SiteConfig } from './index.ts';

/**
 * The commit this build was made from. Set SOURCE_REVISION when building outside a Git clone.
 * Kept out of the main module, because it only works while building.
 */
export function sourceRevision({ source }: Pick<SiteConfig, 'source'>): string {
  return source.revision ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
}
