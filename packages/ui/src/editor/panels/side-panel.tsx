import type { OutlineEntry } from '@pdf-tools/pdf-core';
import { useId, useState } from 'preact/hooks';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { copiesMadeOf } from '../../pages.ts';
import { IconButton, Menu, Panel, type PanelTab } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import type { SidePanelProps } from '../contract.ts';
import { actionItems, type PageAction } from '../organise/actions.ts';
import { gapBeside, pageKeyOf } from '../organise/page-keys.ts';
import { Tiles } from '../organise/tiles.tsx';
import { CommentCards } from './comment-list.tsx';

/** In the menu of a small page here. The others need the large grid. */
const ACTIONS: readonly PageAction[] = ['rotate', 'duplicate', 'delete'];

/** Beside the page: small pages, the contents of the file, and its comments. */
export function SidePanel({
  model,
  pages,
  page,
  says,
  tab,
  onTab,
  onFold,
  outline,
  comments,
  onOpen,
  onEdit,
}: SidePanelProps) {
  const { t } = useLanguage();
  const id = useId();
  const { items } = pages;
  const [goal, setGoal] = useState({ page, turn: 0, takesFocus: false });
  const [menu, setMenu] = useState<{ page: number; x: number; y: number }>();
  // The open page stays in view here as people scroll there.
  const opened = useRef(page);
  useLayoutEffect(() => {
    if (opened.current === page) return;
    opened.current = page;
    setGoal(({ turn }) => ({ page, turn: turn + 1, takesFocus: false }));
  }, [page]);
  const hasContents = outline !== undefined && outline.length > 0;
  const tabs: PanelTab[] = [
    { id: 'pages', label: says('pages'), icon: 'pages' },
    ...(hasContents
      ? [{ id: 'contents', label: says('readerContents'), icon: 'contents' } as const]
      : []),
    { id: 'comments', label: says('comments'), icon: 'comments' },
  ];
  const shown = tab === 'contents' && !hasContents ? 'pages' : tab;
  const positionOf = (one: number) => items.findIndex((item) => item.page === one);

  const act = (action: PageAction | 'rotate-left', which: number, byKey: boolean) => {
    const at = positionOf(which);
    if (at < 0) return;
    const show = (to: number | undefined) => {
      if (to !== undefined)
        setGoal(({ turn }) => ({ page: to, turn: turn + 1, takesFocus: byKey }));
    };
    if (action === 'rotate' || action === 'rotate-left') {
      onEdit({
        ...{ type: 'rotate', pages: [at], byPlace: true },
        turn: action === 'rotate' ? 90 : -90,
      });
      show(which);
    } else if (action === 'duplicate') {
      const copy = copiesMadeOf(pages, [at]).get(which);
      onEdit({ type: 'duplicate', positions: [at] });
      show(copy);
    } else if (action === 'delete') {
      onEdit({ type: 'remove', positions: [at], leaves: true });
      if (items.length > 1) show((items[at + 1] ?? items[at - 1])?.page);
    }
  };
  return (
    <div class="side-panel" data-panel="side">
      <Panel
        side="start"
        title={says('sidePanel')}
        tabs={tabs}
        open={shown}
        onOpen={(to) => {
          if (to === 'pages' || to === 'contents' || to === 'comments') onTab(to);
        }}
      >
        {shown === 'pages' && (
          <>
            <Tiles
              kind="panel"
              pages={pages}
              images={model.pageImages}
              label={says('pages')}
              describedBy={`${id}-keys`}
              open={page}
              goal={goal}
              onPress={(one) => {
                onOpen(one);
              }}
              onOpen={onOpen}
              withPage={(one) => [one]}
              onKey={(event, one, grid) => {
                const key = pageKeyOf(event, grid);
                if (key === undefined || key.act === 'all' || key.act === 'none') return false;
                if (key.act === 'move') {
                  onEdit({ type: 'place', pages: [one], gap: gapBeside(items, [one], key.by) });
                  setGoal(({ turn }) => ({ page: one, turn: turn + 1, takesFocus: true }));
                } else act(key.act, one, true);
                return true;
              }}
              onPlace={(which, gap) => {
                onEdit({ type: 'place', pages: which, gap });
              }}
              onCancel={() => undefined}
              onMenu={(one, at) => {
                setMenu({ page: one, ...at });
              }}
            />
            <p id={`${id}-keys`} hidden>
              {says('keys')}
            </p>
          </>
        )}
        {shown === 'contents' && hasContents && (
          <Contents {...{ outline, positionOf }} page={page} onOpen={onOpen} />
        )}
        {shown === 'comments' && <CommentCards {...{ says, positionOf, ...comments }} isNarrow />}
      </Panel>
      <div class="side-foot">
        <IconButton icon="panel" label={says('sideFold')} data-action="fold" onPress={onFold} />
      </div>
      {menu !== undefined && (
        <Menu
          label={t('pages.page', { number: positionOf(menu.page) + 1 })}
          at={menu}
          items={actionItems(
            says,
            (action) => {
              act(action, menu.page, false);
            },
            ACTIONS,
          )}
          onClose={() => {
            setMenu(undefined);
          }}
        />
      )}
    </div>
  );
}

interface ContentsProps {
  readonly outline: readonly OutlineEntry[];
  /** Below 0 if the page was deleted. */
  readonly positionOf: (page: number) => number;
  readonly page: number;
  readonly onOpen: SidePanelProps['onOpen'];
}

/** The bookmarks of the file. */
function Contents({ outline, positionOf, page, onOpen }: ContentsProps) {
  /** The last one that begins on the open page or before it. */
  const here = positionOf(page);
  const current = outline.findLastIndex(({ to }) => {
    const at = to === undefined ? -1 : positionOf(to.page);
    return at >= 0 && at <= here;
  });
  return (
    <ul class="side-contents">
      {outline.map(({ title, level, to }, at) => {
        const position = to === undefined ? -1 : positionOf(to.page);
        const indent = { paddingInlineStart: `${String(0.5 + Math.min(level, 5) * 0.625)}rem` };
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
                aria-current={at === current || undefined}
                onClick={() => {
                  onOpen(to.page, to.share);
                }}
              >
                <bdi>{title}</bdi>
                <span class="side-page">{position + 1}</span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
