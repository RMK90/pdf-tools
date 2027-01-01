import type { OutlineEntry, PageGoal } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { copyText } from '../copy-text.ts';
import { Icon, type IconName } from '../icon.tsx';
import { useLanguage } from '../text.tsx';
import type { Hits } from './find-all.ts';

/** What lies over the pages while people look for something (docs/tools/edit-pdf-reader.md). */

type Says = (name: string, values?: Readonly<Record<string, string | number>>) => string;

interface PanelProps {
  readonly name: 'search' | 'contents' | 'address' | 'comments';
  readonly label: string;
  readonly onClose: () => void;
  readonly children: ComponentChildren;
}

export function Panel({ name, label, onClose, children }: PanelProps) {
  const { t } = useLanguage();
  return (
    <div
      class="reader-panel"
      data-panel={name}
      role="group"
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      {children}
      <button
        type="button"
        class="icon-button reader-close"
        data-reader="close"
        aria-label={t('viewer.close')}
        onClick={onClose}
      >
        <Icon name="remove" />
      </button>
    </div>
  );
}

interface SearchProps {
  readonly says: Says;
  readonly query: string;
  readonly hits: Hits | undefined;
  /** Which one people are at, from 1, and how many there are. */
  readonly number: { readonly at: number; readonly count: number };
  readonly onQuery: (query: string) => void;
  readonly onStep: (by: 1 | -1) => void;
  readonly onClose: () => void;
}

export function SearchPanel({ says, query, hits, number, onQuery, onStep, onClose }: SearchProps) {
  const { count } = number;
  const input = useRef<HTMLInputElement>(null);
  // At once, for people who type as soon as they pressed the keys.
  useLayoutEffect(() => {
    input.current?.focus({ preventScroll: true });
    input.current?.select();
  }, []);
  const said = () => {
    if (query.trim() === '' || hits === undefined) return '';
    if (count > 0) return says('readerFound', number);
    if (!hits.isDone) return says('readerSearching');
    return says(hits.hasText ? 'readerNone' : 'readerNoText');
  };
  const step = (by: 1 | -1, icon: IconName, label: string) => (
    <button
      type="button"
      class="icon-button"
      data-reader={by > 0 ? 'next' : 'previous'}
      aria-label={label}
      title={label}
      aria-disabled={count === 0}
      onClick={() => {
        onStep(by);
      }}
    >
      <Icon name={icon} />
    </button>
  );
  return (
    <Panel name="search" label={says('readerSearch')} onClose={onClose}>
      <input
        ref={input}
        type="search"
        class="text-input"
        aria-label={says('readerSearchFor')}
        placeholder={says('readerSearchFor')}
        // As people type it, in either direction.
        dir="auto"
        autocomplete="off"
        spellcheck={false}
        enterkeyhint="search"
        maxLength={200}
        value={query}
        onInput={({ currentTarget: { value } }) => {
          onQuery(value);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.isComposing) return;
          event.preventDefault();
          onStep(event.shiftKey ? -1 : 1);
        }}
      />
      {step(-1, 'up', says('readerPrevious'))}
      {step(1, 'down', says('readerNext'))}
      <p role="status" class="reader-said">
        {said()}
      </p>
    </Panel>
  );
}

interface ContentsProps {
  readonly says: Says;
  readonly outline: () => Promise<readonly OutlineEntry[] | undefined>;
  /** Where a page stands now, from 0. Below 0 if it was deleted. */
  readonly positionOf: (page: number) => number;
  readonly onGo: (to: PageGoal) => void;
  readonly onClose: () => void;
}

/** The bookmarks of the file. They are read when people ask for them. */
export function ContentsPanel({ says, outline, positionOf, onGo, onClose }: ContentsProps) {
  const [entries, setEntries] = useState<readonly OutlineEntry[]>();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let isCurrent = true;
    void outline().then((found) => {
      if (isCurrent) setEntries(found ?? []);
    });
    return () => {
      isCurrent = false;
    };
  }, []);
  useEffect(() => {
    // The first one, or else the button that closes.
    if (entries === undefined) return;
    const panel = root.current?.closest('.reader-panel');
    panel?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }, [entries]);
  return (
    <Panel name="contents" label={says('readerContents')} onClose={onClose}>
      <div ref={root} class="reader-contents">
        {entries?.length === 0 && <p>{says('readerNoContents')}</p>}
        {entries !== undefined && entries.length > 0 && (
          <ul>
            {entries.map(({ title, level, to }, at) => {
              const position = to === undefined ? -1 : positionOf(to.page);
              const indent = { paddingInlineStart: `${String(0.5 + Math.min(level, 6))}rem` };
              return (
                <li key={at}>
                  {to === undefined || position < 0 ? (
                    <span style={indent}>
                      <bdi>{title}</bdi>
                    </span>
                  ) : (
                    <button
                      type="button"
                      style={indent}
                      onClick={() => {
                        onGo(to);
                      }}
                    >
                      <bdi>{title}</bdi>
                      <span class="reader-page">{position + 1}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}

interface AddressProps {
  readonly says: Says;
  readonly address: string;
  readonly onClose: () => void;
}

/** The frame may open no other page, so people get the address to copy. */
export function AddressPanel({ says, address, onClose }: AddressProps) {
  const { t } = useLanguage();
  const id = useId();
  const shown = useRef<HTMLParagraphElement>(null);
  const copy = useRef<HTMLButtonElement>(null);
  const [said, setSaid] = useState('');
  useEffect(() => {
    setSaid('');
    copy.current?.focus({ preventScroll: true });
  }, [address]);
  return (
    <Panel name="address" label={says('readerLink')} onClose={onClose}>
      <p id={id}>{says('readerAddressHow')}</p>
      <p ref={shown} class="reader-address" dir="ltr">
        {address}
      </p>
      <button
        ref={copy}
        type="button"
        class="button"
        data-kind="plain"
        data-reader="copy"
        aria-describedby={id}
        onClick={() => {
          const isDone = shown.current !== null && copyText(address, shown.current);
          setSaid(t(isDone ? 'text.copied' : 'inspect.notCopied'));
        }}
      >
        {says('readerCopy')}
      </button>
      <span role="status">{said}</span>
    </Panel>
  );
}

export interface MenuItem {
  readonly name: string;
  readonly icon: IconName;
  readonly label: string;
  readonly isOn?: boolean;
  readonly act: () => void;
}

/** What is needed now and then, behind one button, so that the line stays short. */
export function ViewMenu({
  label,
  items,
}: {
  readonly label: string;
  readonly items: readonly MenuItem[];
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    if (!isOpen) return undefined;
    const close = ({ target }: Event) => {
      if (root.current?.contains(target as Node) !== true) setIsOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
    };
  }, [isOpen]);
  return (
    <div
      class="help view-menu"
      ref={root}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !isOpen) return;
        event.preventDefault();
        setIsOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        class="icon-button"
        data-reader="view"
        aria-label={label}
        title={label}
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
      >
        <Icon name="view" />
      </button>
      <div id={id} class="help-text" hidden={!isOpen}>
        {items.map(({ name, icon, label: text, isOn, act }) => (
          <button
            key={name}
            type="button"
            data-reader={name}
            aria-pressed={isOn}
            onClick={() => {
              setIsOpen(false);
              act();
            }}
          >
            <Icon name={icon} />
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
