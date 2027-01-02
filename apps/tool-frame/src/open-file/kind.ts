import type { OpenKind } from '@pdf-tools/tools';
import { typeOf } from '@pdf-tools/ui';

type Candidate = Pick<File, 'name' | 'type' | 'size'>;

/** What the files are, by their names and types alone. A PDF has to be looked into: it can be a scan. */
export type Seen = { readonly type: 'pdf' } | { readonly type: 'known'; readonly kind: OpenKind };

const ZIP = new Set(['application/zip', 'application/x-zip-compressed', 'application/x-zip']);

export function kindOf(files: readonly Candidate[]): Seen {
  const types = files.map(typeOf);
  const all = (fits: (type: string) => boolean) => types.every(fits);
  const isOne = files.length === 1;
  if (all((type) => type === 'application/pdf'))
    return isOne ? { type: 'pdf' } : { type: 'known', kind: 'pdfs' };
  if (all((type) => type.startsWith('image/')))
    return { type: 'known', kind: isOne ? 'image' : 'images' };
  if (isOne && all((type) => ZIP.has(type))) return { type: 'known', kind: 'archive' };
  return { type: 'known', kind: 'other' };
}

/** Pages to look at, spread over the file: a scan often has a cover that was typed. */
export function pagesToLookAt(count: number, most = 6): number[] {
  if (count <= most) return Array.from({ length: count }, (_, page) => page);
  return Array.from({ length: most }, (_, at) => Math.round((at * (count - 1)) / (most - 1)));
}

/** A name without an ending says nothing. Some systems give such files, for instance from a mail. */
export async function withType(file: File): Promise<File> {
  if (typeOf(file) !== '' || file.size === 0) return file;
  const start = await file.slice(0, 1024).text();
  return start.includes('%PDF-') ? new File([file], file.name, { type: 'application/pdf' }) : file;
}
