/** The part of File that decides whether it is accepted. */
interface Candidate {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}

export interface IntakeRules {
  /** MIME types, or groups such as "image/*". */
  readonly accepts: readonly string[];
  /** Size of the files that are already in the list. */
  readonly usedBytes: number;
  /** For all files together. */
  readonly maxBytes: number;
}

/** For systems that do not know the type of a file. */
const TYPE_BY_EXTENSION: Readonly<Record<string, string>> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  heic: 'image/heic',
  heif: 'image/heif',
  txt: 'text/plain',
  zip: 'application/zip',
};

/** Checks chosen files before anything reads them. Above the limit, none is accepted. */
export function checkIntake<Item extends Candidate>(
  files: readonly Item[],
  { accepts, usedBytes, maxBytes }: IntakeRules,
): { accepted: Item[]; wrongType: number; isTooLarge: boolean } {
  const accepted = files.filter((file) => takesType(accepts, typeOf(file)));
  const wrongType = files.length - accepted.length;
  const total = accepted.reduce((sum, { size }) => sum + size, usedBytes);
  return total > maxBytes
    ? { accepted: [], wrongType, isTooLarge: true }
    : { accepted, wrongType, isTooLarge: false };
}

/** The MIME type of a file, by its name if the system does not know it. */
export function typeOf({ name, type }: Pick<Candidate, 'name' | 'type'>): string {
  if (type !== '' && type !== 'application/octet-stream') return type;
  return TYPE_BY_EXTENSION[name.split('.').at(-1)?.toLowerCase() ?? ''] ?? '';
}

export const takesType = (accepts: readonly string[], type: string) =>
  accepts.some((pattern) => matches(pattern, type));

const matches = (pattern: string, type: string) =>
  // Any file, also one of a type that nobody knows.
  pattern === '*/*' ||
  (pattern.endsWith('/*') ? type.startsWith(pattern.slice(0, -1)) : type === pattern);

export function moveItem<Item>(items: readonly Item[], from: number, to: number): Item[] {
  const moved = [...items];
  moved.splice(to, 0, ...moved.splice(from, 1));
  return moved;
}
