import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import { Fragment } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { EditorMode, EditorProps } from '../editor-mode.ts';
import { HistoryIcons, useUndoKeys, type HistoryEdit } from '../history-tools.tsx';
import { useIsBeside } from '../media.ts';
import { PageStage } from '../page-stage.tsx';
import type { PageEdit } from '../pages.ts';
import { ItemTools, PlacedItems } from '../placed-items.tsx';
import { useSigning } from '../sign-tool.tsx';
import type { StageSetup, StageView } from '../stage-view.ts';
import { useTexts } from '../text-tool.tsx';
import { useLanguage } from '../text.tsx';
import { seenPage } from '../turned.ts';
import { isRearranged, isTurned } from '../unchanged.ts';
import { EditorBar } from './bar.tsx';
import { pageAfter } from './open-page.ts';
import { useFormTab } from './form-tab.tsx';
import { LinesReport } from './line-report.tsx';
import { useLines } from './line-tab.tsx';
import { hasChangedLines, isUnfinished } from './line-state.ts';
import { usePagesTab } from './pages-tab.tsx';
import { editorParts, hasWork, inputOf, type PartName, type PartStates } from './parts.ts';
import { beginWith, changePart, openPage, pagesChanged, step, turnOf, type Turn } from './steps.ts';

/** In the order of the bar. */
const TABS = ['text', 'sign', 'pages', 'form'] as const satisfies readonly Turn[];
type Tab = (typeof TABS)[number];
const LABELS: Record<Tab, string> = {
  text: 'tabText',
  sign: 'tabSign',
  pages: 'pages',
  form: 'tabForm',
};

const topOf = (root: Element | null) => root?.querySelector('.stage')?.getBoundingClientRect().top;

/**
 * Several kinds of work on one file, with one undo and one save (docs/tools/edit-pdf.md). This is the
 * frame: the bar, the strip with the options, the page and the small pages. What a tab adds comes from
 * its hook, a `StageView`, and its state from `editorParts`.
 */
export function editorMode(
  locale: Locale,
  { says: own }: ToolLabels,
  setup: PageGridSetup,
): EditorMode {
  const says = createSays(locale, own);

  function Tool({ model, pages, form, state, onState }: EditorProps) {
    const { t } = useLanguage();
    const isBeside = useIsBeside();
    const root = useRef<HTMLDivElement>(null);
    const [tab, setTab] = useState<Tab>('text');
    const [isUp, setIsUp] = useState(false);
    const [stripHeight, setStripHeight] = useState<number>();
    const [selected, setSelected] = useState<number>();
    const [said, setSaid] = useState('');
    const { page } = state;
    const shape = seenPage(pages, page);
    const order = pages.items.map((item) => item.page);

    const common: StageSetup = {
      ...{ model, pages, root, selected },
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
    const open = (to: number) => {
      setSelected(undefined);
      onState((now) => openPage(now, to));
    };
    /** Where the page stood on the screen before a press on it, whose options may take more room above it. */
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
      onOpen: () => {
        setSelected(undefined);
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
      still: lines.still,
      onBlank: (at) => {
        if (!lines.takesClick()) text.onBlank?.(at);
      },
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
    const { column, ...pagesView } = usePagesTab({
      ...{ model, pages, setup, page, keys: says('keys') },
      onOpen: open,
      onEdit: editPages,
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
    const views: Record<Tab, StageView> = { text: textView, sign, pages: pagesView, form: fields };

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
    // Another page is shown from its top.
    useLayoutEffect(() => {
      root.current?.querySelector('.stage-scroller')?.scrollTo({ top: 0 });
    }, [page]);

    const all = TABS.map((name) => ({ name, view: views[name] }));
    const ownerOf = (key: number) =>
      all.find(({ view }) => view.things?.items.some((item) => item.key === key) === true);
    const { options, onBlank, first = textView.first, help } = views[tab];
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
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            turn={shape?.by ?? 0}
            order={order}
            tools={<HistoryIcons pages={state} onEdit={undo} />}
            // It is about keys, and a phone needs the room.
            help={
              isBeside ? (
                <p>
                  {t('stage.keys')} {help}
                </p>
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
                  leastHeight={stripHeight}
                >
                  {options}
                  {isBeside && itemTools}
                </EditorBar>
                <p class="hint editor-note">{lines.note}</p>
                <div role="alert">{problem !== undefined && <p class="problem">{problem}</p>}</div>
              </>
            }
            onPage={open}
          >
            {shape !== undefined && (
              <PlacedItems
                page={shape}
                selected={selected}
                items={all.flatMap(({ view }) => view.things?.items ?? [])}
                {...(help === undefined ? {} : { hint: help })}
                onSelect={(key) => {
                  if (key !== selected) keepPlace();
                  setSelected(key);
                  const owner = ownerOf(key);
                  if (owner !== undefined) follow(owner.name);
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
                {...(onBlank === undefined ? {} : { onBlank })}
              />
            )}
            {all.map(({ name, view }) => (
              <Fragment key={name}>{view.over}</Fragment>
            ))}
          </PageStage>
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

  return {
    begin: beginWith(editorParts),
    Tool,
    AtSave,
    Report: ({ report }) => <LinesReport {...{ report, locale, says }} />,
    input: ({ parts }) => inputOf(parts),
    problem: ({ parts }, pages) =>
      isUnfinished(parts.line) &&
      pages?.items.some((item) => item.page === parts.line.open?.page) === true
        ? says('lineUnfinished')
        : hasWork(parts) || pages === undefined || isRearranged(pages) || isTurned(pages)
          ? undefined
          : says('needsOne'),
  };
}
