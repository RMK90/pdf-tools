import type { ComponentChildren, RefObject } from 'preact';

/**
 * What a part lies on. "light" follows the colour scheme: cards, panels and sheets. "night" is the app bar, and
 * "floating" the bars over a page; both are dark in every scheme. A part without it takes that of the nearest
 * element with `data-ground`, so name it once, on the bar.
 */
export type Ground = 'light' | 'night' | 'floating';

/** Names for tests and styles, and more for screen readers. They go onto the control itself. */
export type Extra = Readonly<
  Record<`data-${string}` | `aria-${string}`, string | number | boolean | undefined>
>;

export type Children = ComponentChildren;
export type Place<T extends HTMLElement = HTMLElement> = RefObject<T | null>;

/**
 * For a control that is off or at work. It keeps the focus, so that a keyboard does not lose its place, and a
 * press does nothing.
 */
export function pressOf(
  onPress: ((event: MouseEvent) => void) | undefined,
  isStill: boolean,
): (event: MouseEvent) => void {
  return (event) => {
    if (isStill) {
      event.preventDefault();
      event.stopPropagation();
    } else onPress?.(event);
  };
}
