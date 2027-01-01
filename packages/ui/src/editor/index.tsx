import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import { createRef, Fragment } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { EditorMode, EditorProps } from '../editor-mode.ts';
import type { WorkInput } from '../model.ts';
import { HistoryIcons, useUndoKeys, type HistoryEdit } from '../history-tools.tsx';
import { useIsBeside } from '../media.ts';
import { copiesMadeOf, originOf, type PageEdit } from '../pages.ts';
import { ItemTools, PlacedItems } from '../placed-items.tsx';
import type { Surroundings } from '../placement.ts';
import { useSigning } from '../sign-tool.tsx';
import type { StageSetup, StageView } from '../stage-view.ts';
import { useTexts } from '../text-tool.tsx';
import { useLanguage } from '../text.tsx';
import { seenPage } from '../turned.ts';
import { isRearranged, isTurned } from '../unchanged.ts';
import { EditorBar } from './bar.tsx';
import { pageAfter } from './open-page.ts';
import { useDrawing } from './draw/draw-tab.tsx';
import { PageText } from './page-text.tsx';
import { PagesView, type PagesHandle } from './pages-view.tsx';
import { useFormTab } from './form-tab.tsx';
import { Finish, type FinishHandle, type FinishWords } from './finish.tsx';
import { FinishReport } from './finish-report.tsx';
import { countOf, finishInput } from './finish-state.ts';
import { LinesReport } from './line-report.tsx';
import { useLines } from './line-tab.tsx';
import { hasChangedLines, isUnfinished } from './line-state.ts';
import { commentsOf, useAllMarks } from './marks/all-marks.ts';
import { CommentsPanel } from './marks/comments-panel.tsx';
import { KIND_LABELS, useMarks } from './marks/use-marks.tsx';
import { copyOnto } from './organise/copies.ts';
import { usePagesTab } from './pages-tab.tsx';
import { editorParts, hasWork, inputOf, type PartName, type PartStates } from './parts.ts';
import { useReader } from './reader.tsx';
import { useSelecting } from './selecting.ts';
import type { Size } from './sheet.ts';
import {
  beginWith,
  changePart,
  openPage,
  pagesChanged,
  step,
  turnOf,
  type EditorState,
  type Turn,
} from './steps.ts';

/** In the order of the bar. */
const TABS = ['text', 'sign', 'draw', 'pages', 'form'] as const satisfies readonly Turn[];
type Tab = (typeof TABS)[number];
const LABELS: Record<Tab, string> = {
  text: 'tabText',
  sign: 'tabSign',
  draw: 'tabDraw',
  pages: 'pages',
  form: 'tabForm',
};

const topOf = (root: Element | null) =>
  root?.querySelector('.stage-scroller')?.getBoundingClientRect().top;

/**
 * Several kinds of work on one file, with one undo and one save (docs/tools/edit-pdf.md). This is the
 * frame: the bar, the strip with the options, the page and the small pages. What a tab adds comes from
 * its hook, a `StageView`, and its state from `editorParts`.
 */
