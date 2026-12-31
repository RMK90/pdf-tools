import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { chooseSpecs } from '../e2e/choose.ts';
import { chosenAs } from '../e2e/chosen.ts';
import { kindOf } from './needs.ts';
import { canChangeSpeed } from './speed.ts';

/** Says to CI what a pull request changes, so that it leaves out what the change cannot affect. */

// GitHub checks out the merge of the pull request, whose first parent is the branch it goes to.
// Without renames, a file that moves counts at its old place as well.
const files = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', 'HEAD^1', 'HEAD'], {
  encoding: 'utf8',
})
  .split('\0')
  .filter(Boolean);
const answers = {
  // "none", "unit" or "code".
  kind: kindOf(files),
  specs: chosenAs(chooseSpecs(files, 'github')),
  speed: canChangeSpeed(files),
};
console.log(`${files.join('\n')}\n`, answers);
const output = process.env['GITHUB_OUTPUT'];
if (output !== undefined) {
  for (const [name, answer] of Object.entries(answers)) {
    appendFileSync(output, `${name}=${String(answer)}\n`);
  }
}
