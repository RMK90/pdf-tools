import { Menu, type MenuItem } from '../../parts/index.ts';
import type { ObjectBar, Says } from '../contract.ts';

/** The element of a thing on the open page. */
export const placedIn = (root: HTMLElement | null, key: number): HTMLElement | null =>
  root?.querySelector<HTMLElement>(`.stage [data-placed="${String(key)}"]`) ?? null;

/** What the bar of a thing has, where the right mouse button was pressed. */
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
