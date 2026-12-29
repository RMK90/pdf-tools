/**
 * The letters of one word in the order in which they stand on the page from the left. Readers of PDF
 * files expect Arabic text so, and turn it round. A number or a Latin word stands as it is written.
 */
const FROM_LEFT = /[\p{Script=Latin}0-9٠-٩۰-۹]+(?:[.,:/@_+٫٬-]+[\p{Script=Latin}0-9٠-٩۰-۹]+)*/gu;
const FROM_RIGHT = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;

export function asSeen(word: string): string {
  const letters = word.replaceAll(FROM_LEFT, '');
  if (!FROM_RIGHT.test(letters)) return word;
  const turned = Array.from(word).reverse().join('');
  return turned.replaceAll(FROM_LEFT, (run) => Array.from(run).reverse().join(''));
}
