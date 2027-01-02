import type { ComponentChildren, RefObject } from 'preact';
import { MenuButton, type MenuItem } from './parts/index.ts';
import { FloatingBar } from './parts/floating-bar.tsx';
import type { PartIconName } from './parts/icon.tsx';
import type { ObjectBar } from './editor/contract.ts';
import { useMedia } from './media.ts';
import { useLanguage } from './text.tsx';

/** In pixels: free between the handles of a thing and its bar, and half a handle, which stands out of the thing. */
const [GAP, KNOB, LARGE_KNOB] = [12, 6, 11];

/** The line around what is chosen. It moves with the hand. */
const frameIn = (root: RefObject<HTMLElement | null>) =>
  root.current?.querySelector<HTMLElement>(
    '.placed-frame, .redact-layer > .placed[data-selected=true]',
  ) ?? undefined;

/** How far the bar stands from the thing, so that it covers no handle. Handles are larger for fingers. */
export const useBarGap = (): number => GAP + (useMedia('(pointer: coarse)') ? LARGE_KNOB : KNOB);

interface Props {
  /** Undefined while nothing is chosen. */
  readonly bar: ObjectBar | undefined;
  /** Holds the stage. */
  readonly root: RefObject<HTMLElement | null>;
  /** The thing is moved or resized. */
  readonly isHeld: boolean;
}

/**
 * What can be done with the chosen thing, in a bar beside it. For a tool with a page of its own: in the editor the
 * frame does this. It stands in what scrolls, beside the page (docs/tools/signing.md, "Handling").
 */
export function ObjectTools({ bar, root, isHeld }: Props): ComponentChildren {
  const { t } = useLanguage();
  const gap = useBarGap();
  const within = {
    get current() {
      return root.current?.querySelector<HTMLElement>('.stage-scroller') ?? null;
    },
  };
  if (bar === undefined) return null;
  return (
    <FloatingBar
      label={bar.label}
      at={() => frameIn(root)?.getBoundingClientRect()}
      within={within}
      lead={bar.lead}
      actions={bar.actions}
      moreLabel={t('thing.more')}
      isHidden={isHeld}
      gap={gap}
      onLeave={() => {
        root.current
          ?.querySelector<HTMLElement>('.placed-item[aria-pressed="true"]')
          ?.focus({ preventScroll: true });
      }}
    />
  );
}

/** The same as plain buttons, for the frame of the editor as it is until it draws the bar itself. */
export const toolsOf = (bar: ObjectBar | undefined): ComponentChildren =>
  bar !== undefined && (
    <>
      {bar.lead}
      {bar.actions.map(({ id, label, isPressed, onPress }) => (
        <button
          key={id}
          type="button"
          class="button"
          data-kind="plain"
          data-item={id}
          aria-pressed={isPressed}
          onClick={onPress}
        >
          {label}
        </button>
      ))}
    </>
  );

interface PickProps<Value extends string> {
  readonly label: string;
  readonly icon: PartIconName;
  readonly name: string;
  readonly choices: readonly { readonly value: Value; readonly label: string }[];
  readonly value: Value;
  readonly onChange: (value: Value) => void;
}

/** One of several, behind one button of a bar: the thickness of a line, a fill. */
export function PickButton<Value extends string>({
  label,
  icon,
  name,
  choices,
  value,
  onChange,
}: PickProps<Value>) {
  const items: readonly MenuItem[] = choices.map((one) => ({
    ...{ id: one.value, label: one.label, isChecked: one.value === value },
    onSelect: () => {
      onChange(one.value);
    },
  }));
  return <MenuButton icon={icon} label={label} items={items} data-pick={name} />;
}
