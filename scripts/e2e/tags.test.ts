import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

/** Every test of e2e/, with its file, its title and its code. */
const tests = readdirSync('e2e')
  .filter((name) => name.endsWith('.spec.ts'))
  .flatMap((file) =>
    readFileSync(`e2e/${file}`, 'utf8')
      .split(/^(?=[ \t]*test\()/m)
      .slice(1)
      .map((code) => {
        const title = /^\s*test\(\s*(`[^`]*`|'(?:[^'\\]|\\.)*')/.exec(code)?.[1] ?? '';
        // Without the helpers that stand between two tests.
        return { file, title, code: code.split(/^(?:async )?function /m)[0] ?? '' };
      }),
  );
const untagged = (chosen: typeof tests) =>
  chosen.filter(({ title }) => !title.includes('@cross')).map(({ file, title }) => file + title);

// These run in Firefox and WebKit for every pull request, and in every "pnpm test:changed".
test('every proof that a tool sends nothing is in the set that no run leaves out', () => {
  const proofs = tests.filter(({ code }) => code.includes('expectNoNetwork('));
  expect(proofs.length).toBeGreaterThan(30);
  expect(proofs.map(({ file }) => file)).toContain('ads-on.spec.ts');
  expect(untagged(proofs)).toEqual([]);
});

test('so are the golden files, the policies and the headers', () => {
  const files = ['golden.spec.ts', 'isolation.spec.ts', 'shell-policy.spec.ts'];
  const checks = tests.filter(
    ({ file, title }) => files.includes(file) || title.includes('sends the strict policy'),
  );
  expect(new Set(checks.map(({ file }) => file)).size).toBe(4);
  expect(untagged(checks)).toEqual([]);
});

test('what runs on the real site after a deployment is in it too', () => {
  const smoke = tests.filter(({ title }) => title.includes('@smoke'));
  expect(smoke.length).toBeGreaterThan(5);
  expect(untagged(smoke)).toEqual([]);
});

test('what runs once, in Chromium alone, reads pages or measures labels', () => {
  const once = tests.filter(({ title }) => title.includes('@once'));
  expect(once.map(({ file }) => file)).toEqual(['new-language.spec.ts', 'pages.spec.ts']);
  expect(once.filter(({ title }) => title.includes('@cross'))).toEqual([]);
});
