import { createHash } from 'node:crypto';

const OWN_SCRIPT = /<script type="module" src="(\/_astro\/[^"]+)"><\/script>/g;
/** Data for search engines, which no browser runs. */
const DATA = /<script type="application\/ld\+json">[^<]*<\/script>/g;

/**
 * With ads, the policy of the pages trusts one small script by its hash, and what that script loads
 * (D-103). So the scripts of a page are started by such a script, at the end of the page, instead of
 * standing there themselves. The files stay static: a page with the same scripts has the same hash.
 */
export function withStarter(html: string): { readonly html: string; readonly hash: string } {
  const sources = [...html.matchAll(OWN_SCRIPT)].map(([, source]) => source ?? '');
  const rest = html.replace(OWN_SCRIPT, '');
  if (/<script/i.test(rest.replace(DATA, ''))) {
    throw new Error('A page holds a script that the policy with ads would block');
  }
  if (sources.length === 0) throw new Error('A page has no script to start');
  // The addresses are written out here. Read from the page, they could be changed by what is in it.
  const code = `for(const src of ${JSON.stringify(sources)}){const own=document.createElement("script");own.type="module";own.src=src;document.head.append(own)}`;
  return {
    html: rest.replace('</body>', () => `<script>${code}</script></body>`),
    hash: `sha256-${createHash('sha256').update(code).digest('base64')}`,
  };
}
