import type { SizeUnit } from '../sizes.ts';

/**
 * A size in every form that a page needs. The interface writes the unit in full (D-048), and people who
 * search type it in short or in two words. Pages use both (D-076).
 */
export function sizeTexts(amount: number, unit: SizeUnit) {
  const number = String(amount);
  const [full, typed] = unit === 'KB' ? ['كيلوبايت', 'كيلو بايت'] : ['ميجابايت', 'ميجا'];
  return { ar: `${number} ${full}`, typed: `${number} ${typed}` };
}
