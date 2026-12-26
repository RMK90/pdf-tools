import type { Locale } from '@pdf-tools/i18n';
import { webManifest } from '../../lib/manifest.ts';
import { siteLocales } from '../../lib/site.ts';

export function getStaticPaths() {
  return siteLocales.map((locale) => ({ params: { locale }, props: { locale } }));
}

export function GET({ props: { locale } }: { props: { locale: Locale } }): Response {
  return new Response(JSON.stringify(webManifest(locale)), {
    headers: { 'Content-Type': 'application/manifest+json' },
  });
}
