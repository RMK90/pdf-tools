import { useId, useRef } from 'preact/hooks';
import { Button, IconButton } from './button.tsx';
import type { Children } from './common.ts';
import { PartIcon, type PartIconName } from './icon.tsx';
import { isRtl } from './surface.ts';

export interface PanelTab {
  readonly id: string;
  readonly label: string;
  readonly icon: PartIconName;
}

interface Props {
  /** At which side of the page it stands. "start" is 168 px wide, "end" 320. */
  readonly side: 'start' | 'end';
  /** Its name. Seen with `closeLabel`, and read out in any case. */
  readonly title: string;
  /** Behind the title: how many there are. */
  readonly count?: number | string | undefined;
  readonly onClose?: (() => void) | undefined;
  /** With `onClose`: a head with the title and this button. */
  readonly closeLabel?: string | undefined;
  /** Icons at its top, one for each thing it can show. */
  readonly tabs?: readonly PanelTab[] | undefined;
  readonly open?: string | undefined;
  readonly onOpen?: ((id: string) => void) | undefined;
  readonly children: Children;
}

/** Beside the page, as high as the page. What is in it scrolls. */
export function Panel({
  side,
  title,
  count,
  onClose,
  closeLabel,
  tabs,
  open,
  onOpen,
  children,
}: Props) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent) => {
    if (tabs === undefined) return;
    const at = tabs.findIndex((tab) => tab.id === open);
    const onwards = isRtl(event.currentTarget as Element) ? -1 : 1;
    const by = { ArrowRight: onwards, ArrowLeft: -onwards }[event.key];
    const to =
      event.key === 'Home'
        ? tabs[0]
        : event.key === 'End'
          ? tabs.at(-1)
          : by === undefined
            ? undefined
            : tabs[(at + by + tabs.length) % tabs.length];
    if (to === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    onOpen?.(to.id);
    list.current?.querySelector<HTMLElement>(`[data-tab="${to.id}"]`)?.focus();
  };
  const hasTabs = tabs !== undefined && tabs.length > 0;
  return (
    <aside class="part-panel" data-side={side} data-ground="light" aria-label={title}>
      {onClose !== undefined && closeLabel !== undefined && (
        <div class="part-head">
          <h2>
            {title}
            {count !== undefined && <span class="part-head-count">{count}</span>}
          </h2>
          <IconButton icon="close" label={closeLabel} data-close="" onPress={onClose} />
        </div>
      )}
      {hasTabs && (
        <div ref={list} class="part-tabs" role="tablist" aria-label={title} onKeyDown={onKeyDown}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              class="part-tab"
              role="tab"
              id={`${id}-${tab.id}`}
              data-tab={tab.id}
              aria-label={tab.label}
              title={tab.label}
              aria-selected={tab.id === open}
              aria-controls={`${id}-shown`}
              tabIndex={tab.id === open ? 0 : -1}
              onClick={() => {
                onOpen?.(tab.id);
              }}
            >
              <PartIcon name={tab.icon} />
            </button>
          ))}
        </div>
      )}
      <div
        class="part-panel-body"
        {...(hasTabs
          ? {
              id: `${id}-shown`,
              role: 'tabpanel' as const,
              'aria-labelledby': `${id}-${open ?? ''}`,
            }
          : {})}
      >
        {children}
      </div>
    </aside>
  );
}

interface BannerProps {
  readonly icon?: PartIconName | undefined;
  readonly children: Children;
  /** "warning" and "danger" for what went wrong. Then screen readers read it at once. */
  readonly kind?: 'info' | 'warning' | 'danger' | undefined;
  readonly action?:
    | { readonly label: string; readonly icon?: PartIconName; readonly onPress: () => void }
    | undefined;
  readonly closeLabel?: string | undefined;
  readonly onClose?: (() => void) | undefined;
}

/** One sentence across the window, with one thing to do: "This PDF has a form: 6 fields". */
export function Banner({
  icon = 'info',
  children,
  kind = 'info',
  action,
  closeLabel,
  onClose,
}: BannerProps) {
  return (
    <div
      class="part-banner"
      data-kind={kind}
      data-ground="light"
      role={kind === 'info' ? 'status' : 'alert'}
    >
      <PartIcon name={icon} />
      <div class="part-banner-text">{children}</div>
      {action !== undefined && (
        <Button kind="plain" icon={action.icon} data-banner="action" onPress={action.onPress}>
          {action.label}
        </Button>
      )}
      {onClose !== undefined && closeLabel !== undefined && (
        <IconButton icon="close" label={closeLabel} data-close="" onPress={onClose} />
      )}
    </div>
  );
}
