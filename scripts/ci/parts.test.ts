import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import config from '../../playwright.config.ts';

/** The browser jobs of a workflow, each with its project and its part. */
function partsOf(name: string) {
  const workflow = readFileSync(`.github/workflows/${name}.yml`, 'utf8');
  const jobs = [...workflow.matchAll(/^ +- \{ (project: .+) \}$/gm)].map(([, text = '']) =>
    Object.fromEntries(
      text.split(', ').map((one): [string, string] => {
        const [key = '', value = ''] = one.split(': ');
        return [key, value];
      }),
    ),
  );
  const byProject = new Map<string, typeof jobs>();
  for (const job of jobs) {
    const project = job.project ?? '';
    byProject.set(project, [...(byProject.get(project) ?? []), job]);
  }
  return { jobs, byProject };
}

// A part that is missing would leave its tests out, and nothing would be red.
test.each([
  ['ci', ['chromium', 'mobile', 'dark', 'firefox', 'webkit']],
  ['batch', ['chromium', 'mobile', 'webkit']],
  ['weekly', ['chromium', 'firefox', 'webkit', 'mobile', 'dark']],
])('%s has every part of every browser once', (name, projects) => {
  const { byProject } = partsOf(name);
  expect([...byProject.keys()]).toEqual(projects);
  for (const parts of byProject.values()) {
    const expected = Array.from({ length: parts.length }, (_, at) => String(at + 1));
    if (parts.length > 1) expect(parts.map(({ part }) => part)).toEqual(expected);
    else expect(parts[0]).not.toHaveProperty('parts');
    for (const { parts: total = '1', only } of parts) {
      expect(total).toBe(String(parts.length));
      expect(only).toBe(parts[0]?.only);
    }
  }
});

test('a pull request and the week have every project, and only what is said leaves tests out', () => {
  const projects = (config.projects ?? []).map(({ name }) => name).sort();
  for (const name of ['ci', 'weekly'])
    expect([...partsOf(name).byProject.keys()].sort()).toEqual(projects);
  const only = (name: string) =>
    Object.fromEntries(
      partsOf(name).jobs.flatMap(({ project, only: text }) => (text ? [[project, text]] : [])),
    ) as Record<string, string>;
  expect(only('weekly')).toEqual({});
  const mobile = '--grep-invert=@once';
  expect(only('ci')).toEqual({ mobile, firefox: '--grep=@cross', webkit: '--grep=@cross' });
  expect(only('batch')).toEqual({ mobile, webkit: '--grep=@cross' });
});

// What turned a first run of a pull request red in S47, though the run on Linux before it was green.
test('the run before the pull request also tries the public build, and measures the first picture of a page', () => {
  const [ci = '', batch = ''] = ['ci', 'batch'].map((name) =>
    readFileSync(`.github/workflows/${name}.yml`, 'utf8'),
  );
  for (const command of [
    'pnpm deploy:production --dry-run --example',
    'pnpm bench:pages --paint',
  ]) {
    expect(ci).toContain(`run: ${command}\n`);
    expect(batch).toContain(`run: ${command}\n`);
  }
  // GitHub runs 20 jobs at a time for this account. One more would wait for the slowest.
  expect(partsOf('batch').jobs).toHaveLength(18);
});
