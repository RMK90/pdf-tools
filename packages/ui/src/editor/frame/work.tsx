import type { Locale } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import { Fragment, type ComponentChildren, type RefObject } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useUndoKeys, type HistoryEdit } from '../../history-tools.tsx';
import { useMedia } from '../../media.ts';
import type { ToolModel, ToolState } from '../../model.ts';
import { AppBar, BarLine, Button, Hint, IconButton, Menu, ToolBar } from '../../parts/index.ts';
import type { PageEdit, PagesState } from '../../pages.ts';
import { PlacedItems } from '../../placed-items.tsx';
import type { Surroundings } from '../../placement.ts';
import { useSigning } from '../../sign-tool.tsx';
import type { StageView } from '../../stage-view.ts';
import { useTexts } from '../../text-tool.tsx';
import { useLanguage } from '../../text.tsx';
import { seenPage } from '../../turned.ts';
import type { EditorSetup, EditorTool, EditorView, Says } from '../contract.ts';
import { useDrawing } from '../draw/draw-tab.tsx';
import { useFormTab } from '../form-tab.tsx';
import { isUnfinished } from '../line-state.ts';
import { useLines } from '../line-tab.tsx';
import { commentsOf, useAllMarks } from '../marks/all-marks.ts';
import { CommentsPanel } from '../marks/comments-panel.tsx';
import { KIND_LABELS, useMarks } from '../marks/use-marks.tsx';
import { pageAfter } from '../open-page.ts';
import { PageText } from '../page-text.tsx';
import { usePagesTab } from '../pages-tab.tsx';
import { PagesView, type PagesHandle, type SeenNow } from '../pages-view.tsx';
import { editorParts, type PartName, type PartStates } from '../parts.ts';
import { useReader } from '../reader.tsx';
import { useSelecting } from '../selecting.ts';
import type { Size } from '../sheet.ts';
import { changePart, openPage, pagesChanged, step, turnOf, type EditorState } from '../steps.ts';
import { Fallback } from './fallback.tsx';
import { BackButton, FileMenu, HomeButton } from './file-menu.tsx';
import { FormBanner } from './form-banner.tsx';
import { HelpPanel } from './help.tsx';
import { useFrameKeys } from './keys.ts';
import { placedIn, ThingBar, ThingMenu } from './object-bar.tsx';
import { PageChip, PageMoves, ZoomMoves } from './page-moves.tsx';
import { percentOf, zoomFor } from './percent.ts';
import { MoreSheet, PhoneTools, ToolSettings } from './phone.tsx';
import { TOOLS } from './tools.ts';

/** What the window of the editor has around the work, and the work needs. */
export interface WorkProps {
  readonly says: Says;
  readonly locale: Locale;
  readonly setup: PageGridSetup;
  readonly model: ToolModel;
  readonly state: ToolState;
  readonly pages: PagesState;
  readonly edited: EditorState;
  readonly onState: (change: (state: EditorState) => EditorState) => void;
  /** The file, without its ending. */
  readonly name: string;
  readonly onRename: (name: string) => void;
  readonly onHome: () => void;
  readonly onOther: () => void;
  readonly onClose: () => void;
  /** Of these pages alone, by their numbers, or of all. */
  readonly onSave: (only?: readonly number[]) => void;
  /** The button with what it opens, for the end of the bar. */
  readonly saving: ComponentChildren;
  /** Nothing can be changed while the file is made. */
  readonly isBusy: boolean;
  /** Closes what lies over the pages, for the Back button. Says whether there was anything. */
  readonly leaves: RefObject<(() => boolean) | null>;
}

/** What is open over the pages or beside them, one at a time. */
type Open = 'more' | 'help' | 'bar-more';

/** Kept for the visit, whichever file is open. Nowhere else. */
const visit = { hasPanel: undefined as boolean | undefined };

const DRAWN: ReadonlySet<EditorTool> = new Set(['draw', 'shape', 'note', 'stamp', 'image', 'qr']);

