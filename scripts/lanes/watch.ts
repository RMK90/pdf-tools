import { execFileSync } from 'node:child_process';
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { freemem } from 'node:os';
import path from 'node:path';
import { besideTheGate, silentLanes, type Process } from './beside.ts';

/**
 * For the main session, every few minutes while lanes work: names commands of lanes that run without a place, and
 * lanes that have neither committed nor written into their note for 20 minutes.
 *
 *   node scripts/lanes/watch.ts <folder of the session>
 */
const folder = process.argv[2] ?? '';
const settings = readFileSync(path.join(folder, 'session.env'), 'utf8');
const setting = (name: string) => new RegExp(`^${name}="(.*)"$`, 'm').exec(settings)?.[1] ?? '';
const worktrees = setting('WORKTREES');
const lanes = setting('LANES').split(' ');

function processes(): Process[] {
  if (process.platform !== 'win32') {
    return execFileSync('ps', ['-eo', 'pid=,lstart=,args='], { encoding: 'utf8' })
      .split('\n')
      .flatMap((line) => {
        const [, id, started = '', command = ''] = /^\s*(\d+) (.{24}) (.*)$/.exec(line) ?? [];
        return id === undefined ? [] : [{ id: Number(id), started, command }];
      });
  }
  const ask =
    '[Console]::OutputEncoding = [Text.Encoding]::UTF8; Get-CimInstance Win32_Process | Where-Object CommandLine | ForEach-Object { [pscustomobject]@{ id = $_.ProcessId; started = $_.CreationDate.ToString("HH:mm:ss"); command = $_.CommandLine } } | ConvertTo-Json -Compress';
  const answer = execFileSync('powershell', ['-NoProfile', '-Command', ask], {
    encoding: 'utf8',
    maxBuffer: 2 ** 26,
  });
  return (JSON.parse(answer) as Process[]).filter(({ id }) => id !== process.pid);
}

const holders = globSync('{heavy,light}/*/what', { cwd: folder }).flatMap((file) => {
  // It can be given back at this moment.
  const whole = path.join(folder, file);
  return existsSync(whole) ? [readFileSync(whole, 'utf8').trim()] : [];
});
const held = new Set(holders.map((what) => what.split(' ')[0] ?? ''));
const beside = besideTheGate(processes(), held, worktrees, lanes);
for (const { lane, process: one } of beside)
  console.log(
    `BESIDE THE GATE, lane ${lane}: ${String(one.id)} since ${one.started}: ${one.command.slice(0, 200)}`,
  );

const signs = new Map(
  lanes.map((lane) => {
    const time = execFileSync('git', ['log', '-1', '--format=%cI'], {
      cwd: path.join(worktrees, lane),
      encoding: 'utf8',
    });
    const note = path.join(folder, 'notes', `${lane}.md`);
    // With the line break behind it this is no date, and then no lane was ever silent.
    return [
      lane,
      [new Date(time.trim()), ...(existsSync(note) ? [statSync(note).mtime] : [])],
    ] as const;
  }),
);
for (const { lane, minutes } of silentLanes(signs, new Date()))
  console.log(`SILENT, lane ${lane}: no commit and no note for ${String(minutes)} minutes`);
console.log(
  `Places: ${holders.join(' | ') || 'all free'}. Free memory: ${(freemem() / 1e9).toFixed(1)} GB`,
);
