/**
 * The rule for names that several files use for different things:
 *
 * - The first file to use a name keeps it.
 * - Later ones become "name_2", "name_3" and so on: the lowest number that gives a name which no
 *   file in the merge uses, and which was not given out before.
 *
 * The result depends only on the files and their order.
 */
export class UniqueNames {
  readonly #used = new Set<string>();
  readonly #reserved: ReadonlySet<string>;

  /** Takes the names of all files, because a new name must not hit one that comes later. */
  constructor(reserved: Iterable<string>) {
    this.#reserved = new Set(reserved);
  }

  /** Names for one file. Within a file, equal names mean the same thing and stay equal. */
  claim(
    names: Iterable<string>,
    withNumber = (name: string, number: number) => `${name}_${String(number)}`,
  ): Map<string, string> {
    const renamed = new Map<string, string>();
    for (const name of new Set(names)) {
      let candidate = name;
      for (let number = 2; this.#isTaken(candidate, name); number++) {
        candidate = withNumber(name, number);
      }
      renamed.set(name, candidate);
    }
    for (const name of renamed.values()) this.#used.add(name);
    return renamed;
  }

  #isTaken(candidate: string, original: string): boolean {
    return this.#used.has(candidate) || (candidate !== original && this.#reserved.has(candidate));
  }
}
