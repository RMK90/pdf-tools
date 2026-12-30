/** What Windows does not allow in a name, and what parts folders. */
const FORBIDDEN = /[/\\:*?"<>|]/g;
/** Control characters and signs that turn the direction of a name. Joiners stay: Persian needs them. */
const HIDDEN = /[\p{Cc}\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu;

/**
 * The names inside a ZIP. A Mac writes letters and their marks apart, which Windows shows so, so they are
 * joined. Equal names get a number, also those that only differ in capitals: a disk keeps one of them.
 */
export function entryNames(names: readonly string[]): string[] {
  const taken = new Set<string>();
  const isFree = (name: string) => !taken.has(name.toLowerCase());
  return names.map((name) => {
    const own =
      name
        .normalize('NFC')
        .replace(HIDDEN, '')
        .replace(FORBIDDEN, '-')
        .replace(/^\s+|[\s.]+$/g, '') || 'file';
    let free = own;
    const dot = own.lastIndexOf('.');
    const [base, ending] = dot > 0 ? [own.slice(0, dot), own.slice(dot)] : [own, ''];
    for (let number = 2; !isFree(free); number++) free = `${base} (${String(number)})${ending}`;
    taken.add(free.toLowerCase());
    return free;
  });
}
