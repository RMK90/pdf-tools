import path from 'node:path';
import type { Site } from './check-build.ts';
import type { Target } from './targets.ts';

/** A Worker that serves only the files of a build, with its "_headers" and "_redirects". */
export function workerConfig(site: Site, { worker, host }: Target, folder: string) {
  return {
    name: worker,
    compatibility_date: '2026-12-01',
    assets: {
      directory: path.resolve(folder),
      // An unknown address gets the nearest 404.html, or a plain 404 on the tool origin.
      not_found_handling: site === 'shell' ? '404-page' : 'none',
      html_handling: 'auto-trailing-slash',
    },
    ...(host === undefined
      ? { workers_dev: true }
      : { workers_dev: false, routes: [{ pattern: host, custom_domain: true }] }),
    // One address per site. Previews would publish more copies under other names.
    preview_urls: false,
    // No logs of requests are kept on Cloudflare's side.
    observability: { enabled: false },
  };
}
