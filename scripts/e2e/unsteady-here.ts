import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { git } from '../git/git.ts';

/** What was unsteady on this computer. Inside of ".git", for all worktrees of the repository together. */
const file = () => path.resolve(git('rev-parse', '--git-common-dir'), 'unsteady-tests.txt');

export const unsteadyHere = {
  /** Each line is a day and what "lineOf" writes. */
  add(lines: readonly string[]): void {
    const day = new Date().toISOString().slice(0, 10);
    appendFileSync(file(), lines.map((line) => `${day} ${line}\n`).join(''));
  },
  read: (): string => (existsSync(file()) ? readFileSync(file(), 'utf8') : ''),
};
