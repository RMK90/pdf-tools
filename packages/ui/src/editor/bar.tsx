import type { ComponentChildren } from 'preact';
import { useId, useRef } from 'preact/hooks';
import { Icon } from '../icon.tsx';
import { useIsBeside } from '../media.ts';

interface Props<Name extends string> {
  readonly label: string;
  readonly tabs: readonly { readonly name: Name; readonly label: string }[];
  readonly open: Name;
  readonly onOpen: (name: Name) => void;
  /** On a phone the options lie over the page, and only when they are asked for. */
  readonly isUp: boolean;
  readonly onUp: (isUp: boolean) => void;
  readonly closeLabel: string;
  /** What is chosen in a tab, for those whose options are one line until they are asked for. */
  readonly chosenIn: (name: Name) => string | undefined;
  /** In pixels: the strip is at least as high, so that the page below it stays where it is. */
  readonly leastHeight: number | undefined;
  /** The options of the open tab. */
  readonly children: ComponentChildren;
}

/** What can be done, one kind at a time, and the options of the open kind in a strip below. */
export function EditorBar<Name extends string>({
  label,
  tabs,
  open,
  onOpen,
  isUp,
  onUp,
  closeLabel,
  chosenIn,
  leastHeight,
  children,
}: Props<Name>) {
  const id = useId();
  const isBeside = useIsBeside();
  const list = useRef<HTMLDivElement>(null);
  const isShown = isBeside || isUp;
  const chosen = chosenIn(open);
  const focusTab = (name: Name) =>
    list.current?.querySelector<HTMLElement>(`[data-tab="${name}"]`)?.focus();
  const onKeyDown = (event: KeyboardEvent) => {
    const at = tabs.findIndex(({ name }) => name === open);
    const isRtl = getComputedStyle(event.currentTarget as Element).direction === 'rtl';
    const by = { ArrowRight: isRtl ? -1 : 1, ArrowLeft: isRtl ? 1 : -1 }[event.key];
    const next =
      event.key === 'Home'
        ? tabs[0]
        : event.key === 'End'
          ? tabs.at(-1)
          : by === undefined
            ? undefined
            : tabs[(at + by + tabs.length) % tabs.length];
    if (next === undefined) return;
    event.preventDefault();
    onOpen(next.name);
    focusTab(next.name);
  };
  const close = () => {
    onUp(false);
    focusTab(open);
  };
  return (
    <>
      <div ref={list} class="editor-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map(({ name, label: text }) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`${id}-${name}`}
            data-tab={name}
            tabIndex={name === open ? 0 : -1}
            aria-selected={name === open}
            aria-controls={isShown ? `${id}-options` : undefined}
            aria-expanded={isBeside ? undefined : name === open && isUp}
            onClick={() => {
              onUp(name === open ? !isUp : chosenIn(name) === undefined);
              onOpen(name);
            }}
          >
            {text}
          </button>
        ))}
      </div>
      {/* It stays while they are open: if it came with the first stroke, the page would move under it. */}
      {!isBeside && chosen !== undefined && (
        <button
          type="button"
          class="editor-brief"
          data-brief=""
          aria-expanded={isUp}
          onClick={() => {
            onUp(!isUp);
            focusTab(open);
          }}
        >
          {chosen}
          <Icon name="down" />
        </button>
      )}
      {isShown && (
        <div
          id={`${id}-options`}
          class="editor-strip"
          style={
            isBeside && leastHeight !== undefined
              ? { minBlockSize: `${String(leastHeight)}px` }
              : {}
          }
          role="tabpanel"
          aria-labelledby={`${id}-${open}`}
          onKeyDown={(event) => {
            if (isBeside || event.key !== 'Escape') return;
            event.preventDefault();
            close();
          }}
        >
          {!isBeside && (
            <button
              type="button"
              class="icon-button editor-close"
              data-close=""
              aria-label={closeLabel}
              onClick={close}
            >
              <Icon name="remove" />
            </button>
          )}
          {children}
        </div>
      )}
    </>
  );
}