export function editorMode(
  locale: Locale,
  { says: own }: ToolLabels,
  setup: PageGridSetup,
  words: FinishWords,
): EditorMode {
  const says = createSays(locale, own);
  /** The place where a new password is typed, while there is one. */
  const finish = createRef<FinishHandle>();
  /** A password was wanted while there was none, such as for another try after the fields were gone. */
  let isAsked = false;

  function Tool({ model, pages, form, state, onState, onSave }: EditorProps) {
    const { t } = useLanguage();
    const isBeside = useIsBeside();
    const root = useRef<HTMLDivElement>(null);
    const [tab, setTab] = useState<Tab>('text');
    const [isUp, setIsUp] = useState(false);
    const [stripHeight, setStripHeight] = useState<number>();
    const [selected, setSelected] = useState<number>();
    const [said, setSaid] = useState('');
    const { page } = state;
    const view = useRef<PagesHandle>(null);
    const [size, setSize] = useState<Size>({ fit: 'reading', zoom: 1 });
    const order = pages.items.map((item) => item.page);

    const surroundings = useRef<Surroundings>({ taken: [] });
    const common: StageSetup = {
      ...{ model, pages, root, selected },
      surroundings: () => surroundings.current,
      onChosen: () => {
        if (isBeside || !isUp) return;
        setIsUp(false);
        root.current?.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus();
      },
      onSelect: setSelected,
      positionOf: (at) => order.indexOf(at),
      say: setSaid,
    };
    /** The state of a part, and the way to change it. */
    const part = <Name extends PartName>(name: Name) => ({
      isOpen: tab === name,
      state: { ...state.parts[name], page },
      onChange: (by: (before: PartStates[Name]) => PartStates[Name]) => {
        onState((now) => changePart(now, name, by));
      },
    });
    /** Shows a page from its top, or from a place in it. */
    const open = (to: number, share?: number) => {
      setSelected(undefined);
      view.current?.show(to, share);
    };
    const reader = useReader({
      ...{ model, pages, page, view, root, size, isBeside, says },
      lines: state.parts.line.changes,
      onGo: open,
    });
    const selecting = useSelecting({ root, pages, reads: reader.reads });
    /** Where the view stood on the screen before a press on it, whose options may take more room above it. */
    const stood = useRef<number | undefined>(undefined);
    const keepPlace = () => {
      stood.current ??= topOf(root.current);
    };
    useLayoutEffect(() => {
      if (stood.current === undefined) return;
      const moved = (topOf(root.current) ?? stood.current) - stood.current;
      stood.current = undefined;
      root.current?.querySelector('.stage-scroller')?.scrollBy({ top: moved, behavior: 'instant' });
    });
    /** Opens a tab because of a click on the page, which must not move under the pointer. */
    const follow = (to: Tab) => {
      if (to === tab) return;
      keepPlace();
      setStripHeight(root.current?.querySelector<HTMLElement>('.editor-strip')?.offsetHeight);
      setTab(to);
    };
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
    const text = useTexts({ ...common, ...part('text') });
    const lines = useLines({
      ...{ model, pages, says, ...part('line') },
      isOpen: tab === 'text' && text.adds === 'text',
      isInView: tab === 'text',
      onOpen: () => {
        setSelected(undefined);
      },
      onBeside: (at) => {
        text.onBlank?.(at);
      },
    });
    const { open: openedLine } = state.parts.line;
    const textView: StageView = {
      ...text,
      // The lines of the file lie below what was put on the page.
      over: (
        <>
          {lines.over}
          {text.over}
        </>
      ),
      onBlank: lines.onBlank,
      tools: openedLine === undefined ? text.tools : lines.tools,
      problem: text.problem ?? lines.problem,
      ...(text.first && {
        first: {
          ...text.first,
          isNeeded:
            text.first.isNeeded && openedLine === undefined && !hasChangedLines(state.parts.line),
        },
      }),
    };
    const sign = useSigning({ ...common, ...part('sign') });
    const draw = useDrawing({ ...common, ...part('draw'), says });
    /** All edges of a page are in view while it is cropped. Afterwards it is as large as it was. */
    const sizeBefore = useRef<Size | undefined>(undefined);
    const onShow = (isShown: boolean) => {
      if (isShown) {
        sizeBefore.current = size;
        view.current?.fit('page');
      } else if (sizeBefore.current !== undefined) setSize(sizeBefore.current);
    };
    const { column, ...pagesView } = usePagesTab({
      ...{
        model,
        pages,
        setup,
        page,
        says,
        crop: { ...part('crop'), isOpen: tab === 'pages', onShow },
        say: setSaid,
      },
      onSave: (only) => {
        // As with the main button. The words above the page say what is wrong with the line.
        if (
          openedLine !== undefined &&
          only.includes(openedLine.page) &&
          isUnfinished(state.parts.line)
        )
          open(openedLine.page);
        else onSave(only);
      },
      onOpen: open,
      onEdit: editPages,
      onAdded: (added) => {
        onState(pagesChanged);
        // Somebody who went on elsewhere in the meantime stays there.
        if (tab === 'pages') open(added[0] ?? page);
        setSaid(says('addDone', { count: added.length }));
      },
    });
    const fields = useFormTab({
      ...{ pages, form, ...part('form'), positionOf: common.positionOf },
      onPage: open,
      onEnter: () => {
        setSelected(undefined);
        follow('form');
      },
      onBeside: (at) => {
        follow('text');
        text.typeAt(at);
      },
      says: { how: says('formHow'), none: says('formNone'), keys: says('formKeys') },
    });
    const marks = useMarks({
      ...{ ...common, ...part('mark'), says },
      onSelect: (key) => {
        if (key !== selected) keepPlace();
        setSelected(key);
      },
      reads: reader.reads,
      onGo: open,
    });
    const { closeComments } = reader;
    const allMarks = useAllMarks(model, pages, closeComments !== undefined);
    const comments = closeComments !== undefined && (
      <CommentsPanel
        {...{ says, selected }}
        comments={commentsOf(
          ...([allMarks.found, state.parts.mark, state.parts.draw, order] as const),
          (at) => seenPage(pages, at),
          (at) => originOf(pages, at),
        )}
        isDone={allMarks.isDone}
        positionOf={common.positionOf}
        onGo={({ key, page: to, share, kind }) => {
          // It may lie anywhere in the view, and some of what is above it helps to find the place.
          open(to, Math.max(0, share - 0.15));
          setSelected(key);
          if (state.parts.draw.items.some((one) => one.key === key)) follow('draw');
          setSaid(says(KIND_LABELS[kind]));
          // On a phone it lies over the place that people wanted to see.
          if (!isBeside) closeComments();
        }}
        onClose={closeComments}
      />
    );
    const views: Record<Tab, StageView> = {
      text: textView,
      sign,
      draw,
      pages: pagesView,
      form: fields,
    };

    const undo = (edit: HistoryEdit) => {
      const turn = turnOf(state, edit);
      if (turn === undefined) return;
      setSelected(undefined);
      onState((now) => step(now, editorParts, edit));
      // The pages say themselves what became of them.
      if (turn === 'pages') changePages(edit);
      setSaid(turn === 'pages' ? '' : t(edit.type === 'undo' ? 'pages.undone' : 'pages.redone'));
    };
    useUndoKeys(undo);

    // What lies along words lies below all other things, and has no tab.
    const all = [
      { name: undefined, view: marks.view },
      ...TABS.map((name) => ({ name, view: views[name] })),
    ];
    const things = all.flatMap(({ view }) => view.things?.items ?? []);
    const inTurn = things.toSorted((one, other) => one.key - other.key);
    surroundings.current = {
      taken: inTurn.filter((one) => one.isHollow !== true).map(({ box }) => box),
      around: inTurn.filter((one) => one.isHollow === true).map(({ box }) => box),
    };
    const ownerOf = (key: number) =>
      all.find(({ view }) => view.things?.items.some((item) => item.key === key) === true);
    const { options, onBlank, first = textView.first, help, pulls = false } = views[tab];
    const problem = all.find(({ view }) => view.problem !== undefined)?.view.problem;
    /** Of the chosen thing, whichever tab is open. */
    const tools = all
      .map(({ view }) => view.tools)
      .find((one) => one !== undefined && one !== false);
    const itemTools = (isBeside || tools !== undefined) && (
      <ItemTools isShown={tools !== undefined}>{tools}</ItemTools>
    );
    return (
      <div class="workspace" data-editor="" ref={root}>
        {column !== false && <div class="workspace-pages">{column}</div>}
        <div
          class="workspace-stage"
          onFocusCapture={({ target }) => {
            // What is worked on now lies on the page, which the options would cover on a phone.
            if ((target as Element).closest('.stage') !== null) setIsUp(false);
          }}
        >
          <PagesView
            handle={view}
            pages={pages}
            images={marks.images}
            edition={marks.edition}
            page={page}
            size={size}
            onSize={setSize}
            kept={selecting.kept}
            onPress={pulls ? undefined : selecting.onPointerDown}
            onClickCapture={(event) => {
              if (!selecting.onClick(event) && !marks.onClick(event)) lines.onClick(event);
            }}
            tools={
              <>
                <HistoryIcons pages={state} onEdit={undo} />
                {reader.tools}
              </>
            }
            menu={reader.menu}
            panel={
              <>
                {marks.bar}
                {reader.panel}
                {comments}
              </>
            }
            // It is about keys, and a phone needs the room.
            help={
              isBeside ? (
                <>
                  <p>
                    {t('stage.keys')} {help}
                  </p>
                  <p>{says('readerHelp')}</p>
                  <p>{says('markKeys')}</p>
                </>
              ) : undefined
            }
            first={first}
            above={
              <>
                <EditorBar
                  label={says('tabs')}
                  tabs={TABS.map((name) => ({ name, label: says(LABELS[name]) }))}
                  open={tab}
                  onOpen={(name) => {
                    setTab(name);
                    setStripHeight(undefined);
                    if (name !== tab) setSelected(undefined);
                  }}
                  isUp={isUp}
                  onUp={setIsUp}
                  closeLabel={t('viewer.close')}
                  chosenIn={(name) => views[name].chosen}
                  leastHeight={stripHeight}
                >
                  {options}
                  {isBeside && itemTools}
                </EditorBar>
                {/* As high in every tab, since a press on the page can open another one. */}
                <p
                  class="hint editor-note"
                  data-told={lines.isTold}
                  data-room={says('only')}
                  aria-live="polite"
                >
                  <span>{lines.note}</span>
                </p>
                <div role="alert">{problem !== undefined && <p class="problem">{problem}</p>}</div>
              </>
            }
            onPage={(to) => {
              setSelected(undefined);
              onState((now) => openPage(now, to));
            }}
            layer={(at, shape, isOpen, scale) => (
              <PlacedItems
                page={shape}
                under={
                  <>
                    {lines.under(at)}
                    <PageText
                      {...{ page: at, shape, isOpen, scale }}
                      reads={reader.reads}
                      found={reader.foundOn(at)}
                      linkName={reader.linkName}
                      onLink={reader.onLink}
                    />
                  </>
                }
                isStill={!isOpen}
                selected={selected}
                items={isOpen ? things : []}
                {...(help === undefined ? {} : { hint: help })}
                onSelect={(key) => {
                  if (key !== selected) keepPlace();
                  setSelected(key);
                  const owner = ownerOf(key);
                  if (owner?.name !== undefined) follow(owner.name);
                }}
                onChange={(key, box) => {
                  ownerOf(key)?.view.things?.onChange(key, box);
                }}
                onSettle={() => {
                  for (const { view } of all) view.things?.onSettle?.();
                }}
                onRemove={(key) => {
                  ownerOf(key)?.view.things?.onRemove(key);
                }}
                onOpen={(key) => {
                  ownerOf(key)?.view.things?.onOpen?.(key);
                }}
                {...(onBlank === undefined || !isOpen ? {} : { onBlank })}
              />
            )}
            over={all.map(({ name = 'mark', view }) => (
              <Fragment key={name}>{view.over}</Fragment>
            ))}
            still={(at) =>
              all.map(({ name = 'mark', view }) => (
                <Fragment key={name}>{view.still?.(at)}</Fragment>
              ))
            }
          />
          {!isBeside && itemTools}
          <p role="status" class="visually-hidden">
            {said}
          </p>
        </div>
      </div>
    );
  }

  /** Only a file with fields has the choice. */
  function AtSave({ form, state, onState }: Pick<EditorProps, 'form' | 'state' | 'onState'>) {
    if (form?.kind !== 'fields') return null;
    return (
      <label class="choice at-save">
        <input
          type="checkbox"
          data-option="permanent"
          checked={state.parts.form.isPermanent}
          onChange={({ currentTarget: { checked: isPermanent } }) => {
            onState((now) => changePart(now, 'form', (before) => ({ ...before, isPermanent })));
          }}
        />
        {says('permanent')}
      </label>
    );
  }

  /** Undefined without a usable password, if one is to be set. */
  function input({ parts, finish: chosen }: EditorState): WorkInput | undefined {
    const wish = finishInput(chosen, parts);
    const work = { ...inputOf(parts), ...(wish && { finish: wish }) };
    if (!chosen.isLocked) return work;
    isAsked = finish.current === null;
    const newPassword = finish.current?.take();
    return newPassword === undefined ? undefined : { ...work, newPassword };
  }

  return {
    begin: beginWith(editorParts),
    Tool,
    AtSave,
    Finish: ({ state, onState }) => {
      const wasAsked = useRef(isAsked);
      isAsked = false;
      return (
        <Finish
          handle={finish}
          state={state.finish}
          parts={state.parts}
          onChange={(change) => {
            onState((now) => ({ ...now, finish: { ...now.finish, ...change } }));
          }}
          {...{ words, says }}
          isAsked={wasAsked.current}
        />
      );
    },
    Report: ({ report, onKeep }) =>
      report.type === 'finish' ? (
        <FinishReport {...{ report, locale, says, onKeep }} kinds={words.kinds} />
      ) : (
        <LinesReport {...{ report, locale, says }} />
      ),
    input,
    keeping: (state, kinds) => ({
      ...state,
      finish: { ...state.finish, kept: [...new Set([...state.finish.kept, ...kinds])] },
    }),
    problem: ({ parts, finish: chosen }, pages, adding) =>
      adding?.locked !== undefined
        ? says('addLocked')
        : isUnfinished(parts.line) &&
            pages?.items.some((item) => item.page === parts.line.open?.page) === true
          ? says('lineUnfinished')
          : hasWork(parts) ||
              countOf(chosen) > 0 ||
              pages === undefined ||
              isRearranged(pages) ||
              isTurned(pages)
            ? undefined
            : says('needsOne'),
  };
}
