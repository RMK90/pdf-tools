import { MARK_COLOURS } from '../lib/colours.ts';
import { markSvg } from '../lib/mark.ts';

export function GET(): Response {
  return new Response(markSvg(MARK_COLOURS), { headers: { 'Content-Type': 'image/svg+xml' } });
}
