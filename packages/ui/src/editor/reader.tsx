import type { LineChange, PageGoal } from '@pdf-tools/pdf-core';
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { letterOf } from '../history-tools.tsx';
import { Icon } from '../icon.tsx';
import type { ToolModel } from '../model.ts';
import type { PagesState } from '../pages.ts';
import { useLanguage } from '../text.tsx';
import { pageOf, seenPage, turnBetween, turnBox } from '../turned.ts';
import { FileSearch, numberOf, stepHit, type Hit, type Hits } from './find-all.ts';
import type { Found } from './page-text.tsx';
import type { Move, PagesHandle } from './pages-view.tsx';
import {
  AddressPanel,
  ContentsPanel,
  SearchPanel,
  ViewMenu,
  type MenuItem,
} from './reader-panels.tsx';
import { PageReads } from './reads.ts';
import { boxesOf, findIn } from './search.ts';
import type { Fit, Size } from './sheet.ts';

/** What makes the editor a reader as well, whichever tab is open (docs/tools/edit-pdf-reader.md). */

type Goal = PageGoal | { readonly address: string };

interface Setup {
  readonly model: ToolModel;
  readonly pages: PagesState;
  /** Lines of the file that say something else now, which is what is found and copied. */
  readonly lines: readonly LineChange[];
  readonly page: number;
  readonly view: RefObject<PagesHandle | null>;
  readonly root: RefObject<HTMLElement | null>;
  readonly size: Size;
  readonly isBeside: boolean;
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
  /** Goes to a page, and leaves what is chosen on this one. */
  readonly onGo: (page: number, share: number) => void;
}

export interface Reader {
  readonly reads: PageReads;
  /** Buttons for the line above the pages. */
  readonly tools: ComponentChildren;
  readonly menu: ComponentChildren;
  /** Lies over the pages. */
  readonly panel: ComponentChildren;
  /** Closes the list of comments, which the marks know. Undefined while it is not open. */
  readonly closeComments: (() => void) | undefined;
  /** What to mark on a page. */
  readonly foundOn: (page: number) => Found | undefined;
  readonly linkName: (to: Goal) => string | undefined;
  readonly onLink: (to: Goal) => void;
}

type Open = 'search' | 'contents' | 'comments' | { readonly address: string };
/** In ms, after the last letter. */
const SEARCH_AFTER = 150;

const isThere = ({ page, at }: Hit, { counts }: Hits) => at < (counts.get(page) ?? 0);

