import path from 'node:path';
import type { Reporter, Suite, TestCase } from '@playwright/test/reporter';
import { isChosen, readChosen } from './chosen.ts';
import { unsteadyHere } from './unsteady-here.ts';
import { lineOf, UNSTEADY_TITLE } from './unsteady-list.ts';

/** The name of the test file, as in e2e/, and the title of a test with what stands around it. */
export function namesOf(test: TestCase) {
  // The root, the project and the file come first.
  const [, , , ...titles] = test.titlePath();
  return { file: path.basename(test.location.file), title: titles.join(' › ') };
}

/** What this repository adds to Playwright, in every run of e2e/. */
export default class implements Reporter {
  private tests: readonly TestCase[] = [];

  preprocess({ suite, testRun }: Parameters<NonNullable<Reporter['preprocess']>>[0]) {
    const chosen = readChosen(process.env.E2E_SPECS);
    for (const test of suite.allTests()) {
      const { file, title } = namesOf(test);
      if (!isChosen(chosen, file, title)) testRun.exclude(test);
    }
    return Promise.resolve();
  }

  onBegin(_config: unknown, suite: Suite) {
    this.tests = suite.allTests();
  }

  onEnd() {
    const unsteady = this.tests
      .filter((test) => test.outcome() === 'flaky')
      .map((test) => {
        const { file, title } = namesOf(test);
        const project = test.parent.project()?.name ?? '';
        return lineOf({ project, test: `${file} › ${title}` });
      });
    if (unsteady.length === 0) return;
    console.log(`\nFailed, and passed alone:\n${unsteady.join('\n')}`);
    unsteadyHere.add(unsteady);
    if (process.env.GITHUB_ACTIONS !== undefined) {
      // One note for each job, since GitHub shows ten at most. %25 and %0A stand for the sign and a new line.
      const text = unsteady.join('\n').replaceAll('%', '%25').replaceAll('\n', '%0A');
      console.log(`::warning title=${UNSTEADY_TITLE}::${text}`);
    }
  }

  printsToStdio() {
    return false;
  }
}
