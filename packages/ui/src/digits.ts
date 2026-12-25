export type Digits = 'western' | 'arabic';

export const inDigits = (text: string, digits: Digits): string =>
  digits === 'western'
    ? text
    : text.replace(/\d/g, (digit) => String.fromCharCode(0x0660 + Number(digit)));
