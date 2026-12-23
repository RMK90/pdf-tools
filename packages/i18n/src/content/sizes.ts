/** Sizes in the texts of the exact-need pages. */
export type SizeUnit = 'KB' | 'MB';

/**
 * A size in every form that a page needs. In Arabic, the interface writes the unit in full (D-048),
 * and people who search type it in short or in two words. Pages use both (D-076).
 */
export function sizeTexts(amount: number, unit: SizeUnit) {
  const number = String(amount);
  const [full, typed] = unit === 'KB' ? ['كيلوبايت', 'كيلو بايت'] : ['ميجابايت', 'ميجا'];
  return {
    /** Of the variant in the tool registry. */
    id: `${number}${unit.toLowerCase()}`,
    en: `${number} ${unit}`,
    /** As it is typed in English: "500KB". */
    closed: `${number}${unit}`,
    ar: `${number} ${full}`,
    typed: `${number} ${typed}`,
  };
}
