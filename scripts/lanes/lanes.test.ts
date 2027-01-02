import { spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { besideTheGate, laneOf, silentLanes } from './beside.ts';

/** Windows has another "bash" in its path, which is not a shell of this computer. */
const bash = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : '/bin/bash';
const root = mkdtempSync(path.join(tmpdir(), 'lanes-')).replaceAll('\\', '/');
const session = `${root}/session`;
const trees = `${root}/trees`;
// Nothing of a gate around these tests may reach them.
const env = { ...process.env, GATE_HELD: undefined, GATE_LOOK: '0.05', E2E_WORKERS: undefined };
const sh = (file: string, ...args: string[]) =>
  spawnSync(bash, [file, ...args], { env, encoding: 'utf8', cwd: root });
const lane = (...args: string[]) => sh(`${session}/run.sh`, ...args);
const git = (cwd: string, ...args: string[]) => gitAt(undefined, cwd, ...args);
/** With the date of a commit, where it matters. */
const gitAt = (date: string | undefined, cwd: string, ...args: string[]) => {
  const own = ['-c', 'user.name=Test', '-c', 'user.email=test@users.noreply.github.com'];
  const when = date === undefined ? {} : { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
  const { status, stdout, stderr } = spawnSync('git', [...own, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...when },
  });
  if (status !== 0) throw new Error(stderr);
  return stdout.trim();
};
const held = (kind: 'heavy' | 'light') =>
  readdirSync(`${session}/${kind}`).filter((name) => !name.endsWith('.guard'));

beforeAll(() => {
  mkdirSync(`${trees}/a`, { recursive: true });
  git(`${trees}/a`, 'init', '--quiet', '-b', 's1-a');
  // The user's own hooks and signing have no part in this.
  git(`${trees}/a`, 'commit', '--quiet', '--allow-empty', '-m', 'begin');
  for (const name of ['b', 'c'])
    git(`${trees}/a`, 'worktree', 'add', '--quiet', '-b', `s1-${name}`, `../${name}`);
  git(`${trees}/a`, 'branch', 's1-tool');
  const { status, stdout } = sh(
    path.join(import.meta.dirname, 'start.sh'),
    session,
    trees,
    'a',
    'b',
    'c',
  );
  if (status !== 0) throw new Error(stdout);
});
afterAll(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 5 });
});

test('a command runs in the worktree of its lane, with its ports, and its code comes back', () => {
  const { status, stdout } = lane(
    'b',
    '-c',
    'basename "$PWD"; echo "$E2E_PORTS $SHELL_ORIGIN $TOOL_ORIGIN"; exit 7',
  );
  expect(stdout).toMatch(/^b\n200 http:\/\/localhost:4521 http:\/\/localhost:4522\n/);
  expect(status).toBe(7);
  const [log = ''] = readdirSync(`${session}/tmp-b/logs`);
  expect(readFileSync(`${session}/tmp-b/logs/${log}`, 'utf8')).toMatch(
    /^\$ -c [^]*exit 7, all of it/,
  );
  expect(held('light')).toEqual([]);
});

test('a failure inside of a chain is a failure', () => {
  expect(lane('a', '-c', 'false | cat').status).toBe(1);
  expect(lane('a', 'false').status).toBe(1);
  expect(lane('a', 'true').status).toBe(0);
});

test('a lane that nobody knows runs nothing', () => {
  const { status, stdout } = lane('x', 'echo', 'hello');
  expect(status).toBe(2);
  expect(stdout).not.toContain('hello');
});

test('a command inside of another one waits for no place', () => {
  // With one place each, this would wait for ever.
  const inner = Array.from({ length: 4 }, () => `bash "${session}/run.sh" a echo heavy`).join(
    ' && ',
  );
  expect(lane('a', '-c', inner).status).toBe(0);
});

test('three heavy commands run at a time, never four', async () => {
  const count = `${root}/count`;
  mkdirSync(count);
  // Each says how many are inside with it.
  const work = `mkdir "${count}/$$"; ls "${count}" | wc -l; sleep 0.3; rmdir "${count}/$$"`;
  const all = await Promise.all(
    Array.from({ length: 9 }, () => {
      const one = spawn(bash, [`${session}/run.sh`, 'c', '--heavy', '-c', work], { env });
      let said = '';
      one.stdout.on('data', (part: Buffer) => (said += part.toString()));
      return new Promise<number>((resolve) => {
        one.on('close', () => {
          resolve(Number(/^\s*(\d+)/.exec(said)?.[1]));
        });
      });
    }),
  );
  expect(all).toHaveLength(9);
  expect(Math.max(...all)).toBeLessThanOrEqual(3);
  expect(Math.min(...all)).toBeGreaterThan(0);
  expect(held('heavy')).toEqual([]);
});

