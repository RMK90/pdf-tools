import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import type { FullConfig, Reporter, Suite, TestCase } from '@playwright/test/reporter';
import { isChosen, readChosen } from './chosen.ts';
import { isFaultAtOnce, isNeverLeftOut } from './never-left-out.ts';
import { contentsOf, keepPasses, keysFor, readPasses, treeHere } from './passes.ts';
import { unsteadyHere } from './unsteady-here.ts';
import { lineOf, UNSTEADY_TITLE } from './unsteady-list.ts';

/** The name of the test file, as in e2e/, and the title of a test with what stands around it. */
function namesOf(test: TestCase) {
  // The root, the project and the file come first.
  const [, , , ...titles] = test.titlePath();
  return { file: path.basename(test.location.file), title: titles.join(' › ') };
}

/** Whether it is one of those that no run leaves out, and that never pass by a second try. */
function isProof(test: TestCase): boolean {
  const { file, title } = namesOf(test);
  return isFaultAtOnce(
    file,
    title,
    [test, ...test.results].flatMap((one) => one.annotations),
  );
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
 * passes (E2E_PASSES, the file that holds it), the names of tests that are unsteady, and the verdict on those that may
 * not be (never-left-out.ts).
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

  onEnd(): Promise<{ status: 'failed' } | undefined> {
    this.keepPassed();
    const isRed = this.nameUnsteady();
    return Promise.resolve(isRed ? { status: 'failed' } : undefined);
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
      return (
        first?.status === 'passed' &&
        more.length === 0 &&
        test.expectedStatus === 'passed' &&
        !isProof(test)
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

  /** Whether one of them may not be unsteady, which makes the run red. */
  private nameUnsteady(): boolean {
    const unsteady = this.tests.filter((test) => test.outcome() === 'flaky');
    if (unsteady.length === 0) return false;
    const lines = (tests: readonly TestCase[]) =>
      tests.map((test) => {
        const { file, title } = namesOf(test);
        const project = test.parent.project()?.name ?? '';
        return lineOf({ project, test: `${file} › ${title}` });
      });
    const names = lines(unsteady);
    this.say(`Failed, and passed alone:\n${names.join('\n')}`);
    this.note('warning', UNSTEADY_TITLE, names);
    unsteadyHere.add(names);
    // The recordings of a green run are kept for them (.github/workflows/ci.yml).
    const answers = process.env.GITHUB_OUTPUT ?? '';
    if (answers !== '') appendFileSync(answers, 'unsteady=true\n');

    const faults = lines(unsteady.filter(isProof));
    if (faults.length === 0) return false;
    this.say(
      `No run leaves these out, and one failure of them is a fault, so this run is red:\n${faults.join('\n')}`,
    );
    this.note('error', 'Failed once', faults);
    return true;
  }

  /** One for each job, since GitHub shows ten at most. */
  private note(kind: 'warning' | 'error', title: string, lines: readonly string[]): void {
    if (process.env.GITHUB_ACTIONS === undefined) return;
    // %25 and %0A stand for the sign and a new line.
    const text = lines.join('\n').replaceAll('%', '%25').replaceAll('\n', '%0A');
    console.log(`::${kind} title=${title}::${text}`);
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
