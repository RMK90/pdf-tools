/**
 * Everything that may cross between a shell page and the tool frame.
 *
 * The shell runs third-party scripts, so whatever the frame sends must be treated as public.
 * File names, sizes, counts, text and bytes never cross. Adding a field here needs that check.
 */

/** Which tool the frame shows, and in which language. */
export interface InitMessage {
  readonly type: 'init';
  readonly locale: string;
  readonly tool: string;
  readonly variant?: string;
  /** Show measurements inside the frame. Builds for production ignore it. */
  readonly perf?: true;
  /** The page was loaded anew while a file was open, which is gone with that. */
  readonly lost?: true;
  /** What somebody typed into the search of the site, for a tool that takes a size: "350kb". */
  readonly size?: string;
}

/**
 * A size that a person chose in a table of the page: a country and one of its documents, by their ids in
 * the public list of sizes. The frame looks both up there and drops what it does not find.
 */
export interface ChooseMessage {
  readonly type: 'choose';
  readonly country: string;
  readonly document: string;
}

/**
 * The browser's own way back was used while the tool covers the window. The frame closes its file, and asks
 * before that if something is not saved. A height follows when the file is closed, and nothing when it stays.
 */
export interface BackMessage {
  readonly type: 'back';
}

export type ShellMessage = InitMessage | ChooseMessage | BackMessage;

/** The fixed list of SPECS.md 5.2. The last two are for tools that run on a server. */
export const errorCodes = [
  'unsupported-file',
  'encrypted-needs-password',
  'too-large',
  'corrupt',
  'engine-failure',
] as const;
export type ErrorCode = (typeof errorCodes)[number];

export type FrameStatus =
  | { readonly type: 'status'; readonly status: 'idle' | 'working' | 'done' }
  | { readonly type: 'status'; readonly status: 'error'; readonly code: ErrorCode };

/**
 * A height of zero means the empty tool, which has the same height for everyone. "fill" asks for the
 * height of the window, for a tool that shows one page to work on. It says that there is a file, which
 * the shell knows anyway, and nothing about it. "window" asks for all of the window in the same way, until
 * the next "height" or "fill". "home" is a click on the mark of the site in such a tool, which covers the one
 * of the page. "release" gives the window or the focus back that the page lent for a drop or a paste, with or
 * without a file. "open" names the tool that a person went on with, as a click on its link would. The result
 * stays in the frame, and nothing about it is said.
 */
export type FrameMessage =
  | { readonly type: 'height'; readonly height: number }
  | { readonly type: 'fill' }
  | { readonly type: 'window' }
  | { readonly type: 'home' }
  | { readonly type: 'release' }
  | { readonly type: 'open'; readonly tool: string }
  | FrameStatus;

/** Heights are sent in coarse steps, because an exact height can reveal how many files are listed. */
export const HEIGHT_STEP = 160;
/** Enough for the longest list that anyone would use. Beyond it, the frame scrolls. */
const MAX_HEIGHT = 2000 * HEIGHT_STEP;

export function stepHeight(pixels: number): number {
  return Math.min(Math.ceil(pixels / HEIGHT_STEP) * HEIGHT_STEP, MAX_HEIGHT);
}

export function parseShellMessage(data: unknown): ShellMessage | undefined {
  const message = fieldsOf(data);
  if (message?.type === 'choose') {
    const { country, document } = message;
    return hasExactly(message, ['type', 'country', 'document']) &&
      isIdentifier(country) &&
      isIdentifier(document)
      ? { type: 'choose', country, document }
      : undefined;
  }
  if (message?.type === 'back') return hasExactly(message, ['type']) ? { type: 'back' } : undefined;
  if (message?.type !== 'init') return undefined;
  const { locale, tool, variant, perf, lost, size } = message;
  if (!isIdentifier(locale) || !isIdentifier(tool)) return undefined;
  const hasVariant = 'variant' in message;
  const hasPerf = 'perf' in message;
  const isLost = 'lost' in message;
  const hasSize = 'size' in message;
  const keys = ['type', 'locale', 'tool'];
  if (hasVariant) keys.push('variant');
  if (hasPerf) keys.push('perf');
  if (isLost) keys.push('lost');
  if (hasSize) keys.push('size');
  if (!hasExactly(message, keys)) return undefined;
  if ((hasPerf && perf !== true) || (isLost && lost !== true)) return undefined;
  if (hasVariant && !isIdentifier(variant)) return undefined;
  if (hasSize && !isSize(size)) return undefined;
  return {
    type: 'init',
    locale,
    tool,
    ...(isIdentifier(variant) ? { variant } : {}),
    ...(hasPerf ? { perf: true } : {}),
    ...(isLost ? { lost: true } : {}),
    ...(isSize(size) ? { size } : {}),
  };
}

export function parseFrameMessage(data: unknown): FrameMessage | undefined {
  const message = fieldsOf(data);
  if (message?.type === 'height') {
    const { height } = message;
    return hasExactly(message, ['type', 'height']) && isStep(height)
      ? { type: 'height', height }
      : undefined;
  }
  if (
    message?.type === 'fill' ||
    message?.type === 'window' ||
    message?.type === 'home' ||
    message?.type === 'release'
  )
    return hasExactly(message, ['type']) ? { type: message.type } : undefined;
  if (message?.type === 'open') {
    const { tool } = message;
    return hasExactly(message, ['type', 'tool']) && isIdentifier(tool)
      ? { type: 'open', tool }
      : undefined;
  }
  if (message?.type !== 'status') return undefined;

  const { status, code } = message;
  if (status === 'error') {
    const known = errorCodes.find((candidate) => candidate === code);
    return known !== undefined && hasExactly(message, ['type', 'status', 'code'])
      ? { type: 'status', status, code: known }
      : undefined;
  }
  return (status === 'idle' || status === 'working' || status === 'done') &&
    hasExactly(message, ['type', 'status'])
    ? { type: 'status', status }
    : undefined;
}

function fieldsOf(data: unknown): Record<string, unknown> | undefined {
  return typeof data === 'object' && data !== null && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : undefined;
}

function hasExactly(message: object, keys: readonly string[]): boolean {
  const actual = Reflect.ownKeys(message);
  return actual.length === keys.length && keys.every((key) => actual.includes(key));
}

function isIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(value) &&
    value.length <= 64
  );
}

const isSize = (value: unknown): value is string =>
  typeof value === 'string' && /^[1-9]\d{0,5}[km]b$/.test(value);

function isStep(value: unknown): value is number {
  return (
    typeof value === 'number' && value >= 0 && value <= MAX_HEIGHT && value % HEIGHT_STEP === 0
  );
}
