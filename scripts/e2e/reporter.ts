import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import type { FullConfig, Reporter, Suite, TestCase } from '@playwright/test/reporter';
import { isChosen, readChosen } from './chosen.ts';
import { isNeverLeftOut, SENDS_NOTHING } from './never-left-out.ts';
import { contentsOf, keepPasses, keysFor, readPasses, treeHere } from './passes.ts';
import { unsteadyHere } from './unsteady-here.ts';
import { lineOf, UNSTEADY_TITLE } from './unsteady-list.ts';

/** The name of the test file, as in e2e/, and the title of a test with what stands around it. */
function namesOf(test: TestCase) {
  // The root, the project and the file come first.
  const [, , , ...titles] = test.titlePath();
  return { file: path.basename(test.location.file), title: titles.join(' › ') };
}

/**
 * The part of a run that a test belongs to, from 1. By its name alone: the parts run on several computers, which may
 * remember different passes. The parts of Playwright follow from the list of the tests that are left, and
 * then a test could fall between two of them.
 */
function partOf(test: TestCase, total: number): number {
  const { file, title } = namesOf(test);
  const hash = createHash('sha256').update(`${file} ${title}`).digest();
  return (hash.readUInt32BE(0) % total) + 1;
}

interface Memory {
  readonly file: string;
  readonly tree: string;
  readonly keyOf: (test: TestCase) => string;
}

/**
 * What this repository adds to Playwright, in every run of e2e/: the choice of tests (E2E_SPECS), the memory of
 * passes (E2E_PASSES, the file that holds it), and the names of tests that are unsteady.
 */
export default class implements Reporter {
  private tests: readonly TestCase[] = [];
  private memory: Memory | undefined;

  preprocess({
    config,
    suite,
    testRun,
  }: Parameters<NonNullable<Reporter['preprocess']>>[0]): Promise<void> {
    const chosen = readChosen(process.env.E2E_SPECS);
    const passes = process.env.E2E_PASSES ?? '';
    if (passes !== '' && config.shard !== null) testRun.skipSharding();
    for (const test of suite.allTests()) {
      const { file, title } = namesOf(test);
      const isHere =
        passes === '' ||
        config.shard === null ||
        partOf(test, config.shard.total) === config.shard.current;
      if (!isHere || !isChosen(chosen, file, title)) testRun.exclude(test);
    }
    if (passes !== '')
      this.leaveOutPassed(passes, suite, (test) => {
        testRun.exclude(test);
      });
    return Promise.resolve();
  }

  /** Whatever goes wrong here, the tests run. */
  private leaveOutPassed(file: string, suite: Suite, leaveOut: (test: TestCase) => void): void {
    const tests = suite.allTests();
    const passed: TestCase[] = [];
    try {
      const tree = treeHere();
      if (tree === undefined) throw new Error('there are changes that are in no commit');
      const key = keysFor(contentsOf('HEAD'), process.env);
      const keyOf = (test: TestCase) => {
        const project = test.parent.project();
        return key({ ...namesOf(test), project: project?.name ?? '', settings: project?.use });
      };
      const known = readPasses(file);
      passed.push(
        ...tests.filter((test) => {
          const { file: spec, title } = namesOf(test);
          // Asked for every test, so that one that has no word ends all of this.
          return known.has(keyOf(test)) && !isNeverLeftOut(spec, title);
        }),
      );
      this.memory = { file, tree, keyOf };
    } catch (error) {
      this.say(`Every test runs, and no pass is kept: ${String(error)}`);
      return;
    }
    for (const test of passed) leaveOut(test);
    this.say(
      `${String(passed.length)} tests passed before with the same files, and do not run again. ${String(tests.length - passed.length)} run.`,
    );
  }

  onBegin(_config: FullConfig, suite: Suite) {
    this.tests = suite.allTests();
  }

  onEnd() {
    this.keepPassed();
    this.nameUnsteady();
  }

  private keepPassed(): void {
    if (this.memory === undefined) return;
    const { file, tree, keyOf } = this.memory;
    // Somebody went on working meanwhile, so nobody knows what was tested.
    if (treeHere() !== tree) {
      this.say('The files have changed during the tests. No pass is kept.');
      return;
    }
    const hasPassed = (test: TestCase) => {
      const [first, ...more] = test.results;
      const { file: spec, title } = namesOf(test);
      return (
        first?.status === 'passed' &&
        more.length === 0 &&
        test.expectedStatus === 'passed' &&
        !isNeverLeftOut(spec, title) &&
        ![...test.annotations, ...first.annotations].some(({ type }) => type === SENDS_NOTHING)
      );
    };
    // With --repeat-each a test is there several times, and one pass among them says nothing.
    const others = new Set(this.tests.filter((test) => !hasPassed(test)).map(keyOf));
    keepPasses(
      file,
      this.tests
        .filter(hasPassed)
        .map(keyOf)
        .filter((key) => !others.has(key)),
    );
  }

  private nameUnsteady(): void {
    const unsteady = this.tests
      .filter((test) => test.outcome() === 'flaky')
      .map((test) => {
        const { file, title } = namesOf(test);
        const project = test.parent.project()?.name ?? '';
        return lineOf({ project, test: `${file} › ${title}` });
      });
    if (unsteady.length === 0) return;
    this.say(`Failed, and passed alone:\n${unsteady.join('\n')}`);
    unsteadyHere.add(unsteady);
    if (process.env.GITHUB_ACTIONS !== undefined) {
      // One note for each job, since GitHub shows ten at most. %25 and %0A stand for the sign and a new line.
      const text = unsteady.join('\n').replaceAll('%', '%25').replaceAll('\n', '%0A');
      console.log(`::warning title=${UNSTEADY_TITLE}::${text}`);
    }
  }

  /** On the screen, and on GitHub on the page of the run. */
  private say(text: string): void {
    console.log(`\n${text}`);
    const page = process.env.GITHUB_STEP_SUMMARY ?? '';
    if (page !== '') appendFileSync(page, `${text.replaceAll('\n', '  \n')}\n\n`);
  }

  printsToStdio() {
    return false;
  }
}
