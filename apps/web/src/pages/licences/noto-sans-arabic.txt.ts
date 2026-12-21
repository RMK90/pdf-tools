import licence from '@fontsource-variable/noto-sans-arabic/LICENSE?raw';

/** The Open Font License must accompany the font file. */
export function GET(): Response {
  return new Response(licence, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
