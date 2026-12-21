import { readFileSync } from 'node:fs';
import path from 'node:path';

/** Written by "pnpm notices:build", which "pnpm build" and "pnpm dev" run first. */
export function GET(): Response {
  // Astro runs in the folder of this app, both in development and while building.
  const notices = readFileSync(path.resolve('../../THIRD_PARTY_NOTICES'));
  return new Response(notices, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
