/** The value of a design token, for places that no stylesheet reaches: icons and meta tags. */
export function tokenIn(css: string, name: string, selector = ':root'): string {
  const start = css.indexOf(`${selector} {`);
  const rule = start < 0 ? '' : css.slice(start, css.indexOf('}', start));
  const value = new RegExp(`\\s--${name}: ([^;]+);`).exec(rule)?.[1];
  if (value === undefined) throw new Error(`No token --${name} in ${selector}`);
  return value;
}

/** The background of the top of every page, which is dark in every colour scheme. */
export const topColourIn = (css: string) => tokenIn(css, 'color-background', "[data-zone='top']");

export const markColoursIn = (css: string) =>
  [0, 1, 2, 3].map((at) => tokenIn(css, `mark-${String(at)}`));
