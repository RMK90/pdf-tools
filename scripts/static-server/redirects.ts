export interface Redirect {
  readonly to: string;
  readonly status: number;
}

const STATUSES = new Set([301, 302, 303, 307, 308]);

/** Reads the static rules of the "_redirects" format: a path, a target and an optional status. */
export function parseRedirectsFile(text: string): Map<string, Redirect> {
  const rules = new Map<string, Redirect>();
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue;
    const [from, to, status = '302', ...rest] = line.trim().split(/\s+/);
    if (
      from === undefined ||
      to === undefined ||
      rest.length > 0 ||
      !STATUSES.has(Number(status))
    ) {
      throw new Error(`Unsupported redirect, line ${String(index + 1)}: ${line}`);
    }
    // The first rule for a path wins.
    if (!rules.has(from)) rules.set(from, { to, status: Number(status) });
  }
  return rules;
}

export function redirectFor(
  rules: ReadonlyMap<string, Redirect>,
  pathname: string,
): Redirect | undefined {
  return rules.get(pathname);
}
