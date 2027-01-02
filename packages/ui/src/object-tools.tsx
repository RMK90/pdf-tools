import type { ComponentChildren, RefObject } from 'preact';
import { MenuButton, useIsPhone, type MenuItem } from './parts/index.ts';
import { FloatingBar } from './parts/floating-bar.tsx';
import type { PartIconName } from './parts/icon.tsx';
import type { Rect } from './parts/place.ts';
import type { ObjectBar } from './editor/contract.ts';
import { useLanguage } from './text.tsx';

/**
 * The chosen thing with all that stands out of it: the frame of something small lies further out than the thing, and
 * half of each handle still further. So the bar covers none of them.
 */
function placeIn(root: RefObject<HTMLElement | null>): Rect | undefined {
  const frame = root.current?.querySelector(
    '.placed-frame, .redact-layer > .placed[data-selected=true]',
  );
  if (!frame) return undefined;
  const all = [frame, ...frame.querySelectorAll('.placed-knob, .knob')].map((one) =>
    one.getBoundingClientRect(),
  );
  return {
    left: Math.min(...all.map(({ left }) => left)),
    top: Math.min(...all.map(({ top }) => top)),
    right: Math.max(...all.map(({ right }) => right)),
    bottom: Math.max(...all.map(({ bottom }) => bottom)),
  };
}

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
  const isPhone = useIsPhone();
  const within = {
    get current() {
      return root.current?.querySelector<HTMLElement>('.stage-scroller') ?? null;
    },
  };
  if (bar === undefined) return null;
  return (
    <FloatingBar
      label={bar.label}
      at={() => placeIn(root)}
      within={within}
      // Beside the page of a desktop stand the options, which it would cover.
      isWide={isPhone}
      lead={bar.lead}
      actions={bar.actions}
      moreLabel={t('thing.more')}
      isHidden={isHeld}
      onLeave={() => {
        root.current
          ?.querySelector<HTMLElement>('.placed-item[aria-pressed="true"]')
          ?.focus({ preventScroll: true });
      }}
    />
  );
}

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
