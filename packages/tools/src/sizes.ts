/** A size in an Arabic address, with its unit in the form that people type (D-076). */
export const sizeSlug = (amount: number, unit: 'kb' | 'mb'): string =>
  `${String(amount)}-${unit === 'kb' ? 'كيلو-بايت' : 'ميجا'}`;
