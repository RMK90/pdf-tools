import type { PolicyFile } from '../licences/evaluate.ts';
import { isLicenceAllowed } from '../licences/spdx.ts';

/** The binaries of others that we ship. Each has a table in docs/THIRD_PARTY.md. */
export const binaries = ['MuPDF', 'Tesseract'] as const;
export type Binary = (typeof binaries)[number];

/** Something compiled into a binary that we ship, so no package manager knows about it. */
export interface Component {
  readonly binary: Binary;
  readonly name: string;
  readonly licence: string;
  /** Files that hold the texts to ship, relative to the repository. */
  readonly notices: readonly string[];
}

const CREDITS = 'Credit lines';

/** Reads the tables of compiled-in parts from docs/THIRD_PARTY.md. */
export const parseComponents = (register: string): Component[] =>
  binaries.flatMap((binary) => componentsOf(register, binary));

function componentsOf(register: string, binary: Binary): Component[] {
  const heading = `Contents of the ${binary} binary`;
  const rows = section(register, heading)
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .slice(2)
    .map((line) => line.split('|').map((cell) => cell.trim()));
  if (rows.length === 0) throw new Error(`"${heading}" has no table`);

  return rows.map(([, name = '', licenceCell = '', noticeCell = '']) => {
    const [licence] = codeSpans(licenceCell);
    const notices = codeSpans(noticeCell);
    if (licence === undefined || notices.length === 0) {
      throw new Error(`"${name}" needs a licence and a notice file`);
    }
    return { binary, name, licence, notices };
  });
}

/** Reads the lines that a licence tells us to show, from docs/THIRD_PARTY.md. */
export function parseCreditLines(register: string): string[] {
  return [...section(register, CREDITS).matchAll(/^> (.+)$/gm)].map(([, line = '']) => line);
}

export function findComponentViolations(
  components: readonly Component[],
  policy: PolicyFile,
): Component[] {
  return components.filter(
    ({ name, licence }) =>
      !isLicenceAllowed(licence, policy) &&
      !policy.components.some((item) => item.component === name && item.licence === licence),
  );
}

function section(markdown: string, heading: string): string {
  const [, body] = markdown.split(`\n## ${heading}\n`);
  if (body === undefined) throw new Error(`There is no section "${heading}"`);
  return body.split('\n## ')[0] ?? '';
}

function codeSpans(cell: string): string[] {
  return [...cell.matchAll(/`([^`]+)`/g)].map(([, code = '']) => code);
}