/** A number that no process has any more. */
const gone = () => sh('-c', 'true & echo $!; wait').stdout.trim();

test('the places of commands that were killed are free again', () => {
  for (const at of [1, 2, 3, 4]) {
    mkdirSync(`${session}/light/${String(at)}`);
    writeFileSync(`${session}/light/${String(at)}/pid`, gone());
    writeFileSync(`${session}/light/${String(at)}/what`, 'b killed');
  }
  expect(lane('a', 'echo', 'hello').stdout).toContain('hello');
  rmSync(`${session}/light`, { recursive: true });
  mkdirSync(`${session}/light`);
});

test('a place that changes hands while somebody looks at it stays with the new holder', () => {
  const place = `${root}/changing`;
  // The first holder ends and another one takes the place, just between reading the number and asking for the process.
  const { stdout } = sh(
    '-c',
    `. "${session}/places.sh"; mkdir "${place}"; echo 1 > "${place}/pid"
    kill() { echo $$ > "${place}/pid"; return 1; }
    free_if_gone "${place}"; cat "${place}/pid" && echo held`,
  );
  expect(stdout).toContain('held');
});

test('the main session waits for every place, and works alone', () => {
  const { stdout, status } = sh(
    `${session}/quiet.sh`,
    bash,
    '-c',
    `ls "${session}/heavy" "${session}/light" | grep -c '^[0-9]$'; exit 3`,
  );
  expect(stdout).toContain('\n7\n');
  expect(status).toBe(3);
  expect([...held('heavy'), ...held('light')]).toEqual([]);
});

test('no lane begins anything while the main session waits for its places', async () => {
  const [order, release] = [`${root}/order`, `${root}/release-all`];
  const long = `. "${session}/places.sh"; for i in 1 2 3; do take "${session}/heavy/$i" long; done; until [ -f "${release}" ]; do sleep 0.05; done; for i in 1 2 3; do give_back "${session}/heavy/$i"; done`;
  const run = (command: string, look: string) =>
    new Promise<number | null>((done) => {
      // The lane looks for a place far more often, so it would be the first.
      spawn(bash, ['-c', command], { env: { ...env, GATE_LOOK: look }, stdio: 'ignore' }).on(
        'close',
        done,
      );
    });
  const until = async (isSo: () => boolean) => {
    while (!isSo()) await new Promise((again) => setTimeout(again, 50));
  };
  const ended = [run(long, '0.05')];
  await until(() => held('heavy').length === 3);
  ended.push(run(`bash "${session}/quiet.sh" bash -c 'echo main >> "${order}"'`, '1'));
  await until(() => held('light').length === 4);
  ended.push(run(`bash "${session}/run.sh" a --heavy -c 'echo lane >> "${order}"'`, '0.05'));
  await new Promise((later) => setTimeout(later, 500));
  writeFileSync(release, '');
  expect(await Promise.all(ended)).toEqual([0, 0, 0]);
  expect(readFileSync(order, 'utf8')).toBe('main\nlane\n');
});

test('the main session takes whatever place is free, while a long command still holds another', async () => {
  const release = `${root}/release`;
  const ended = Promise.all(
    [
      `. "${session}/places.sh"; take "${session}/heavy/2" long; until [ -f "${release}" ]; do sleep 0.05; done; give_back "${session}/heavy/2"`,
      `until [ -d "${session}/heavy/2" ]; do sleep 0.05; done; bash "${session}/quiet.sh" true`,
    ].map(
      (command) =>
        new Promise<number | null>((done) => {
          spawn(bash, ['-c', command], { env, stdio: 'ignore' }).on('close', done);
        }),
    ),
  );
  while (held('heavy').length + held('light').length < 7)
    await new Promise((again) => setTimeout(again, 50));
  writeFileSync(release, '');
  expect(await ended).toEqual([0, 0]);
  expect([...held('heavy'), ...held('light')]).toEqual([]);
});

const change = (name: string, file: string, text: string) => {
  writeFileSync(`${trees}/${name}/${file}`, text);
  git(`${trees}/${name}`, 'add', '--all');
  git(`${trees}/${name}`, 'commit', '--quiet', '-m', file);
};
const join = (name: string) => sh(`${session}/join.sh`, name, 's1-tool');
const tool = () => git(`${trees}/a`, 'rev-parse', 's1-tool');

