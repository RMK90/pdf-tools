import type { Locale } from '@pdf-tools/i18n/words';
import type { OutlineEntry } from '@pdf-tools/pdf-core';
import type { PageGridSetup } from '@pdf-tools/tools';
import { Fragment, type ComponentChildren, type RefObject } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useUndoKeys, type HistoryEdit } from '../../history-tools.tsx';
import { useMedia } from '../../media.ts';
import type { ToolModel, ToolState } from '../../model.ts';
import { ObjectTools } from '../../object-tools.tsx';
import {
  AppBar,
  BarLine,
  Button,
  DropOrSheet,
  Hint,
  IconButton,
  Menu,
  ToolBar,
} from '../../parts/index.ts';
import { copiesMadeOf, originOf, type PageEdit, type PagesState } from '../../pages.ts';
import { focusBeside } from '../../parts/surface.ts';
import { PlacedItems } from '../../placed-items.tsx';
import type { Surroundings } from '../../placement.ts';
import { useSigning } from '../../sign-tool.tsx';
import type { StageView } from '../../stage-view.ts';
import { useTexts } from '../../text-tool.tsx';
import { useLanguage } from '../../text.tsx';
import { seenPage } from '../../turned.ts';
import type { EditorSetup, EditorTool, EditorView, Says, SideTab } from '../contract.ts';
import { useDrawing } from '../draw/draw-tab.tsx';
import { useFormTab } from '../form-tab.tsx';
import { isUnfinished } from '../line-state.ts';
import { useLines } from '../line-tab.tsx';
import { commentsOf, useAllMarks } from '../marks/all-marks.ts';
import { KIND_LABELS, useMarks } from '../marks/use-marks.tsx';
import { pageAfter } from '../open-page.ts';
import { copyOnto } from '../organise/copies.ts';
import { OrganisePages } from '../organise/organise-pages.tsx';
import { PageText } from '../page-text.tsx';
import { CommentsPanel } from '../panels/comments-panel.tsx';
import { SidePanel } from '../panels/side-panel.tsx';
import { PagesView, type PagesHandle, type SeenNow } from '../pages-view.tsx';
import { editorParts, type PartName, type PartStates } from '../parts.ts';
import { useReader } from '../reader.tsx';
import { CroppedOff } from '../crop-panel.tsx';
import { hasSelection, useSelecting } from '../selecting.ts';
import type { Size } from '../sheet.ts';
import { changePart, openPage, pagesChanged, step, turnOf, type EditorState } from '../steps.ts';
import { BackButton, FileMenu, HomeButton } from './file-menu.tsx';
import { FormBanner } from './form-banner.tsx';
import { HelpPanel } from './help.tsx';
import { tabToBar, useTabFromTop } from './to-bar.ts';
import { useFrameKeys } from './keys.ts';
import { placedIn, ThingMenu } from './object-bar.tsx';
import { PageChip, PageSheet, PageMoves, ZoomMoves } from './page-moves.tsx';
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
type Open = 'more' | 'help' | 'bar-more' | 'page';

