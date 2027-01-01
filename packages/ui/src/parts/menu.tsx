import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { IconButton, type IconButtonProps } from './button.tsx';
import type { Place } from './common.ts';
import { PartIcon, type PartIconName } from './icon.tsx';
import { placeBeside, type Rect } from './place.ts';
import { isRtl, useSurface, useTopLayer } from './surface.ts';

export interface MenuItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: PartIconName | undefined;
  /** The keys that do the same, as they are shown: "Ctrl+D". */
  readonly keys?: string | undefined;
  readonly isOff?: boolean | undefined;
  /** For one that is on or off, or one of several. */
  readonly isChecked?: boolean | undefined;
  readonly kind?: 'danger' | undefined;
  /** A line above it. */
  readonly startsGroup?: boolean | undefined;
  readonly onSelect: () => void;
}

interface Props {
  /** What the menu is for, for screen readers. */
  readonly label: string;
  readonly items: readonly MenuItem[];
  readonly onClose: () => void;
  /** The button it belongs to. A press on that closes it as well. */
  readonly by?: Place | undefined;
  /** Or a point of the window: where the right mouse button was pressed. */
  readonly at?: { readonly x: number; readonly y: number } | undefined;
  readonly align?: 'start' | 'end' | undefined;
  /** Which item has the focus at first. */
  readonly first?: 'first' | 'last' | undefined;
}

/** In ms: letters that follow within it are one word to look for. */
const WORD = 600;
export const windowRoom = (): Rect => ({
  left: 0,
  top: 0,
  right: document.documentElement.clientWidth,
  bottom: window.innerHeight,
});

/** Opens from a button or at a point. Arrow keys, Home, End, first letters, Enter and Escape. */
export function Menu({ label, items, onClose, by, at, align = 'start', first = 'first' }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', when: 0 });
  const buttons = () =>
    Array.from(list.current?.querySelectorAll<HTMLButtonElement>('[data-item]') ?? []);
  useTopLayer(list);
  useLayoutEffect(() => {
    const own = list.current;
    if (own === null) return undefined;
    const put = () => {
      const button = by?.current?.getBoundingClientRect();
      const box = at === undefined ? button : { left: at.x, right: at.x, top: at.y, bottom: at.y };
      if (box === undefined) return;
      const { left, top } = placeBeside(
        box,
        { width: own.offsetWidth, height: own.offsetHeight },
        windowRoom(),
        { gap: at === undefined ? 6 : 2, edge: 8, side: 'below', align, isRtl: isRtl(own) },
      );
      own.style.translate = `${String(Math.round(left))}px ${String(Math.round(top))}px`;
    };
    put();
    window.addEventListener('resize', put);
    return () => {
      window.removeEventListener('resize', put);
    };
  }, []);
  useSurface({
    surface: list,
    by,
    onClose,
    first: () => (first === 'first' ? buttons()[0] : buttons().at(-1)),
  });
  const onKeyDown = (event: KeyboardEvent) => {
    const all = buttons();
    const now = all.indexOf(document.activeElement as HTMLButtonElement);
    const go = (to: number) => {
      event.preventDefault();
      event.stopPropagation();
      all[(to + all.length) % all.length]?.focus();
    };
    if (event.key === 'ArrowDown') go(now + 1);
    else if (event.key === 'ArrowUp') go(now === -1 ? -1 : now - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(-1);
    else if (event.key === 'Tab') {
      event.preventDefault();
      onClose();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const { text, when } = typed.current;
      const isOn = event.timeStamp - when < WORD && text !== '';
      // A space chooses, but inside of a word it is a letter.
      if (event.key === ' ' && !isOn) return;
      const word = (isOn ? text : '') + event.key.toLocaleLowerCase();
      typed.current = { text: word, when: event.timeStamp };
      // The same letter again goes on to the next one that begins with it.
      const isSame = Array.from(word).every((letter) => letter === word[0]);
      const wanted = isSame ? (word[0] ?? '') : word;
      const from = isSame ? now + 1 : Math.max(now, 0);
      const found = items.findIndex((_, step) =>
        items[(from + step) % items.length]?.label.toLocaleLowerCase().startsWith(wanted),
      );
      event.preventDefault();
      event.stopPropagation();
      if (found !== -1) go((from + found) % items.length);
    }
  };
  return (
    <div
      ref={list}
      class="part-menu"
      role="menu"
      aria-label={label}
      aria-orientation="vertical"
      tabIndex={-1}
      data-ground="light"
      onKeyDown={onKeyDown}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      {items.map(
        ({ id, label: text, icon, keys, isOff, isChecked, kind, startsGroup, onSelect }) => (
          <button
            key={id}
            type="button"
            role={isChecked === undefined ? 'menuitem' : 'menuitemcheckbox'}
            aria-checked={isChecked}
            aria-disabled={isOff === true || undefined}
            tabIndex={-1}
            data-item={id}
            data-kind={kind}
            data-starts={startsGroup === true || undefined}
            onClick={(event) => {
              event.stopPropagation();
              if (isOff === true) return;
              // First, so that what it does can give the focus to something else.
              onClose();
              onSelect();
            }}
          >
            {icon !== undefined ? <PartIcon name={icon} /> : <span class="part-icon" />}
            <span class="part-menu-text">{text}</span>
            {keys !== undefined && <kbd>{keys}</kbd>}
            {isChecked === true && <PartIcon name="check" />}
          </button>
        ),
      )}
    </div>
  );
}

interface MenuButtonProps extends Omit<
  IconButtonProps,
  'onPress' | 'place' | 'isPressed' | 'isBusy' | 'count'
> {
  readonly items: readonly MenuItem[];
  readonly align?: 'start' | 'end' | undefined;
  /** Seen instead of the icon alone, such as the name of a file or "100%". An arrow follows it. */
  readonly text?: string | undefined;
}

/** A button with its menu. Arrow down opens it at the first item, arrow up at the last. */
export function MenuButton({ items, align, text, ...button }: MenuButtonProps) {
  const place = useRef<HTMLButtonElement>(null);
  const [first, setFirst] = useState<'first' | 'last'>();
  const isOpen = first !== undefined;
  const press = () => {
    setFirst(isOpen ? undefined : 'first');
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (button.isOff === true || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    if (!(event.target instanceof Node) || place.current?.contains(event.target) !== true) return;
    event.preventDefault();
    event.stopPropagation();
    setFirst(event.key === 'ArrowDown' ? 'first' : 'last');
  };
  const { icon, label, on, isOff, ...rest } = button;
  return (
    <span class="part-menu-place" data-ground={on} onKeyDown={onKeyDown}>
      {text === undefined ? (
        <IconButton
          {...button}
          place={place}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          onPress={press}
        />
      ) : (
        <button
          title={label}
          {...rest}
          ref={place}
          type="button"
          class="part-text-button"
          aria-label={`${text}, ${label}`}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-disabled={isOff === true || undefined}
          onClick={() => {
            if (isOff !== true) press();
          }}
        >
          <bdi class="part-text-button-text">{text}</bdi>
          <PartIcon name={icon} />
        </button>
      )}
      {first !== undefined && (
        <Menu
          label={label}
          items={items}
          by={place}
          align={align}
          first={first}
          onClose={() => {
            setFirst(undefined);
          }}
        />
      )}
    </span>
  );
}