/** The tools, the bars and the pages: everything there is while a file is open. */
export function Work(props: WorkProps) {
  const { says, setup, model, state: file, pages, edited: state, onState } = props;
  const { name, onRename, onHome, onOther, onClose, onSave, saving, isBusy, leaves } = props;
  const { t } = useLanguage();
  const { form } = file;
  const isPhone = useMedia('(width < 48rem)');
  const isNarrow = useMedia('(width < 64rem)');
  const isTouch = useMedia('(pointer: coarse)');
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<PagesHandle>(null);
  const [tool, setToolNow] = useState<EditorTool>('select');
  const [mode, setMode] = useState<EditorView>('page');
  const [open, setOpen] = useState<Open>();
  const [selected, setSelected] = useState<number>();
  const [isHeld, setIsHeld] = useState(false);
  const [said, setSaid] = useState('');
  const [size, setSize] = useState<Size>({ fit: 'reading', zoom: 1 });
  const [seen, setSeen] = useState<SeenNow>({ page: state.page, scale: 0 });
  const [hint, setHint] = useState<{ readonly of: string; readonly text: string }>();
  const [menuAt, setMenuAt] = useState<{ readonly x: number; readonly y: number }>();
  const [hasPanel, setHasPanelNow] = useState(visit.hasPanel);
  const [hasBanner, setHasBanner] = useState(true);
  const { page } = state;
  const order = useMemo(() => pages.items.map((item) => item.page), [pages.items]);

  const setTool = (to: EditorTool) => {
    setMode('page');
    setOpen(undefined);
    setToolNow(to);
    if (to !== tool) setSelected(undefined);
  };
  const setHasPanel = (has: boolean) => {
    visit.hasPanel = has;
    setHasPanelNow(has);
  };

  const surroundings = useRef<Surroundings>({ taken: [] });
  const common: EditorSetup = {
    ...{ model, pages, root, selected, tool },
    isWide: !isPhone,
    surroundings: () => surroundings.current,
    onSelect: setSelected,
    onTool: setTool,
    onPlaced: (key) => {
      if (TOOLS[tool].stays !== true) setToolNow('select');
      setSelected(key);
    },
    positionOf: (at) => order.indexOf(at),
    say: setSaid,
    hint: (of, text) => {
      setHint({ of, text });
    },
  };
  /** The state of a part, and the way to change it. */
  const part = <Name extends PartName>(of: Name) => ({
    state: { ...state.parts[of], page },
    onChange: (by: (before: PartStates[Name]) => PartStates[Name]) => {
      onState((now) => changePart(now, of, by));
    },
  });
  /** Shows a page from its top, or from a place in it. */
  const go = (to: number, share?: number) => {
    setSelected(undefined);
    view.current?.show(to, share);
  };
  const reader = useReader({
    ...{ model, pages, page, view, root, says },
    isBeside: !isPhone,
    lines: state.parts.line.changes,
    onGo: go,
  });
  const selecting = useSelecting({ root, pages, reads: reader.reads });
  /** Whether the pages did change. */
  const changePages = (edit: PageEdit) => {
    const before = model.state.pages;
    model.editPages(edit);
    const after = model.state.pages;
    if (before === undefined || after === undefined || after.items === before.items) return false;
    onState((now) => ({ ...now, page: pageAfter(before.items, after.items, now.page, edit) }));
    return true;
  };
  const editPages = (edit: PageEdit) => {
    if (!changePages(edit)) return;
    setSelected(undefined);
    onState(pagesChanged);
  };

  const text = useTexts({ ...common, ...part('text'), isOpen: tool === 'text' });
  const lines = useLines({
    ...{ model, pages, says, ...part('line') },
    isOpen: tool === 'line',
    isInView: tool === 'line',
    onOpen: () => {
      setSelected(undefined);
    },
    onBeside: () => {
      setSelected(undefined);
    },
  });
  const sign = useSigning({ ...common, ...part('sign'), isOpen: tool === 'sign' });
  const draw = useDrawing({ ...common, ...part('draw'), says, isOpen: DRAWN.has(tool) });
  const marks = useMarks({
    ...{ ...common, ...part('mark'), says },
    isOpen: tool === 'highlight',
    reads: reader.reads,
    onGo: go,
  });
  const fields = useFormTab({
    ...{ pages, form, root, ...part('form'), positionOf: common.positionOf },
    onPage: go,
    onReveal: (to, at) => view.current?.reveal(to, at),
    onEnter: () => {
      setSelected(undefined);
      // What is typed there is an answer, whatever was about to be placed.
      if (tool !== 'select') setToolNow('select');
    },
  });
  const isOrganising = mode === 'organise';
  /** All edges of a page are in view while it is cropped. Afterwards it is as large as it was. */
  const sizeBefore = useRef<Size | undefined>(undefined);
  const { open: openedLine } = state.parts.line;
  const savePages = (only: readonly number[]) => {
    // The words of an open line have to be finished first. It says itself what is wrong with them.
    if (
      openedLine !== undefined &&
      only.includes(openedLine.page) &&
      isUnfinished(state.parts.line)
    ) {
      setMode('page');
      go(openedLine.page);
    } else onSave(only);
  };
  const { column, ...organise } = usePagesTab({
    ...{ model, pages, setup, page, says, say: setSaid },
    crop: {
      ...{ ...part('crop'), isOpen: isOrganising },
      onShow: (isShown) => {
        if (isShown) {
          sizeBefore.current = size;
          view.current?.fit('page');
        } else if (sizeBefore.current !== undefined) setSize(sizeBefore.current);
      },
    },
    onSave: savePages,
    onOpen: go,
    onEdit: editPages,
    onAdded: (added) => {
      onState(pagesChanged);
      // Somebody who went on elsewhere in the meantime stays there.
      if (isOrganising) go(added[0] ?? page);
      setSaid(says('addDone', { count: added.length }));
    },
  });

  const isCounting = pages.shapes.length <= COUNTED;
  const areCommentsOpen = reader.open === 'comments';
  const allMarks = useAllMarks(model, pages.shapes.length, areCommentsOpen || isCounting);
  const comments = commentsOf(
    ...([allMarks.found, state.parts.mark, state.parts.draw, order] as const),
    (at) => seenPage(pages, at),
  );

  /** What each part shows. The marks along words lie below all other things. */
  const lineView: StageView = { options: null, ...lines };
  const all = [
    { of: 'mark', tool: undefined, view: marks.view },
    { of: 'line', tool: 'line', view: { options: null, over: lines.over, problem: lines.problem } },
    { of: 'text', tool: 'text', view: text },
    { of: 'sign', tool: 'sign', view: sign },
    { of: 'draw', tool: 'draw', view: draw },
    { of: 'organise', tool: undefined, view: organise },
    { of: 'form', tool: undefined, view: fields },
  ] as const satisfies readonly {
    readonly of: string;
    readonly tool: EditorTool | undefined;
    readonly view: StageView;
  }[];
  const now: StageView | undefined = isOrganising
    ? organise
    : tool === 'select'
      ? undefined
      : tool === 'text'
        ? text
        : tool === 'line'
          ? lineView
          : tool === 'sign'
            ? sign
            : tool === 'highlight'
              ? marks.view
              : draw;

  const undo = (edit: HistoryEdit) => {
    if (isBusy) return;
    const turn = turnOf(state, edit);
    if (turn === undefined) return;
    setSelected(undefined);
    onState((before) => step(before, editorParts, edit));
    // The pages say themselves what became of them.
    if (turn === 'pages') changePages(edit);
    setSaid(turn === 'pages' ? '' : t(edit.type === 'undo' ? 'pages.undone' : 'pages.redone'));
  };
  useUndoKeys(undo);

  const views: readonly {
    readonly of: string;
    readonly tool: EditorTool | undefined;
    readonly view: StageView;
  }[] = all;
  const things = views.flatMap(({ view: one }) => one.things?.items ?? []);
  const inTurn = things.toSorted((one, other) => one.key - other.key);
  surroundings.current = {
    taken: inTurn.filter((one) => one.isHollow !== true).map(({ box }) => box),
    around: inTurn.filter((one) => one.isHollow === true).map(({ box }) => box),
  };
  const ownerOf = (key: number | undefined) =>
    views.find(({ view: one }) => one.things?.items.some((item) => item.key === key) === true);
  const problem = views.find(({ view: one }) => one.problem !== undefined)?.view.problem;
  const bar = views.find(({ view: one }) => one.bar !== undefined)?.view.bar;
  /** Of a part that has no list of actions yet. */
  const oldTools = [lines.tools, ...views.map(({ view: one }) => one.tools)].find(
    (one) => one !== undefined && one !== false && one !== null,
  );
  const sheet = views.find(({ view: one }) => one.sheet !== undefined)?.view.sheet;
  const act = (id: 'duplicate' | 'delete') =>
    bar?.actions.find((action) => action.id === id && action.isOff !== true)?.onPress;
  const choose = (key: number) => {
    setSelected(key);
    const owner = ownerOf(key);
    if (owner === undefined || owner.tool === undefined || TOOLS[tool].stays === true) return;
    // A part whose things have no bar of their own yet shows what can be done with them in its options.
    setToolNow(owner.view.bar === undefined && owner.view.options !== null ? owner.tool : 'select');
  };

  const closeOver = (): boolean => {
    if (open !== undefined) setOpen(undefined);
    else if (sheet !== undefined) sheet.onClose();
    else if (reader.open !== undefined) reader.close();
    else if (isOrganising) setMode('page');
    else return false;
    return true;
  };
  leaves.current = closeOver;
  useFrameKeys({
    ...{ onTool: setTool, isOrganising },
    onSave: () => {
      onSave();
    },
    onDelete: selected === undefined ? undefined : act('delete'),
    onDuplicate: selected === undefined ? undefined : act('duplicate'),
    onEscape: () => {
      if (tool !== 'select') setTool('select');
      else if (selected !== undefined) setSelected(undefined);
      else return false;
      return true;
    },
  });

  // What the tool is for, in a pill, the first time in a visit.
  const toolHint =
    now?.hint ??
    (tool === 'line'
      ? lines.note
      : now?.first !== undefined && 'text' in now.first
        ? now.first.text
        : undefined);
  useEffect(() => {
    if (isOrganising || tool === 'select' || toolHint === undefined) return;
    setHint({ of: tool, text: toolHint });
  }, [tool, isOrganising, toolHint]);
  const at = Math.max(0, order.indexOf(seen.page));
  const goToNumber = (to: number) => {
    const number = order[to - 1];
    if (number !== undefined) go(number);
  };
  const percent = percentOf(seen.scale);
  const showsPanel = !isPhone && !isOrganising && (hasPanel ?? !isNarrow);
  const settings = selected === undefined && !isOrganising ? now?.settings : undefined;
  const hasFallback =
    now !== undefined &&
    now.settings === undefined &&
    now.sheet === undefined &&
    now.options !== null;

  const history = (
    <>
      {(['undo', 'redo'] as const).map((way) => (
        <IconButton
          key={way}
          icon={way}
          label={t(`pages.${way}`)}
          isOff={isBusy || (way === 'undo' ? state.past : state.future).length === 0}
          data-history={way}
          onPress={() => {
            undo({ type: way });
          }}
        />
      ))}
    </>
  );
  const commentsLabel =
    comments.length === 0 ? says('comments') : says('commentsCount', { count: comments.length });
  const searchButton = (
    <IconButton
      icon="search"
      label={says('readerSearch')}
      data-reader="search"
      aria-expanded={reader.open === 'search'}
      onPress={reader.search}
    />
  );
  const helpButton = useRef<HTMLDivElement>(null);
  const others = [
    { id: 'search', label: says('readerSearch'), icon: 'search', act: reader.search },
    { id: 'comments', label: says('comments'), icon: 'comments', act: reader.toggleComments },
    { id: 'contents', label: says('readerContents'), icon: 'contents', act: reader.showContents },
    {
      id: 'help',
      label: t('stage.help'),
      icon: 'help',
      act: () => {
        setOpen('help');
      },
    },
  ] as const;

  return (
    <div
      class="editor-window"
      data-editor=""
      data-tool={isOrganising ? 'organise' : tool}
      ref={root}
    >
      <AppBar label={says('fileBar')}>
        <div class="app-start">
          {isPhone ? (
            <BackButton says={says} onPress={onClose} />
          ) : (
            <HomeButton says={says} onPress={onHome} />
          )}
          <FileMenu {...{ says, name, onRename, onOther, onClose }} />
        </div>
        {!isPhone && (
          <div class="app-middle">
            <PageMoves {...{ says, total: order.length }} at={at + 1} onGo={goToNumber} />
            <BarLine />
            <ZoomMoves
              {...{ says, percent }}
              fit={size.zoom === 1 ? size.fit : undefined}
              onZoom={(by) => view.current?.zoom(by)}
              onPercent={(wanted) => view.current?.zoomTo(zoomFor(wanted, seen.scale, size.zoom))}
              onFit={(to) => view.current?.fit(to)}
              isLeast={view.current?.canZoom(-1) === false}
              isMost={view.current?.canZoom(1) === false}
            />
          </div>
        )}
        <div class="app-end" ref={helpButton}>
          {!isPhone && searchButton}
          {history}
          {!isPhone && !isNarrow && (
            <>
              <IconButton
                icon="comments"
                label={commentsLabel}
                count={comments.length}
                data-reader="comments"
                aria-expanded={areCommentsOpen}
                onPress={reader.toggleComments}
              />
              <IconButton
                icon="help"
                label={t('stage.help')}
                data-help=""
                aria-expanded={open === 'help'}
                onPress={() => {
                  setOpen(open === 'help' ? undefined : 'help');
                }}
              />
            </>
          )}
          {!isPhone && isNarrow && (
            <IconButton
              icon="more"
              label={says('more')}
              data-action="bar-more"
              aria-haspopup="menu"
              aria-expanded={open === 'bar-more'}
              onPress={() => {
                setOpen(open === 'bar-more' ? undefined : 'bar-more');
              }}
            />
          )}
          {saving}
        </div>
      </AppBar>
      {!isPhone && (
        <ToolBar
          label={says('toolBar')}
          moreLabel={says('more')}
          open={isOrganising ? undefined : tool}
          tools={(Object.keys(TOOLS) as EditorTool[]).map((one) => ({
            ...{ id: one, label: says(TOOLS[one].label), icon: TOOLS[one].icon, isOff: isBusy },
            startsGroup: one === 'text',
          }))}
          onOpen={(id) => {
            setTool(id as EditorTool);
          }}
          end={
            <Button
              icon="pages"
              isPressed={isOrganising}
              isOff={isBusy}
              data-tool="organise"
              onPress={() => {
                setSelected(undefined);
                setMode(isOrganising ? 'page' : 'organise');
              }}
            >
              {says('organisePages')}
            </Button>
          }
        />
      )}
      {hasBanner && !isOrganising && (
        <FormBanner
          {...{ says, form }}
          count={fields.count}
          onNext={fields.onNext}
          onClose={() => {
            setHasBanner(false);
          }}
        />
      )}
      <div class="editor-body" inert={isBusy}>
        {showsPanel && (
          <aside class="editor-side" data-side="start">
            {column}
            <IconButton
              icon="panel"
              label={says('panelHide')}
              data-action="panel"
              onPress={() => {
                setHasPanel(false);
              }}
            />
          </aside>
        )}
        <div
          class="editor-area"
          data-strip={isPhone && settings !== undefined ? '' : undefined}
          onContextMenu={(event) => {
            // A finger that is held has the menu of its phone, for words.
            if ('pointerType' in event && event.pointerType === 'touch') return;
            const thing = (event.target as Element).closest('[data-placed]');
            if (thing === null) return;
            event.preventDefault();
            choose(Number(thing.getAttribute('data-placed')));
            setMenuAt({ x: event.clientX, y: event.clientY });
          }}
        >
          <PagesView
            handle={view}
            {...{ pages, page, size }}
            images={marks.images}
            edition={marks.edition}
            onSize={setSize}
            onSeen={setSeen}
            kept={selecting.kept}
            onPress={now?.pulls === true ? undefined : selecting.onPointerDown}
            onClickCapture={(event) => {
              if (!selecting.onClick(event) && !marks.onClick(event)) lines.onClick(event);
            }}
            columnAt={isTouch && tool === 'select' ? reader.columnAt : undefined}
            onPage={(to) => {
              setSelected(undefined);
              onState((before) => openPage(before, to));
            }}
            layer={(number, shape, isOpen, scale) => (
              <PlacedItems
                page={shape}
                under={
                  <>
                    {lines.under(number)}
                    <PageText
                      {...{ page: number, shape, isOpen, scale }}
                      reads={reader.reads}
                      found={reader.foundOn(number)}
                      linkName={reader.linkName}
                      onLink={reader.onLink}
                    />
                  </>
                }
                isStill={!isOpen}
                selected={selected}
                items={isOpen ? things : []}
                onSelect={choose}
                onChange={(key, box) => {
                  ownerOf(key)?.view.things?.onChange(key, box);
                }}
                onSettle={() => {
                  setIsHeld(false);
                  for (const { view: one } of views) one.things?.onSettle?.();
                }}
                onRemove={(key) => {
                  ownerOf(key)?.view.things?.onRemove(key);
                }}
                onOpen={(key) => {
                  ownerOf(key)?.view.things?.onOpen?.(key);
                }}
                {...(isOpen
                  ? {
                      onBlank:
                        now?.onBlank ??
                        (tool === 'line'
                          ? lines.onBlank
                          : () => {
                              setSelected(undefined);
                            }),
                    }
                  : {})}
              />
            )}
            over={views.map(({ of, view: one }) => (
              <Fragment key={of}>{one.over}</Fragment>
            ))}
            still={(number) =>
              views.map(({ of, view: one }) => <Fragment key={of}>{one.still?.(number)}</Fragment>)
            }
            floating={
              bar !== undefined && selected !== undefined ? (
                <ThingBar key={selected} {...{ says, bar, root, isHeld }} of={selected} />
              ) : undefined
            }
          />
          {settings !== undefined && (
            <ToolSettings
              {...{ says, isPhone }}
              label={says(TOOLS[tool].label)}
              onDone={() => {
                setTool('select');
              }}
            >
              {settings}
            </ToolSettings>
          )}
          {hasFallback && (
            <Fallback
              key={isOrganising ? 'organise' : tool}
              of={isOrganising ? 'organise' : tool}
              {...{ isPhone, root }}
            >
              {now.options}
            </Fallback>
          )}
          {bar === undefined && oldTools !== undefined && (
            <div class="old-tools" role="group" aria-label={t('sign.chosen')}>
              {oldTools}
              {lines.isTold && <p role="status">{lines.note}</p>}
            </div>
          )}
          {marks.bar}
          {reader.panel}
          <div role="alert" class="editor-alert">
            {problem !== undefined && <p>{problem}</p>}
          </div>
          <Hint of={hint?.of} text={hint?.text ?? ''} />
          {isPhone && !isOrganising && (
            <PageChip {...{ says, total: order.length }} at={at + 1} onGo={goToNumber} />
          )}
          {!isPhone && !isOrganising && !showsPanel && (
            <span class="panel-back">
              <IconButton
                icon="panel"
                label={says('panelShow')}
                data-action="panel"
                onPress={() => {
                  setHasPanel(true);
                }}
              />
            </span>
          )}
        </div>
        {areCommentsOpen && (
          <div class="editor-side" data-side="end">
            <CommentsPanel
              {...{ says, selected, comments }}
              isDone={allMarks.isDone}
              positionOf={common.positionOf}
              onGo={({ key, page: to, share, kind }) => {
                // It may lie anywhere in the view, and some of what is above it helps to find the place.
                go(to, Math.max(0, share - 0.15));
                setSelected(key);
                setSaid(says(KIND_LABELS[kind]));
                // On a phone it lies over the place that people wanted to see.
                if (isPhone) reader.close();
              }}
              onClose={reader.close}
            />
          </div>
        )}
      </div>
      {isPhone && (
        <PhoneTools
          {...{ says }}
          tool={isOrganising ? 'select' : tool}
          isMoreOpen={open === 'more'}
          onTool={setTool}
          onPages={() => {
            setSelected(undefined);
            setMode(isOrganising ? 'page' : 'organise');
          }}
          onMore={() => {
            setOpen('more');
          }}
        />
      )}
      {open === 'more' && (
        <MoreSheet
          {...{ says, others }}
          onTool={setTool}
          onClose={() => {
            setOpen(undefined);
          }}
        />
      )}
      {open === 'bar-more' && (
        <Menu
          label={says('more')}
          by={helpButton}
          align="end"
          items={others.slice(1).map(({ act: onSelect, ...item }) => ({ ...item, onSelect }))}
          onClose={() => {
            setOpen((before) => (before === 'bar-more' ? undefined : before));
          }}
        />
      )}
      {open === 'help' && (
        <HelpPanel
          {...{ says }}
          by={helpButton}
          hasForm={form?.kind === 'fields'}
          isWide={!isPhone}
          onClose={() => {
            setOpen(undefined);
          }}
        />
      )}
      {menuAt !== undefined && bar !== undefined && (
        <ThingMenu
          {...{ says, bar }}
          at={menuAt}
          onClose={() => {
            setMenuAt(undefined);
            if (selected !== undefined)
              placedIn(root.current, selected)?.focus({ preventScroll: true });
          }}
        />
      )}
      <p role="status" class="visually-hidden">
        {said}
      </p>
    </div>
  );
}

/** Of a longer file the marks are read when somebody asks for them. */
const COUNTED = 300;
