import * as mupdf from 'mupdf';
import { damage, damageKinds } from './damaged.ts';
import { encryptedPdf } from './encrypted.ts';
import { typedPdf } from './everyday.ts';
import { collect, generatePdf } from './pdf.ts';

/** What has to come of repairing a damaged file. */
export interface DamageCase {
  readonly name: string;
  readonly file: Uint8Array<ArrayBuffer>;
  readonly password?: string;
  readonly outcome: 'whole' | 'partly' | 'nothing';
  /** Pages in the result. */
  readonly pages?: number;
  /** Pages that come back without content, counted from 0. */
  readonly empty?: readonly number[];
  /** Pages with a picture that cannot be read, counted from 0. */
  readonly pictures?: readonly number[];
  readonly isOrderUnsure?: true;
  readonly reason?: 'end-missing' | 'unreadable';
}

const latin = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1');
const bytesOf = (text: string) => new Uint8Array(Buffer.from(text, 'latin1'));
const PAGES = 10;

const cut = (file: string, share: number) => file.slice(0, Math.floor(file.length * share));
const zero = (file: string, at: number, length: number) =>
  file.slice(0, at) + '\0'.repeat(length) + file.slice(at + length);
/** Same length, so that every other object stays where the table says. */
const blank = (file: string, part: string | RegExp) =>
  file.replace(part, (all) => ' '.repeat(all.length));
const breakTable = (file: string) => file.replaceAll(/\d{10}(?= 00000 n)/g, '0000000007');

/** As programs of today write files: objects packed together, with a packed table at the end. */
function packed(): string {
  const document = mupdf.Document.openDocument(typedPdf(PAGES), 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return latin(document.saveToBuffer('compress,objstms=yes,garbage').asUint8Array().slice());
}

export function damageCases(): DamageCase[] {
  const old = latin(collect(generatePdf({ kind: 'mixed', pages: PAGES, bytes: 400_000 })));
  const modern = packed();
  const locked = latin(encryptedPdf({ method: 'aes-256', user: 'secret', owner: 'owner' }));
  const picture = old.indexOf('stream', old.indexOf('/Subtype /Image')) + 7;
  const whole = { outcome: 'whole', pages: PAGES } as const;
  const lockedWhole = { outcome: 'whole', pages: 2, password: 'secret' } as const;
  const entries: (Omit<DamageCase, 'file'> & { file: string })[] = [
    { name: 'wrong offsets', file: breakTable(old), ...whole },
    { name: 'no trailer', file: old.slice(0, old.lastIndexOf('trailer')), ...whole },
    { name: 'wrong startxref', file: old.replace(/startxref\s+\d+/, 'startxref\n12'), ...whole },
    { name: 'stream lengths 0', file: old.replaceAll(/\/Length \d+/g, '/Length 0'), ...whole },
    { name: 'no stream lengths', file: old.replaceAll(/\/Length \d+/g, ''), ...whole },
    // The text is there. Each picture is compressed, and has bytes that look like line ends.
    {
      name: 'line ends changed',
      file: old.replaceAll('\n', '\r\n'),
      outcome: 'partly',
      pages: PAGES,
      empty: [],
      pictures: Array.from({ length: PAGES }, (_, page) => page),
    },
    {
      name: 'list of pages lost',
      file: blank(old, /\/Type \/Pages \/Count \d+ \/Kids \[[^\]]*\]/),
      outcome: 'partly',
      pages: PAGES,
      empty: [],
      isOrderUnsure: true,
    },
    {
      name: 'catalogue lost',
      file: blank(old, '/Type /Catalog /Pages 2 0 R'),
      ...whole,
    },
    // The first page and the list of pages were in there.
    {
      name: 'beginning lost',
      file: zero(old, 0, 1024),
      outcome: 'partly',
      pages: PAGES - 1,
      empty: [],
      isOrderUnsure: true,
    },
    // The list of pages at the start of a classic file still names all ten.
    {
      name: 'cut in half',
      file: cut(old, 0.5),
      outcome: 'partly',
      pages: PAGES,
      empty: [5, 6, 7, 8, 9],
      // The cut is inside the picture of the page before them.
      pictures: [4],
    },
    {
      name: 'packed file, 90% of it',
      file: cut(modern, 0.9),
      outcome: 'nothing',
      reason: 'end-missing',
    },
    {
      name: 'packed file, half of it',
      file: cut(modern, 0.5),
      outcome: 'nothing',
      reason: 'end-missing',
    },
    {
      name: 'packed file, wrong startxref',
      file: modern.replace(/startxref\s+\d+/, 'startxref\n12'),
      ...whole,
    },
    {
      name: 'a picture whose data is lost',
      file: zero(old, picture, 16),
      outcome: 'partly',
      pages: PAGES,
      empty: [],
      pictures: [0],
    },
    {
      name: 'a picture without a width',
      file: old.replace('/Width 1000', '/Width    0'),
      outcome: 'partly',
      pages: PAGES,
      empty: [],
      pictures: [0],
    },
    { name: 'locked, wrong offsets', file: breakTable(locked), ...lockedWhole },
    {
      name: 'locked, wrong startxref',
      file: locked.replace(/startxref\s+\d+/, 'startxref\n12'),
      ...lockedWhole,
    },
    // What locked it is gone, so nobody can read it any more, with or without the password.
    {
      name: 'locked, trailer lost',
      file: locked.slice(0, locked.lastIndexOf('trailer')),
      outcome: 'nothing',
      reason: 'end-missing',
    },
    {
      name: 'locked, 80% of it',
      file: cut(locked, 0.8),
      outcome: 'nothing',
      reason: 'end-missing',
    },
    {
      name: 'only the header',
      file: '%PDF-1.7\n%%EOF\n',
      outcome: 'nothing',
      reason: 'unreadable',
    },
  ];
  return [
    ...damageKinds
      .filter((kind) => !kind.startsWith('truncated'))
      .map((kind): DamageCase => ({ name: kind, file: damage(kind), outcome: 'whole', pages: 3 })),
    // Cut inside the text of the last page, and inside the last page itself.
    { name: 'truncated', file: damage('truncated'), outcome: 'partly', pages: 3 },
    { name: 'truncated-in-dictionary', file: damage('truncated-in-dictionary'), outcome: 'partly' },
    ...entries.map((entry) => ({ ...entry, file: bytesOf(entry.file) })),
  ];
}
