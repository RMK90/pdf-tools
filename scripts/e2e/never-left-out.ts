/**
 * What runs in every run that holds code, whatever has passed before (owner, S45): the proofs that a tool sends
 * nothing, with and without ads, the policies and headers, the golden files, and what runs on the real sites. The unit
 * tests, the licence check and the guard of a deployment are no browser tests, and are never remembered either.
 */
const files: readonly string[] = ['golden.spec.ts', 'isolation.spec.ts', 'shell-policy.spec.ts'];

/** The mark that "expectNoNetwork" leaves on a test while it runs. So it is known from what a test does. */
export const SENDS_NOTHING = 'sends nothing';

/** "@policy" marks a test that asks for a header or a policy, in a file that is not named above. */
export const isNeverLeftOut = (file: string, title: string): boolean =>
  files.includes(file) || /@(policy|smoke)\b/.test(title);
