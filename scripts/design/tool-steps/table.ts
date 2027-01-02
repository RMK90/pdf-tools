import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * What "scripts/design/tool-steps/steps.ts" measured, as a table: node scripts/design/tool-steps/table.ts <folder> [en|ar|en-dark]
 * One line for each fault of a tool, with the steps in which it is seen.
 */
interface Step {
  readonly tool: string;
  readonly width: string;
  readonly step: string;
  readonly contrast: readonly string[];
  readonly found: Record<
    'small' | 'covered' | 'texts' | 'beyond' | 'sideways' | 'shortened' | 'scrolling',
    string[]
  > & { readonly widerBy: number; readonly main: string };
}
const [folder = 'tool-steps', which = 'en'] = process.argv.slice(2);
const steps = globSync(`*/*-${which}.json`, { cwd: folder }).flatMap(
  (file) => JSON.parse(readFileSync(path.join(folder, file), 'utf8')) as Step[],
);

const faults = new Map<string, string[]>();
for (const { tool, width, step, found, contrast } of steps) {
  const say = (kind: string, what: string) => {
    const key = `| ${tool} | ${width} | ${kind} | ${what.replaceAll('|', '/')} |`;
    faults.set(key, [...(faults.get(key) ?? []), step]);
  };
  for (const one of found.small) say('under 44 px', one);
  // The help lies over the page on purpose.
  if (step !== '3-help') for (const one of found.covered) say('covered', one);
  for (const one of found.texts) say('text under 12 px', one);
  for (const one of found.beyond) say('beyond the window', one);
  for (const one of found.sideways) say('scrolls sideways', one);
  for (const one of found.shortened) say('cut with dots', one);
  for (const one of contrast) say('contrast', one);
  if (found.widerBy > 0) say('wider than the window', `by ${String(found.widerBy)} px`);
  if (found.scrolling.length > 1) say('two scroll bars', found.scrolling.join(', '));
  const isOpen = /empty|working|closer/.test(step);
  if (!isOpen && found.main !== 'seen') say('main button', found.main);
}
console.log('| Tool | Width | What | Where | Steps |\n| --- | --- | --- | --- | --- |');
for (const [line, where] of [...faults].sort(([a], [b]) => a.localeCompare(b)))
  console.log(`${line} ${where.join(', ')} |`);