export function useReader({
  model,
  pages,
  lines,
  page,
  view,
  root,
  size,
  isBeside,
  says,
  onGo,
}: Setup): Reader {
  const { t } = useLanguage();
  const order = useMemo(() => pages.items.map((item) => item.page), [pages.items]);
  const [now, setNow] = useState<Hit>();
  const latest = useRef({ page, order, pages, lines });
  latest.current = { page, order, pages, lines };
  const [open, setOpen] = useState<Open>();
  const [reads] = useState(() => new PageReads((at, own) => model.reader.page(at, own)));
  const [file] = useState(
    () => new FileSearch((from) => model.reader.texts(from, latest.current.lines)),
  );
  const [query, setQuery] = useState('');
  /** What was looked for last, and what came of it. */
  const [found, setFound] = useState<{ readonly query: string; readonly hits: Hits }>();
  // Before anything below is drawn, so that nobody gets the old words any more.
  useMemo(() => {
    file.forget(reads.follow(lines));
  }, [reads, file, lines]);
  const total = pages.shapes.length;

  const isSearching = open === 'search';
  const counts = found?.hits.counts;
  /** What was looked for and shown last. The next search is for the same if only words of the file have changed. */
  const lastQuery = useRef<string>(undefined);
  useEffect(() => {
    if (!isSearching || query.trim() === '') {
      setFound(undefined);
      setNow(undefined);
      lastQuery.current = undefined;
      return undefined;
    }
    const control = new AbortController();
    const timer = setTimeout(() => {
      const from = latest.current.page;
      // People stay where they are when they change a line.
      let hasOne = lastQuery.current === query;
      if (!hasOne) setNow(undefined);
      void file.run(query, { from, total }, control.signal, (hits) => {
        setFound({ query, hits });
        if (hits.isDone) setNow((one) => (one && isThere(one, hits) ? one : undefined));
        if (hits.isDone) lastQuery.current = query;
        if (hasOne) return;
        const first = stepHit(latest.current.order, hits.counts, undefined, 1, from);
        hasOne = first !== undefined;
        if (hasOne) lastQuery.current = query;
        setNow(first);
      });
    }, SEARCH_AFTER);
    return () => {
      control.abort();
      clearTimeout(timer);
    };
  }, [isSearching, query, total, file, lines]);

  /** Brings the place that people are at into view, unless it is. */
  useEffect(() => {
    if (now === undefined || found === undefined) return undefined;
    let isCurrent = true;
    void reads.load(now.page).then((read) => {
      const seen = seenPage(latest.current.pages, now.page);
      if (!isCurrent || seen === undefined) return;
      const range = read && findIn(read.written, found.query)[now.at];
      const [box] = read === undefined || range === undefined ? [] : boxesOf(read.words, range);
      if (box === undefined) {
        view.current?.show(now.page);
        return;
      }
      const own = pageOf({}, seen);
      const [x, y, right, bottom] = box;
      const at = { x, y, width: right - x, height: bottom - y };
      const place = turnBox(at, turnBetween(own.by, seen.by), own);
      view.current?.reveal(now.page, {
        x: (place.x + place.width / 2) / seen.width,
        y: (place.y + place.height / 2) / seen.height,
      });
    });
    return () => {
      isCurrent = false;
    };
  }, [now, reads, view]);

  const step = (by: 1 | -1) => {
    if (counts !== undefined) setNow(stepHit(order, counts, now, by, page) ?? now);
  };
  const close = () => {
    setOpen(undefined);
    root.current?.querySelector<HTMLElement>('.stage-scroller')?.focus({ preventScroll: true });
  };
  const search = () => {
    if (isSearching) {
      const input = root.current?.querySelector<HTMLInputElement>('[data-panel=search] input');
      input?.focus({ preventScroll: true });
      input?.select();
    } else setOpen('search');
  };
  useReaderKeys({
    root,
    onSearch: search,
    onZoom: (by) => view.current?.zoom(by),
    onWhole: () => view.current?.fit('page'),
    onMove: (to) => view.current?.move(to),
    onEscape: open === undefined ? undefined : close,
  });

  const positionOf = (at: number) => order.indexOf(at);
  const fit = (to: Fit) => () => {
    view.current?.fit(to);
  };
  const isFit = (to: Fit) => size.fit === to && size.zoom === 1;
  const items: MenuItem[] = [
    { name: 'search', icon: 'search', label: says('readerSearch'), act: search },
    {
      ...{ name: 'contents', icon: 'contents', label: says('readerContents') },
      act: () => {
        setOpen('contents');
      },
    },
    {
      ...{ name: 'comments', icon: 'notes', label: says('comments') },
      act: () => {
        setOpen('comments');
      },
    },
    {
      ...{ name: 'fit-page', icon: 'fitPage', label: t('viewer.fitPage') },
      ...{ isOn: isFit('page'), act: fit('page') },
    },
    {
      ...{ name: 'fit-width', icon: 'fitWidth', label: t('viewer.fitWidth') },
      ...{ isOn: isFit('width'), act: fit('width') },
    },
  ];
  const panelOf = () => {
    if (open === undefined || open === 'comments') return null;
    if (open === 'search') {
      return (
        <SearchPanel
          {...{ says, query }}
          hits={found?.hits}
          number={numberOf(order, counts ?? new Map<number, number>(), now)}
          onQuery={setQuery}
          onStep={step}
          onClose={close}
        />
      );
    }
    if (open === 'contents') {
      return (
        <ContentsPanel
          {...{ says, positionOf }}
          outline={() => model.reader.outline()}
          onGo={({ page: to, share }) => {
            onGo(to, share);
            // On a phone it lies over the place that people wanted to see.
            if (!isBeside) close();
          }}
          onClose={close}
        />
      );
    }
    return <AddressPanel says={says} address={open.address} onClose={close} />;
  };
  return {
    reads,
    tools: isBeside && (
      <>
        <button
          type="button"
          class="icon-button"
          data-reader="search"
          aria-label={says('readerSearch')}
          title={says('readerSearch')}
          aria-expanded={isSearching}
          onClick={search}
        >
          <Icon name="search" />
        </button>
        <button
          type="button"
          class="icon-button"
          data-reader="comments"
          aria-label={says('comments')}
          title={says('comments')}
          aria-expanded={open === 'comments'}
          onClick={() => {
            if (open === 'comments') close();
            else setOpen('comments');
          }}
        >
          <Icon name="notes" />
        </button>
      </>
    ),
    menu: (
      <ViewMenu
        label={says('readerView')}
        items={
          isBeside ? items.filter(({ name }) => !['search', 'comments'].includes(name)) : items
        }
      />
    ),
    panel: panelOf(),
    closeComments: open === 'comments' ? close : undefined,
    foundOn: (at) => found && { query: found.query, now: now?.page === at ? now.at : undefined },
    linkName: (to) => {
      if ('address' in to) return says('readerAddress', { address: to.address });
      const position = positionOf(to.page);
      return position < 0 ? undefined : says('readerGoTo', { page: position + 1 });
    },
    onLink: (to) => {
      if ('address' in to) setOpen(to);
      else onGo(to.page, to.share);
    },
  };
}

interface Keys {
  readonly root: RefObject<HTMLElement | null>;
  readonly onSearch: () => void;
  readonly onZoom: (by: 1 | -1) => void;
  readonly onWhole: () => void;
  readonly onMove: (to: Move) => void;
  /** Undefined while nothing lies over the pages. */
  readonly onEscape: (() => void) | undefined;
}

const MOVES: Readonly<Record<string, Move>> = {
  PageUp: 'up',
  PageDown: 'down',
  Home: 'first',
  End: 'last',
};
/** Where these keys have a use of their own. */
const OWN_KEYS = 'textarea, select, input:not([type=radio], [type=checkbox]), [contenteditable]';

/** Wherever the focus is in the tool. The page around the tool keeps its own. */
function useReaderKeys(keys: Keys): void {
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { onSearch, onZoom, onWhole, onMove, onEscape } = latest.current;
      if (event.defaultPrevented || event.altKey) return;
      // The closer look at a page has keys of its own.
      if (document.querySelector('dialog[open]') !== null) return;
      const act = (() => {
        if (event.ctrlKey || event.metaKey) {
          if (letterOf(event) === 'f' && !event.shiftKey) return onSearch;
          if (event.key === '+' || event.key === '=') {
            return () => {
              onZoom(1);
            };
          }
          if (event.key === '-') {
            return () => {
              onZoom(-1);
            };
          }
          return event.key === '0' ? onWhole : undefined;
        }
        // Safari gives no button the focus with a click, so the key may come from anywhere.
        if (event.key === 'Escape') return onEscape;
        const to = MOVES[event.key];
        if (to === undefined || event.shiftKey) return undefined;
        if ((event.target as Element).closest(OWN_KEYS) !== null) return undefined;
        return () => {
          onMove(to);
        };
      })();
      if (act === undefined) return;
      event.preventDefault();
      act();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
