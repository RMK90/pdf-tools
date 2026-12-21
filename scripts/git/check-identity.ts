import { execFileSync } from 'node:child_process';
import { findBadEmails } from './identity.ts';

// "git var" resolves config, environment and --author the same way the commit will.
const idents = ['GIT_AUTHOR_IDENT', 'GIT_COMMITTER_IDENT'].map((name) =>
  execFileSync('git', ['var', name], { encoding: 'utf8' }),
);

const bad = findBadEmails(idents);
if (bad.length > 0) {
  console.error(`Commit rejected: ${bad.join(', ')} is not a GitHub no-reply address.`);
  console.error('This repo is public, so commit emails are public too.');
  console.error('See "Git identity" in CLAUDE.md for the command that sets it.');
  process.exitCode = 1;
}
