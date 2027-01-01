import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { addSightings, readList, tableOf } from './unsteady-list.ts';
import { lastReport, LIST, sightingsSince } from './unsteady-seen.ts';

/**
 * The tests that failed and then passed alone, for the report of a session (docs/TESTING.md, "A test that fails and
 * then passes"): from the runs on GitHub since the last report and from the runs on this computer. Keeps them in
 * LIST, and says which ones have no cause yet, and which have to be mended now.
 *
 *   pnpm test:unsteady S45
 *   pnpm test:unsteady S45 --since=2026-12-31
 */
const [session, sinceText] = [process.argv[2] ?? '', process.argv[3]?.replace(/^--since=/, '')];
if (!/^S\d+$/.test(session)) throw new Error('Name the session: pnpm test:unsteady S45');
// Not this session's own report, when that is written already.
const since = sinceText ?? lastReport(session);
if (!/^\d{4}-\d\d-\d\d$/.test(since)) throw new Error(`Not a day: ${since}`);

const known = existsSync(LIST) ? readList(readFileSync(LIST, 'utf8')) : { tests: [] };
const list = addSightings(known, session, await sightingsSince(since));
writeFileSync(LIST, `${JSON.stringify(list, null, 2)}\n`);
console.log(`Since ${since}. The list is in ${LIST}.\n\n${tableOf(list, session)}`);
