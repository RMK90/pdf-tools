import { useEffect } from 'preact/hooks';

const BAR = '.stage-scroller .part-floating-bar';
const STOPS = 'button, input, select, textarea, [tabindex]';

/**
 * With the keyboard, the bar of the chosen thing comes right after that thing, and the next thing after the bar. In the
 * document the bar stands after all pages, and on the way there every other thing would be chosen in turn.
 */
export function tabToBar(event: KeyboardEvent): void {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  const area = event.currentTarget as HTMLElement;
  const target = event.target as HTMLElement;
  const things = Array.from(area.querySelectorAll<HTMLElement>('.stage .placed-item'));
  const at = things.findIndex((thing) => thing.getAttribute('aria-pressed') === 'true');
  const bar = area.querySelector<HTMLElement>(BAR);
  const stops = Array.from(bar?.querySelectorAll<HTMLElement>(STOPS) ?? []).filter(
    (one) => one.tabIndex >= 0 && one.checkVisibility(),
  );
  if (at === -1 || stops.length === 0) return;
  const isInBar = bar?.contains(target) === true;
  const to =
    !isInBar && target === things[at] && !event.shiftKey
      ? stops[0]
      : isInBar && event.shiftKey && target === stops[0]
        ? things[at]
        : isInBar && !event.shiftKey && target === stops.at(-1)
          ? things[at + 1]
          : undefined;
  if (to === undefined) return;
  event.preventDefault();
  to.focus({ preventScroll: !isInBar });
}

/**
 * A text field that has closed leaves a caret on the page, unseen, and Firefox begins there when Tab comes back into the
 * frame: nobody got to the bars at the top any more. Without it, Tab begins at the top, as in other browsers.
 */
export function useTabFromTop(): void {
  useEffect(() => {
    const onLeave = () => {
      const selection = getSelection();
      if (document.activeElement === document.body && selection?.isCollapsed === true) {
        selection.removeAllRanges();
      }
    };
    window.addEventListener('blur', onLeave);
    return () => {
      window.removeEventListener('blur', onLeave);
    };
  }, []);
}
