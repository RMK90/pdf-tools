import type { Children, Extra, Ground, Place } from './common.ts';
import { pressOf } from './common.ts';
import { PartIcon, type PartIconName } from './icon.tsx';
import { Menu, type MenuItem } from './menu.tsx';
import { useRef, useState } from 'preact/hooks';

export interface ButtonProps extends Extra {
  /** One "primary" in a view: what most people came for. "plain" has no edge. */
  readonly kind?: 'primary' | 'secondary' | 'plain' | 'danger' | undefined;
  readonly on?: Ground | undefined;
  readonly icon?: PartIconName | undefined;
  readonly children: Children;
  readonly onPress: (event: MouseEvent) => void;
  /** It can't be used now. It keeps the focus and its name. */
  readonly isOff?: boolean | undefined;
  /** At work: it turns, and a press does nothing. */
  readonly isBusy?: boolean | undefined;
  /** As wide as what it is in. */
  readonly isWide?: boolean | undefined;
  /** The one main button of a sheet: 52 px. */
  readonly isLarge?: boolean | undefined;
  /** In a bar: 40 px to see, and 44 to press. */
  readonly isSlim?: boolean | undefined;
  /** For one that stays down, such as bold. */
  readonly isPressed?: boolean | undefined;
  readonly id?: string | undefined;
  readonly place?: Place<HTMLButtonElement> | undefined;
}

export function Button({
  kind = 'secondary',
  on,
  icon,
  children,
  onPress,
  isOff = false,
  isBusy = false,
  isWide,
  isLarge,
  isSlim,
  isPressed,
  place,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      ref={place ?? null}
      type="button"
      class="part-button"
      data-kind={kind}
      data-ground={on}
      data-wide={isWide || undefined}
      data-large={isLarge || undefined}
      data-slim={isSlim || undefined}
      aria-pressed={isPressed}
      aria-disabled={isOff || undefined}
      aria-busy={isBusy || undefined}
      onClick={pressOf(onPress, isOff || isBusy)}
    >
      {isBusy ? (
        <span class="part-turning" aria-hidden="true" />
      ) : (
        icon !== undefined && <PartIcon name={icon} />
      )}
      <span class="part-button-text">{children}</span>
    </button>
  );
}

export interface IconButtonProps extends Extra {
  readonly icon: PartIconName;
  /** Its name, for screen readers and under the pointer. */
  readonly label: string;
  readonly on?: Ground | undefined;
  readonly onPress: (event: MouseEvent) => void;
  readonly isOff?: boolean | undefined;
  readonly isBusy?: boolean | undefined;
  readonly isPressed?: boolean | undefined;
  /** A small number at its corner. The name has to say it too, as in "Comments, 3". Nothing for 0. */
  readonly count?: number | string | undefined;
  readonly id?: string | undefined;
  readonly place?: Place<HTMLButtonElement> | undefined;
}

/** 44 by 44 pixels. */
export function IconButton({
  icon,
  label,
  on,
  onPress,
  isOff = false,
  isBusy = false,
  isPressed,
  count,
  place,
  ...rest
}: IconButtonProps) {
  return (
    <button
      title={label}
      {...rest}
      ref={place ?? null}
      type="button"
      class="part-icon-button"
      data-ground={on}
      aria-label={label}
      aria-pressed={isPressed}
      aria-disabled={isOff || undefined}
      aria-busy={isBusy || undefined}
      onClick={pressOf(onPress, isOff || isBusy)}
    >
      {isBusy ? <span class="part-turning" aria-hidden="true" /> : <PartIcon name={icon} />}
      {count !== undefined && count !== 0 && (
        <span class="part-badge" aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  );
}

export interface SplitButtonProps {
  /** What the main part does, such as "Save". */
  readonly children: Children;
  readonly on?: Ground | undefined;
  readonly icon?: PartIconName | undefined;
  readonly onPress: (event: MouseEvent) => void;
  /** The name of the part with the arrow, such as "Save options". */
  readonly moreLabel: string;
  /** What the arrow opens: a menu. Or open something of your own with `onMore`. */
  readonly items?: readonly MenuItem[] | undefined;
  readonly onMore?: (() => void) | undefined;
  /** With `onMore`: whether what it opens is open. */
  readonly isOpen?: boolean | undefined;
  readonly isOff?: boolean | undefined;
  readonly isBusy?: boolean | undefined;
  readonly isSlim?: boolean | undefined;
  /** The whole of it, for what opens below it. */
  readonly place?: Place<HTMLDivElement> | undefined;
}

/** One thing at once, and a choice behind an arrow. */
export function SplitButton({
  children,
  on,
  icon,
  onPress,
  moreLabel,
  items,
  onMore,
  isOpen = false,
  isOff = false,
  isBusy = false,
  isSlim,
  place,
}: SplitButtonProps) {
  const own = useRef<HTMLDivElement>(null);
  const whole = place ?? own;
  const [isMenu, setIsMenu] = useState(false);
  return (
    <div ref={whole} class="part-split" data-ground={on} data-slim={isSlim || undefined}>
      <Button
        kind="primary"
        icon={icon}
        isOff={isOff}
        isBusy={isBusy}
        isSlim={isSlim}
        data-split="main"
        onPress={onPress}
      >
        {children}
      </Button>
      <button
        type="button"
        class="part-button"
        data-kind="primary"
        data-split="more"
        data-slim={isSlim || undefined}
        aria-label={moreLabel}
        title={moreLabel}
        aria-haspopup={items === undefined ? 'dialog' : 'menu'}
        aria-expanded={items === undefined ? isOpen : isMenu}
        aria-disabled={isOff || isBusy || undefined}
        onClick={pressOf(() => {
          if (items === undefined) onMore?.();
          else setIsMenu(!isMenu);
        }, isOff || isBusy)}
      >
        <PartIcon name="open" />
      </button>
      {isMenu && items !== undefined && (
        <Menu
          label={moreLabel}
          items={items}
          by={whole}
          align="end"
          onClose={() => {
            setIsMenu(false);
          }}
        />
      )}
    </div>
  );
}
