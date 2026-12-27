import { expect, test } from 'vitest';
import { waitUntilServed } from './answers.ts';

const page = { url: 'https://a.example/x', built: Buffer.from('new') };

/** Runs without waiting, on a clock that moves with every pause. */
function setUp(answers: readonly (string | undefined)[], options: { atLeast?: number } = {}) {
  let [clock, asked] = [0, 0];
  const done = waitUntilServed([[page]], {
    ...options,
    answerOf: () => {
      const answer = answers[Math.min(asked++, answers.length - 1)];
      return Promise.resolve(answer === undefined ? undefined : Buffer.from(answer));
    },
    now: () => clock,
    pause: (time) => {
      clock += time;
      return Promise.resolve();
    },
    say: () => undefined,
  });
  return { done, count: () => asked, time: () => clock };
}

test('four rounds in a row must be the new version', async () => {
  const { done, count } = setUp(['old', 'new', 'new', 'old', 'new']);
  await done;
  expect(count()).toBe(8);
});

test('a lost request says nothing about the version: it is asked again, and starts nothing over', async () => {
  const lost = [undefined, undefined, undefined, undefined];
  const { done, count } = setUp(['new', 'new', ...lost, 'new']);
  await done;
  expect(count()).toBe(8);
});

test('it waits as long as it is told to, even when all is well', async () => {
  const { done, time } = setUp(['new'], { atLeast: 150_000 });
  await done;
  expect(time()).toBeGreaterThanOrEqual(150_000);
});

test('it gives up when the old version keeps answering', async () => {
  await expect(setUp(['old']).done).rejects.toThrow('does not answer everywhere');
});
