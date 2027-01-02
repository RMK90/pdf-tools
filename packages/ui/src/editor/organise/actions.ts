import type { PartIconName } from '../../parts/icon.tsx';
import type { MenuItem } from '../../parts/menu.tsx';
import type { Says } from '../contract.ts';

/** What can be done with the chosen pages, in the order of the bar. */
export const pageActions = ['rotate', 'duplicate', 'extract', 'crop', 'delete'] as const;
export type PageAction = (typeof pageActions)[number];

export const ACTION_ICONS: Record<PageAction, PartIconName> = {
  rotate: 'rotate',
  duplicate: 'copy',
  extract: 'extract',
  crop: 'crop',
  delete: 'delete',
};

/** "extractShort" stands below an icon on a phone. */
export const ACTION_LABELS: Record<PageAction, string> = {
  rotate: 'organiseRotate',
  duplicate: 'organiseDuplicate',
  extract: 'addSaveNow',
  crop: 'cropPages',
  delete: 'organiseDelete',
};
export const SHORT_LABELS: Record<PageAction, string> = {
  ...ACTION_LABELS,
  extract: 'organiseExtract',
};

const KEYS: Partial<Record<PageAction, string>> = { rotate: 'R', duplicate: 'Ctrl+D' };

/** The same as a menu: for the right mouse button on a small page, and where a bar has no room. */
export const actionItems = (
  says: Says,
  onAct: (action: PageAction) => void,
  which: readonly PageAction[] = pageActions,
): MenuItem[] =>
  which.map((id) => ({
    id,
    label: says(ACTION_LABELS[id]),
    icon: ACTION_ICONS[id],
    keys: KEYS[id],
    kind: id === 'delete' ? 'danger' : undefined,
    startsGroup: id === 'delete',
    onSelect: () => {
      onAct(id);
    },
  }));
