import { existsSync } from 'node:fs';
import path from 'node:path';

/** The "404.html" that a static host shows for an address without a file: the nearest one above. */
export function nearestNotFound(root: string, pathname: string): string | undefined {
  // Normalised from the root, so that no address leads out of the folder.
  const parts = path.posix.normalize(`/${pathname}`).split('/').filter(Boolean);
  for (let depth = parts.length; depth >= 0; depth--) {
    const file = path.join(root, ...parts.slice(0, depth), '404.html');
    if (existsSync(file)) return file;
  }
  return undefined;
}
