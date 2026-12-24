import { config } from './site.ts';

/** Whether a build has an ad in this place, so that a page only makes room for ads that exist. */
export function showsAd(name: string): boolean {
  const slot = config.ads.slots[name];
  if (slot === undefined) throw new Error(`There is no ad slot "${name}" in the config`);
  return config.flags.ads && slot.enabled && config.ads.units[name] !== undefined;
}

/** The distance to the tool for the styles of a page. Nothing in a build without ads. */
export const adDistance = config.flags.ads
  ? `--ad-distance: ${String(config.ads.adMinDistancePx)}px`
  : undefined;
