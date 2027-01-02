import type { RefObject } from 'preact';
import { FloatingBar, Menu, type MenuItem } from '../../parts/index.ts';
import type { ObjectBar, Says } from '../contract.ts';

interface Props {
  readonly says: Says;
  readonly bar: ObjectBar;
  /** The key of the chosen thing. */
  readonly of: number;
  readonly root: RefObject<HTMLElement | null>;
  /** While the thing is dragged or held by two fingers. */
  readonly isHeld: boolean;
}

/** The element of a thing on the open page. */
export const placedIn = (root: HTMLElement | null, key: number): HTMLElement | null =>
  root?.querySelector<HTMLElement>(`.stage [data-placed="${String(key)}"]`) ?? null;

/** What can be done with the chosen thing, beside it. */
export function ThingBar({ says, bar, of, root, isHeld }: Props) {
  const scroller = {
    get current() {
      return root.current?.querySelector<HTMLElement>('.stage-scroller') ?? null;
    },
  };
  return (
    <FloatingBar
      label={bar.label}
      at={() => placedIn(root.current, of)?.getBoundingClientRect()}
      within={scroller}
      lead={bar.lead}
      actions={bar.actions}
      moreLabel={says('more')}
      isHidden={isHeld}
      onLeave={() => {
        placedIn(root.current, of)?.focus({ preventScroll: true });
      }}
    />
  );
}

/** The same actions, where the right mouse button was pressed. */
export function ThingMenu({
  says,
  bar,
  at,
  onClose,
}: {
  readonly says: Says;
  readonly bar: ObjectBar;
  readonly at: { readonly x: number; readonly y: number };
  readonly onClose: () => void;
}) {
  const keys: Readonly<Record<string, string>> = { duplicate: 'Ctrl+D', delete: 'Delete' };
  const items = bar.actions.map(
    ({ id, label, icon, isOff, isPressed, startsGroup, onPress }): MenuItem => ({
      ...{ id, label, icon, isOff, isChecked: isPressed, startsGroup, onSelect: onPress },
      ...(keys[id] === undefined ? {} : { keys: keys[id] }),
      ...(id === 'delete' ? { kind: 'danger' as const } : {}),
    }),
  );
  return <Menu label={says('thingMenu', { name: bar.label })} {...{ items, at, onClose }} />;
}
