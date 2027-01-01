import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Language } from './alphabets.ts';

/** The files of docs/studies/edit-text.md: the 56 public ones and the 54 in five languages. */
export const root = process.env.PDF_TOOLS_FILES ?? path.resolve(import.meta.dirname, '../../..');
const folders = [path.join(root, 'public-files'), path.join(root, 'spike-files/languages')];
/** Where the scripts write. PDF_TOOLS_OUT is another folder, so that a new run leaves the files of S44 alone. */
export const own = process.env.PDF_TOOLS_OUT ?? path.join(root, 'spike-files/s44-c');

export interface Listed {
  readonly name: string;
  readonly file: string;
  readonly set: 'public' | 'five languages';
  readonly language: Language;
  readonly size: number;
}

/** By the name: two public files are Spanish, and nine have "ar" for Arabic somewhere. */
const arabic = /AR-constitution|A7[56]-[14]-ar|c[ab]\d+ar-|p1ar|M-618-a|wipo-pub-(?:450|909)/;
const languageOf = (name: string): Language =>
  arabic.test(name) ? 'ar' : name.startsWith('www-boe-es') ? 'es' : 'en';

export function listed(): Listed[] {
  return folders
    .flatMap((folder, at) =>
      (existsSync(folder) ? readdirSync(folder) : [])
        .filter((name) => name.endsWith('.pdf'))
        .map((name): Listed => {
          const file = path.join(folder, name);
          return {
            name: name.slice(0, -4),
            file,
            set: at === 0 ? 'public' : 'five languages',
            language: at === 0 ? languageOf(name) : (name.slice(0, 2) as Language),
            size: statSync(file).size,
          };
        }),
    )
    .sort((a, b) => b.size - a.size);
}

export const bytesOfFile = ({ file }: Listed) => new Uint8Array(readFileSync(file));
