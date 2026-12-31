import { readdirSync, readFileSync } from 'node:fs';
import { tools } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { realFiles } from '../../e2e/real-files.ts';
import { isNeverLeftOut } from './never-left-out.ts';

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
  const checks = tests.filter(({ file, title }) => isNeverLeftOut(file, title));
  // A test that asks for a policy, by whatever name.
  const policies = tests.filter(({ code }) => /content-security-policy/i.test(code));
  expect(policies.length).toBeGreaterThan(3);
  expect(policies.filter((one) => !checks.includes(one)).map(({ title }) => title)).toEqual([]);
  for (const file of ['golden', 'isolation', 'shell-policy', 'ads-on'])
    expect(checks.map((one) => one.file)).toContain(`${file}.spec.ts`);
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

// Faults that only a real size shows, in the engines of Safari and Firefox.
test('every tool has its main way in every browser, with a file of the size that people have', () => {
  const without = tools.map(({ id }) => id).filter((id) => !Object.hasOwn(realFiles, id));
  expect(without).toEqual([]);
  const own = tests.filter(({ file }) => file === 'real-files.spec.ts');
  expect(own).toHaveLength(1);
  expect(own[0]?.code).toContain('realFiles[id]');
  expect(untagged(own)).toEqual([]);
});
