/**
 * Which test files run whole, in E2E_SPECS: "all", "none", or their names. Of the others runs what is marked
 * @cross. "none" has a word of its own, since a value that is missing or empty has to mean everything.
 */
export type Chosen = 'all' | readonly string[];

export const chosenAs = (specs: Chosen): string =>
  specs === 'all' ? 'all' : specs.length === 0 ? 'none' : specs.join(',');

export function readChosen(value: string | undefined): Chosen {
  if (value === undefined || value === '' || value === 'all') return 'all';
  return value === 'none' ? [] : value.split(',');
}

export const isChosen = (chosen: Chosen, file: string, title: string): boolean =>
  chosen === 'all' || chosen.includes(file) || title.includes('@cross');
