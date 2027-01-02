import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';

/** The text of a style sheet without what stands inside of `@media (hover: hover)`. */
function withoutHover(css: string): string {
  const BEGIN = '@media (hover: hover) {';
  let rest = css;
  for (let from = rest.indexOf(BEGIN); from !== -1; from = rest.indexOf(BEGIN)) {
    let [at, depth] = [from + BEGIN.length, 1];
    for (; depth > 0 && at < rest.length; at++)
      depth += rest[at] === '{' ? 1 : rest[at] === '}' ? -1 : 0;
    rest = rest.slice(0, from) + rest.slice(at);
  }
  return rest;
}

// After a tap a phone leaves ":hover" on whatever stands below the finger, also on what has just come there.
test('nothing looks as if a pointer was over it where there is none', () => {
  const left = globSync('**/*.css', { cwd: import.meta.dirname }).flatMap((file) =>
    withoutHover(readFileSync(path.join(import.meta.dirname, file), 'utf8'))
      .split('\n')
      .filter((line) => line.includes(':hover'))
      .map((line) => `${file}: ${line.trim()}`),
  );
  expect(left).toEqual([]);
});