/** Kept for the visit, whichever file is open. Nowhere else. */
const visit = { hasPanel: undefined as boolean | undefined };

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
  const [selected, setChosen] = useState<number>();
  /** What is chosen is one thing, or words: each has a bar of its own, and "Delete" is for what is seen chosen. */
  const setSelected = (key: number | undefined) => {
    if (key !== undefined && hasSelection()) getSelection()?.removeAllRanges();
    setChosen(key);
  };
  const [isHeld, setIsHeld] = useState(false);
  const [said, setSaid] = useState('');
  const [size, setSize] = useState<Size>({ fit: 'reading', zoom: 1 });
  const [seen, setSeen] = useState<SeenNow>({ page: state.page, scale: 0 });
  const [hint, setHint] = useState<{ readonly of: string; readonly text: string }>();
  const [menuAt, setMenuAt] = useState<{ readonly x: number; readonly y: number }>();
  const [hasPanel, setHasPanelNow] = useState(visit.hasPanel);
  const [sideTab, setSideTab] = useState<SideTab>('pages');
  const [outline, setOutline] = useState<readonly OutlineEntry[]>();
  const [hasBanner, setHasBanner] = useState(true);
  /** The room of a banner that was closed stays above the pages, so that nothing moves below the hand. */
  const [roomLeft, setRoomLeft] = useState(0);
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
  /** Whether the pages did change. */
  const changePages = (edit: PageEdit) => {
    const before = model.state.pages;
    model.editPages(edit);
    const after = model.state.pages;
    if (before === undefined || after === undefined || after.items === before.items) return false;
    // With all that lies on the pages.
    if (edit.type === 'duplicate') {
      const copies = copiesMadeOf(before, edit.positions);
      onState((now) => copyOnto(now, copies, form?.fields));
    }
    onState((now) => ({ ...now, page: pageAfter(before.items, after.items, now.page, edit) }));
    return true;
  };
  const editPages = (edit: PageEdit) => {
    if (!changePages(edit)) return;
    setSelected(undefined);
    onState(pagesChanged);
  };

  // What was placed is worked on with "Select", so these are never shut.
  const text = useTexts({ ...common, ...part('text'), isOpen: true });
  const lines = useLines({
    ...{ model, pages, root, says, ...part('line') },
    isOpen: tool === 'line',
    isInView: tool === 'line',
    onOpen: () => {
      setSelected(undefined);
    },
    onBeside: () => {
      setSelected(undefined);
    },
  });
  const sign = useSigning({ ...common, ...part('sign'), isOpen: true });
  const draw = useDrawing({ ...common, ...part('draw'), says });
  const marks = useMarks({
    ...{ ...common, ...part('mark'), says },
    isOpen: tool === 'highlight',
    reads: reader.reads,
    onGo: go,
  });
  const selecting = useSelecting({ root, pages, reads: reader.reads, marker: marks.marker });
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
  const onAdded = (added: readonly number[]) => {
    onState(pagesChanged);
    setSaid(says('addDone', { count: added.length }));
  };
  const backToPage = (to?: number) => {
    setMode('page');
    if (to !== undefined) go(to);
  };

  const isCounting = pages.shapes.length <= COUNTED;
  const areCommentsOpen = reader.open === 'comments';
  /** It lies over the top of the pages, where the words can be that it finds. So there is room to scroll them free. */
  const hasSearchBar = isPhone && reader.open === 'search';
  const hadRoom = useRef<number>(undefined);
  useTabFromTop();
  useLayoutEffect(() => {
    const scroller = root.current?.querySelector('.stage-scroller');
    if (scroller == null) return;
    // Without what a banner left, which takes its own place.
    const has = parseFloat(getComputedStyle(scroller).paddingBlockStart) - roomLeft;
    // The page that is seen stays where it is.
    if (hadRoom.current !== undefined) scroller.scrollTop += has - hadRoom.current;
    hadRoom.current = has;
  }, [hasSearchBar]);
  const showsPanel = !isPhone && !isOrganising && (hasPanel ?? !isNarrow);
  const areListed = areCommentsOpen || (showsPanel && sideTab === 'comments');
  const allMarks = useAllMarks(model, pages, areListed || isCounting);
  useEffect(() => {
    if (!showsPanel || outline !== undefined) return undefined;
    let isCurrent = true;
    void model.reader.outline().then((found = []) => {
      if (isCurrent) setOutline(found);
    });
    return () => {
      isCurrent = false;
    };
  }, [showsPanel]);
  const { mark: marked, draw: drawn } = state.parts;
  // Not with every key that is pressed. "found" stays the same and fills, and "next" goes on with it.
  const comments = useMemo(
    () =>
      commentsOf(
        ...([allMarks.found, marked, drawn, order] as const),
        (at) => seenPage(pages, at),
        (at) => originOf(pages, at),
      ),
    [allMarks.found, allMarks.next, marked, drawn, order, pages],
  );

  /** What each part shows. The marks along words lie below all other things. */
  const lineView: StageView = {
    ...{ options: null, over: lines.over, onBlank: lines.onBlank, problem: lines.problem },
  };
  const all = [
    { of: 'mark', tool: undefined, view: marks.view },
    { of: 'line', tool: 'line', view: lineView },
    { of: 'text', tool: 'text', view: text },
    { of: 'sign', tool: 'sign', view: sign },
    { of: 'draw', tool: 'draw', view: draw },
    { of: 'form', tool: undefined, view: fields },
  ] as const satisfies readonly {
    readonly of: string;
    readonly tool: EditorTool | undefined;
    readonly view: StageView;
  }[];
  const now: StageView | undefined = isOrganising
    ? undefined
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

  const isUndone = useRef(false);
  useEffect(() => {
    if (!isUndone.current) return;
    isUndone.current = false;
    if (ownerOf(selected) === undefined) setSelected(undefined);
  }, [state]);
  const undo = (edit: HistoryEdit) => {
    if (isBusy) return;
    const turn = turnOf(state, edit);
    if (turn === undefined) return;
    // What is chosen stays so, as it has the keys: unless this step takes it off the page.
    isUndone.current = true;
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
  const sheet = views.find(({ view: one }) => one.sheet !== undefined)?.view.sheet;
  const act = (id: 'duplicate' | 'delete') =>
    bar?.actions.find((action) => action.id === id && action.isOff !== true)?.onPress;
  const choose = (key: number) => {
    setSelected(key);
    const owner = ownerOf(key);
    if (owner === undefined || owner.tool === undefined || TOOLS[tool].stays === true) return;
    setToolNow('select');
  };

  useEffect(() => {
    const onWords = () => {
      if (!hasSelection()) return;
      setChosen(undefined);
      // The keys are still on the thing, where "Delete" would take it away, or in its note, which closes.
      if (document.activeElement?.closest('[data-placed], .note-box') != null)
        focusBeside(root.current?.querySelector<HTMLElement>('.stage-scroller'));
    };
    document.addEventListener('selectionchange', onWords);
    return () => {
      document.removeEventListener('selectionchange', onWords);
    };
  }, []);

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
      if (isOrganising) setMode('page');
      else if (tool !== 'select') setTool('select');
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
      : now?.first?.step === undefined
        ? now?.first?.text
        : t(now.first.step));
  useEffect(() => {
    if (isOrganising || tool === 'select' || toolHint === undefined) return;
    setHint({ of: tool, text: toolHint });
  }, [tool, isOrganising, toolHint]);
  const isSizable = ownerOf(selected)?.view.things?.items.some(
    (item) => item.key === selected && item.stays === undefined,
  );
  useEffect(() => {
    // In place of what the tool said, which is done. What was just placed is still to be put right.
    if (isSizable === true) setHint({ of: 'thing', text: t('thing.move') });
  }, [selected, isSizable]);
  const at = Math.max(0, order.indexOf(seen.page));
  const goToNumber = (to: number) => {
    const number = order[to - 1];
    if (number !== undefined) go(number);
  };
  const percent = percentOf(seen.scale);
  const own = selected === undefined ? now?.settings : undefined;
  const settings = own === false || own === null ? undefined : own;
  /** On a phone also for a tool without any, since "Done" there ends it. */
  const hasStrip =
    settings !== undefined ||
    (isPhone &&
      now !== undefined &&
      selected === undefined &&
      sheet === undefined &&
      // An open line has the two ends of it in a bar of its own.
      !(tool === 'line' && state.parts.line.open !== undefined));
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
  /** What is found is shown on the page. */
  const search = () => {
    setMode('page');
    reader.search();
  };
  const commentsList = {
    ...{ comments, selected, isDone: allMarks.isDone },
    onGo: ({ key, page: to, share, kind }: (typeof comments)[number]) => {
      // It may lie anywhere in the view, and some of what is above it helps to find the place.
      go(to, Math.max(0, share - 0.15));
      setSelected(key);
      setSaid(says(KIND_LABELS[kind]));
      // On a phone it lies over the place that people wanted to see.
      if (isPhone) reader.close();
    },
  };
  const searchButton = (
    <IconButton
      icon="search"
      label={says('readerSearch')}
      data-reader="search"
      aria-expanded={reader.open === 'search'}
      onPress={search}
    />
  );
  /** Where the panel of a tool opens: at its button, or at "More" when it is in there. */
  const toolButton = {
    get current() {
      const find = (name: string) =>
        root.current?.querySelector<HTMLElement>(`.part-tool[data-tool="${name}"]`) ?? null;
      return find(tool) ?? find('more');
    },
  };
  const helpButton = useRef<HTMLDivElement>(null);
  const others = [
    { id: 'search', label: says('readerSearch'), icon: 'search', act: search },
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
          <FileMenu {...{ says, name, onRename, onOther, onClose }} state="ready" />
        </div>
        {!isPhone && !isOrganising && (
          <div class="app-middle">
            <PageMoves {...{ says, isNarrow, total: order.length }} at={at + 1} onGo={goToNumber} />
            <BarLine />
            <ZoomMoves
              {...{ says, percent, isNarrow }}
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
              data-action="organise"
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
            setRoomLeft(
              root.current?.querySelector<HTMLElement>('.part-banner')?.offsetHeight ?? 0,
            );
            setHasBanner(false);
          }}
        />
      )}
      <div class="editor-body" inert={isBusy}>
        {showsPanel && (
          <SidePanel
            {...{ model, pages, setup, page, says, outline }}
            // One list of comments is enough: the one that was opened last.
            tab={areCommentsOpen && sideTab === 'comments' ? 'pages' : sideTab}
            onTab={(to) => {
              setSideTab(to);
              if (to !== 'comments' || !areCommentsOpen) return;
              const pressed = document.activeElement;
              reader.close();
              if (pressed instanceof HTMLElement) pressed.focus();
            }}
            onFold={() => {
              setHasPanel(false);
            }}
            comments={commentsList}
            onOpen={go}
            onEdit={editPages}
          />
        )}
        <div
          class="editor-area"
          data-strip={isPhone && hasStrip ? '' : undefined}
          data-search={hasSearchBar ? '' : undefined}
          style={{ '--room-left': `${String(roomLeft)}px` }}
          onKeyDown={tabToBar}
          onContextMenu={(event) => {
            // A finger that is held has the menu of its phone, for words.
            if ('pointerType' in event && event.pointerType === 'touch') return;
            const thing = (event.target as Element).closest('[data-placed]');
            if (thing === null) {
              // The bar of selected words is its menu. Copying is in the browser's own as well.
              if (!hasSelection() && selectWord(event.target as Element)) event.preventDefault();
              return;
            }
            event.preventDefault();
            choose(Number(thing.getAttribute('data-placed')));
            setMenuAt({ x: event.clientX, y: event.clientY });
          }}
        >
          {/* Before the pages, as the keyboard goes: on a page it would choose a thing, and the settings were gone. */}
          {hasStrip && (
            <ToolSettings
              {...{ says, isPhone }}
              label={says(TOOLS[tool].label)}
              onDone={() => {
                setTool('select');
              }}
            >
              {settings ?? <span class="strip-says">{says(TOOLS[tool].label)}</span>}
            </ToolSettings>
          )}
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
              if (selecting.onClick(event)) return;
              // With the tool for lines a click is for the words, also for marked ones.
              if (tool === 'line' || !marks.onClick(event)) lines.onClick(event);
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
                onChange={(key, box, how) => {
                  ownerOf(key)?.view.things?.onChange(key, box, how);
                  // It was put down on another page, and is still the chosen one.
                  if (how.page !== undefined && how.page !== page) {
                    const { page: to } = how;
                    onState((before) => openPage(before, to));
                  }
                }}
                onHold={setIsHeld}
                shapeOf={(to) => seenPage(pages, to)}
                onDuplicate={(key) => {
                  ownerOf(key)?.view.things?.onDuplicate?.(key);
                }}
                onSettle={() => {
                  for (const { view: one } of views) one.things?.onSettle?.();
                }}
                onRemove={(key) => {
                  ownerOf(key)?.view.things?.onRemove(key);
                }}
                onOpen={(key) => {
                  ownerOf(key)?.view.things?.onOpen?.(key);
                }}
                {...(isOpen && now?.onPlace !== undefined ? { onPlace: now.onPlace } : {})}
                {...(isOpen
                  ? {
                      onBlank:
                        now?.onBlank ??
                        (() => {
                          setSelected(undefined);
                        }),
                    }
                  : {})}
              />
            )}
            over={
              <>
                <CroppedOff state={state.parts.crop} {...{ pages, page }} />
                {views.map(({ of, view: one }) => (
                  <Fragment key={of}>{one.over}</Fragment>
                ))}
              </>
            }
            still={(number) => (
              <>
                {views.map(({ of, view: one }) => (
                  <Fragment key={of}>{one.still?.(number)}</Fragment>
                ))}
                <CroppedOff state={state.parts.crop} pages={pages} page={number} />
              </>
            )}
            floating={
              bar !== undefined && selected !== undefined ? (
                <ObjectTools key={selected} {...{ bar, root, isHeld }} />
              ) : (
                lines.tools
              )
            }
          />
          {marks.bar}
          {reader.panel}
          <div role="alert" class="editor-alert">
            {problem !== undefined && <p>{problem}</p>}
          </div>
          <Hint of={hint?.of} text={hint?.text ?? ''} />
          {lines.isTold && (
            <p role="status" class="part-hint editor-told">
              {lines.note}
            </p>
          )}
          {isPhone && !isOrganising && (
            <PageChip
              {...{ says, total: order.length }}
              at={at + 1}
              onOpen={() => {
                setOpen('page');
              }}
            />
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
        {areCommentsOpen && !isOrganising && (
          <CommentsPanel
            {...{ says, ...commentsList }}
            isWide={!isPhone}
            positionOf={common.positionOf}
            onClose={reader.close}
          />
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
      {open === 'page' && (
        <PageSheet
          {...{ says, total: order.length }}
          at={at + 1}
          onGo={goToNumber}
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
      {sheet !== undefined && !isOrganising && (
        <DropOrSheet
          key={sheet.name}
          title={sheet.title}
          by={toolButton}
          closeLabel={t('viewer.close')}
          onClose={sheet.onClose}
        >
          <div data-sheet={sheet.name}>{sheet.content}</div>
        </DropOrSheet>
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
      {isOrganising && (
        <div class="editor-organise" inert={isBusy}>
          <OrganisePages
            {...{ model, pages, setup, page, says, onAdded }}
            crop={part('crop')}
            say={setSaid}
            isWide={!isPhone}
            onEdit={editPages}
            onSave={savePages}
            onDone={backToPage}
            {...(isPhone
              ? {
                  history: {
                    canUndo: state.past.length > 0,
                    onUndo: () => {
                      undo({ type: 'undo' });
                    },
                  },
                }
              : {})}
          />
        </div>
      )}
      <p role="status" class="visually-hidden">
        {said}
      </p>
    </div>
  );
}

/** Of a longer file the marks are read when somebody asks for them. */
const COUNTED = 300;

/** Selects the word under the right mouse button. Says whether there is one. */
function selectWord(target: Element): boolean {
  const word = target.closest('[data-word]');
  if (word === null) return false;
  getSelection()?.selectAllChildren(word);
  return true;
}