test('lanes meet on a branch that moves only to what is green', () => {
  for (const [key, value] of [
    ['user.name', 'Test'],
    ['user.email', 'test@users.noreply.github.com'],
  ] as const)
    git(`${trees}/a`, 'config', key, value);
  const begin = tool();
  expect(join('a').status).toBe(2);
  writeFileSync(`${session}/joins/s1-tool`, 'a b\ntest ! -f broken && ls\n');
  expect(join('c').stdout).toContain('only for a b');
  expect(join('a').stdout).toContain('nothing new');

  change('a', 'one', '1');
  expect(join('a').status).toBe(0);
  expect(tool()).toBe(git(`${trees}/a`, 'rev-parse', 'HEAD'));
  // The other lane gets it with its own part.
  change('b', 'two', '2');
  expect(join('b').status).toBe(0);
  expect(existsSync(`${trees}/b/one`)).toBe(true);
  const both = tool();
  expect(both).toBe(git(`${trees}/b`, 'rev-parse', 'HEAD'));
  expect(both).not.toBe(begin);

  // Red: it stays where it was.
  change('a', 'broken', '');
  expect(join('a').stdout).toMatch(/red \(exit 1\)/);
  expect(tool()).toBe(both);
  // Conflicts: nothing is tested, and nothing moves.
  git(`${trees}/a`, 'rm', '--quiet', 'broken');
  git(`${trees}/a`, 'commit', '--quiet', '-m', 'mended');
  change('a', 'two', 'another');
  expect(join('a').status).toBe(0);
  change('b', 'two', 'and another');
  expect(join('b').stdout).toContain('conflicts');
  expect(tool()).toBe(git(`${trees}/a`, 'rev-parse', 'HEAD'));
  expect(join('b').stdout).toContain('commit your work first');
  expect(readFileSync(`${session}/joined.log`, 'utf8').trim().split('\n')).toHaveLength(3);
});

test('what runs beside the gate is named, and nothing else', () => {
  const at = (id: number, command: string) => ({ id, started: '15:00:00', command });
  const beside = (...commands: string[]) =>
    besideTheGate(
      commands.map((one, id) => at(id, one)),
      new Set(['b']),
      'C:/work/s1',
      ['a', 'b'],
    ).map(({ process: one }) => one.id);
  expect(
    beside(
      String.raw`"C:\Program Files\node.exe" C:\work\s1\a\node_modules\eslint\bin\eslint.js .`,
      // This lane holds a place.
      String.raw`node C:\\work\\s1\\b\\node_modules\\vitest\\vitest.mjs`,
      'bash -c "cat C:/work/s1/a/docs/TESTING.md"',
      'node C:/work/other/a/run.js',
      '/usr/bin/node C:/work/s1/a/x.ts',
    ),
  ).toEqual([0, 4]);
  expect(laneOf('node C:/work/s1/ab/x.ts', 'C:/work/s1', ['a', 'b'])).toBeUndefined();
});

test('a lane is silent when neither a commit nor a note is younger than 20 minutes', () => {
  const ago = (minutes: number) => new Date(Date.UTC(2027, 0, 1, 12, -minutes));
  const signs = new Map([
    ['a', [ago(50), ago(3)]],
    ['b', [ago(20)]],
    ['c', [ago(19)]],
    ['d', []],
  ]);
  expect(silentLanes(signs, ago(0)).map(({ lane: name }) => name)).toEqual(['b', 'd']);
  expect(silentLanes(signs, ago(0))[0]?.minutes).toBe(20);
});

test('the watch names a silent lane, however the folder of the worktrees was written', () => {
  const old = `${root}/old`;
  mkdirSync(`${old}/a`, { recursive: true });
  mkdirSync(`${old}/b`);
  for (const name of ['a', 'b']) git(`${old}/${name}`, 'init', '--quiet');
  git(`${old}/a`, 'commit', '--quiet', '--allow-empty', '-m', 'now');
  gitAt('2027-01-01T00:00:00Z', `${old}/b`, 'commit', '--quiet', '--allow-empty', '-m', 'long ago');
  // As a shell on Windows says it: "/c/...", which Node does not find.
  const asShell = old.replace(/^([A-Z]):/i, (_, drive: string) => `/${drive.toLowerCase()}`);
  const start = path.join(import.meta.dirname, 'start.sh');
  expect(sh(start, `${root}/watched`, asShell, 'a', 'b').status).toBe(0);
  const { stdout, stderr } = spawnSync(
    process.execPath,
    [path.join(import.meta.dirname, 'watch.ts'), `${root}/watched`],
    { encoding: 'utf8' },
  );
  expect(stderr).toBe('');
  expect(stdout).toMatch(/^SILENT, lane b: no commit and no note for \d+ minutes$/m);
  expect(stdout).not.toContain('SILENT, lane a');
}, 30_000);
