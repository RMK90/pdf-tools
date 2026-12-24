import { expect, type Page } from '@playwright/test';

/** Latin values in an Arabic legal page read in their own direction, and leave the sentence in its own. */
export async function expectValuesInPlace(page: Page, values: readonly string[]): Promise<void> {
  // Every sentence on one line: a line break would part a value from what is around it.
  await page.addStyleTag({ content: 'main :is(p, li) { white-space: nowrap }' });
  // Where the last sign before each value, the value and the first sign after it are drawn.
  const placed = await page
    .locator('main :is(p, li) > :is(bdi, a:not(:has(bdi)))')
    .evaluateAll((values) => {
      const box = (node: Node, at: number) => {
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + 1);
        return range.getBoundingClientRect();
      };
      const middle = ({ left, right }: DOMRect) => (left + right) / 2;
      return values.map((value) => {
        const inside = value.firstChild;
        const [before, after] = [value.previousSibling, value.nextSibling];
        if (!(inside instanceof Text) || !(before instanceof Text) || !(after instanceof Text))
          throw new Error(`"${value.textContent}" does not stand in a sentence`);
        const text = value.textContent;
        const latin = /^[\x20-\x7e]+$/.test(text);
        const first = box(inside, 0);
        const last = box(inside, text.length - 1);
        const previous = box(before, before.data.trimEnd().length - 1);
        const next = box(after, after.data.length - after.data.trimStart().length);
        return {
          text,
          inside: latin ? middle(first) < middle(last) : middle(first) > middle(last),
          before: Math.min(middle(previous) - middle(first), middle(previous) - middle(last)) > 0,
          after: Math.max(middle(next) - middle(first), middle(next) - middle(last)) < 0,
        };
      });
    });
  for (const value of values) {
    const same = placed.filter(({ text }) => text === value);
    expect(same.length, value).toBeGreaterThan(0);
    for (const { inside, before, after } of same)
      expect({ inside, before, after }, value).toEqual({ inside: true, before: true, after: true });
  }
}
