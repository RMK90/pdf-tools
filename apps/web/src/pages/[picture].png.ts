import { shareFile, sharePath } from '../lib/share.ts';
import { APP_ICONS } from '../lib/manifest.ts';
import { siteLocales } from '../lib/site.ts';

/** The committed pictures, see scripts/design/pictures.ts. */
const files = import.meta.glob<string>('../pictures/*.png', {
  query: '?inline',
  import: 'default',
  eager: true,
});

export function getStaticPaths() {
  return [
    ...['favicon-32', 'apple-touch-icon', ...APP_ICONS.map(({ file }) => file)].map((name) => ({
      params: { picture: name },
      props: { file: name },
    })),
    ...siteLocales.map((locale) => ({
      params: { picture: sharePath(locale).slice(1, -'.png'.length) },
      props: { file: shareFile(locale) },
    })),
  ];
}

export function GET({ props: { file } }: { props: { file: string } }): Response {
  const [, data] = files[`../pictures/${file}.png`]?.split(';base64,') ?? [];
  if (data === undefined) throw new Error(`No picture "${file}". Run "pnpm pictures:build".`);
  return new Response(Buffer.from(data, 'base64'), { headers: { 'Content-Type': 'image/png' } });
}
