import { useRef, useState } from 'preact/hooks';
import type { Children, Extra, Ground, Place } from './common.ts';
import { pressOf } from './common.ts';
import { useFold } from './fold.ts';
import { PartIcon, type PartIconName } from './icon.tsx';
import { Menu } from './menu.tsx';
import { useArrowKeys } from './surface.ts';

interface BarProps {
  /** For screen readers. */
  readonly label: string;
  readonly children: Children;
}

/** The top of the editor: 56 px, dark in every colour scheme. `BarSpace` pushes what follows to its end. */
export function AppBar({ label, children }: BarProps) {
  return (
    <header class="part-app-bar" aria-label={label} data-ground="night">
      {children}
    </header>
  );
}

export const BarSpace = () => <span class="part-space" />;
/** A thin line between two groups in a bar. */
export const BarLine = () => <span class="part-line" aria-hidden="true" />;

/**
 * The settings of the tool in use: 44 px over the top of the page on a wide window, and 56 px right above the bottom
 * bar on a phone ("strip"). It lies over the page, which does not move.
 */
export function OptionsBar({
  kind = 'bar',
  label,
  end,
  children,
}: BarProps & {
  readonly kind?: 'bar' | 'strip' | undefined;
  /** Stays at its far end where the rest has no room and is pulled along: "Done". */
  readonly end?: Children;
}) {
  return (
    <div class="part-options" data-kind={kind} data-ground="light" role="group" aria-label={label}>
      <div class="part-options-own">{children}</div>
      {end}
    </div>
  );
}

export interface ToolButtonProps extends Extra {
  readonly icon: PartIconName;
  readonly label: string;
  /** It is the tool in use. */
  readonly isOpen?: boolean | undefined;
  readonly isOff?: boolean | undefined;
  /** In a list of tools it stays undefined. For one that opens something: whether that is open. */
  readonly isExpanded?: boolean | undefined;
  readonly onPress: (event: MouseEvent) => void;
  readonly place?: Place<HTMLButtonElement> | undefined;
}

/** An icon over its name, 76 by 56 pixels. */
export function ToolButton({
  icon,
  label,
  isOpen,
  isOff = false,
  isExpanded,
  onPress,
  place,
  ...rest
}: ToolButtonProps) {
  return (
    <button
      {...rest}
      ref={place ?? null}
      type="button"
      class="part-tool"
      aria-pressed={isOpen}
      aria-expanded={isExpanded}
      aria-disabled={isOff || undefined}
      onClick={pressOf(onPress, isOff)}
    >
      <PartIcon name={icon} />
      <span>{label}</span>
    </button>
  );
}

export interface ToolChoice {
  readonly id: string;
  readonly label: string;
  readonly icon: PartIconName;
  readonly isOff?: boolean | undefined;
  /** A line before it. */
  readonly startsGroup?: boolean | undefined;
}

interface ToolBarProps {
  readonly label: string;
  readonly tools: readonly ToolChoice[];
  readonly open: string | undefined;
  /** Also gets the button, for what opens at it. */
  readonly onOpen: (id: string, button: HTMLElement) => void;
  readonly moreLabel: string;
  /** At its far end: "Organise pages". */
  readonly end?: Children;
}

const MORE_TOOL = 76;

/** All tools in a row, 68 px. Where they have no room, the last ones are behind "More". The open one always shows. */
export function ToolBar({ label, tools, open, onOpen, moreLabel, end }: ToolBarProps) {
  const row = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const [isMore, setIsMore] = useState(false);
  const shown = useFold({
    row,
    keys: tools.map(({ id, label: text }) => `${id} ${text}`),
    kept: tools.map((_, at) => at === 0),
    roomOf: () => row.current?.clientWidth ?? 0,
    more: MORE_TOOL,
  });
  const onKeyDown = useArrowKeys(row);
  const hidden = tools.filter((_, at) => shown[at] === false);
  const isHiddenOpen = hidden.some(({ id }) => id === open);
  return (
    <div class="part-tool-bar" data-ground="light">
      <div ref={row} class="part-tools" role="toolbar" aria-label={label} onKeyDown={onKeyDown}>
        {tools.map(({ id, label: text, icon, isOff, startsGroup }, at) =>
          shown[at] === false ? null : (
            <div key={id} data-fold="" data-starts={startsGroup === true || undefined}>
              <ToolButton
                icon={icon}
                label={text}
                isOpen={id === open}
                isOff={isOff}
                data-tool={id}
                onPress={(event) => {
                  onOpen(id, event.currentTarget as HTMLElement);
                }}
              />
            </div>
          ),
        )}
        {hidden.length > 0 && (
          <div data-fold-more="">
            <ToolButton
              icon="more"
              label={moreLabel}
              isOpen={isHiddenOpen || undefined}
              isExpanded={isMore}
              aria-haspopup="menu"
              data-tool="more"
              place={more}
              onPress={() => {
                setIsMore(!isMore);
              }}
            />
          </div>
        )}
      </div>
      {end !== undefined && <div class="part-tools-end">{end}</div>}
      {isMore && (
        <Menu
          label={moreLabel}
          by={more}
          align="end"
          items={hidden.map(({ id, label: text, icon, isOff }) => ({
            id,
            label: text,
            icon,
            isOff,
            isChecked: id === open ? true : undefined,
            onSelect: () => {
              if (more.current !== null) onOpen(id, more.current);
            },
          }))}
          onClose={() => {
            setIsMore(false);
          }}
        />
      )}
    </div>
  );
}

/** The tools on a phone: 64 px and the edge that the screen leaves free. */
export function BottomBar({ label, children }: BarProps) {
  const bar = useRef<HTMLDivElement>(null);
  const onKeyDown = useArrowKeys(bar);
  return (
    <div
      ref={bar}
      class="part-bottom-bar"
      role="toolbar"
      aria-label={label}
      data-ground="light"
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  );
}

/** One of up to five in the bottom bar. They share its width. */
export function BottomBarItem(props: ToolButtonProps) {
  return <ToolButton {...props} data-wide="" />;
}

interface CountChipProps extends Extra {
  /** What is seen: "1 / 2". */
  readonly children: Children;
  /** What a press does: "Go to a page". It is read out behind what is seen, which has to be part of the name. */
  readonly label?: string | undefined;
  readonly on?: Ground | undefined;
  /** Without it, it only shows something. */
  readonly onPress?: ((event: MouseEvent) => void) | undefined;
}

/** A few signs over the corner of a page. */
export function CountChip({ children, label, on, onPress, ...rest }: CountChipProps) {
  return onPress === undefined ? (
    <span {...rest} class="part-chip" data-ground={on}>
      {children}
    </span>
  ) : (
    <button {...rest} type="button" class="part-chip" data-ground={on} onClick={onPress}>
      {children}
      {label !== undefined && <span class="part-unseen"> {label}</span>}
    </button>
  );
}
