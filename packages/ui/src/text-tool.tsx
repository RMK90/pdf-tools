import { marks, type FormInfo } from '@pdf-tools/pdf-core';
import { longDate, type MessageKey } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Chips } from './chips.tsx';
import {
  HistoryIcons,
  HistoryTools,
  letterOf,
  undoKeys,
  type HistoryEdit,
} from './history-tools.tsx';
import type { Thumbnail, ToolModel } from './model.ts';
import { NumberInput } from './number-input.tsx';
import { PageStage } from './page-stage.tsx';
import type { PageShape, PagesState } from './pages.ts';
import { ItemTools, PlacedItems } from './placed-items.tsx';
import { moveBox, scaleBox, type Box } from './placement.ts';
import {
  alignments,
  amend,
  boxOf,
  change,
  fitted,
  MAX_ITEMS,
  MAX_LETTERS,
  newItem,
  pictureOf,
  realigned,
  resized,
  sideOf,
  SIZES,
  TEXT_COLOURS,
  undoText,
  upsert,
  type Extent,
  type ItemStyle,
  type Spot,
  type TextBox,
  type TextColour,
  type TextItem,
  type TextState,
} from './text-items.ts';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly form: FormInfo | undefined;
  readonly state: TextState;
  readonly onChange: (change: (state: TextState) => TextState) => void;
  readonly together?: WithPages;
}

/** Where the order of the pages is changed in the same tool (docs/tools/edit-pdf.md). */
export interface WithPages {
  /** The pages as they follow each other now, by number from 0. */
  readonly order: readonly number[];
  /** The steps of both, in place of those of the texts alone. */
  readonly history: { readonly past: readonly unknown[]; readonly future: readonly unknown[] };
  /** Returns whether it was a step of the texts. The pages say themselves what became of them. */
  readonly onHistory: (edit: HistoryEdit) => boolean;
  /** The pages, in a column before the stage. */
  readonly column?: ComponentChildren;
  /** The same among the options, where there is no room for a column. */
  readonly folded?: ComponentChildren;
}

const KINDS = ['text', ...marks, 'date'] as const;
type Kind = (typeof KINDS)[number];
const NAMES = {
  text: 'text.text',
  tick: 'text.tick',
  cross: 'text.cross',
  dot: 'text.dot',
  date: 'sign.date',
} as const satisfies Record<Kind, MessageKey>;
const colourNames = Object.keys(TEXT_COLOURS) as TextColour[];
/** Longest side of the pictures on the stage, sharp at the largest zoom of most screens. */
const PIXELS = { text: 900, mark: 160 } as const;
/** Pictures kept of things on other pages. */
const MAX_PICTURES = 60;

interface Drawn {
  readonly picture?: Thumbnail;
  readonly extent?: Extent;
  readonly hasFailed?: boolean;
}

let lastKey = 0;

/** Puts text, marks and dates on pages, where people click. */
export function TextTool({ model, pages, form, state, onChange, together }: Props) {
  const { locale, t } = useLanguage();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<Kind>('text');
  const [style, setStyle] = useState<ItemStyle>({
    size: 12,
    colour: 'black',
    align: 'start',
    isBold: false,
    hasPaper: false,
  });
  const [selected, setSelected] = useState<number>();
  /** The box that is being typed in. It joins the others with its first letter. */
  const [draft, setDraft] = useState<TextBox>();
  const [isFull, setIsFull] = useState(false);
  const [said, setSaid] = useState('');
  const { items, page } = state;
  const shape = pages.shapes[page];
  const { drawn, failed } = usePictures(model, state, draft?.key, pages, onChange);

  const focusNext = useRef<number>(undefined);
  useEffect(() => {
    if (focusNext.current === undefined) return;
    const item = root.current?.querySelector<HTMLElement>(
      `[data-placed="${String(focusNext.current)}"]`,
    );
    if (item === null || item === undefined) return;
    focusNext.current = undefined;
    // Not when people went on to something else meanwhile.
    if (document.activeElement === document.body || document.activeElement === null) item.focus();
    else if (root.current?.contains(document.activeElement) === true) item.focus();
  });

  const extentOf = (item: TextItem) => drawn.get(pictureOf(item).name)?.extent;
  const current = items.find(({ key }) => key === selected);
  const shownStyle: ItemStyle = { ...style, ...current, ...draft };

  const add = (at: Spot) => {
    if (shape === undefined) return;
    if (items.length >= MAX_ITEMS) {
      setIsFull(true);
      return;
    }
    const key = ++lastKey;
    const item = newItem(kind === 'date' ? 'text' : kind, key, page, at, style, shape);
    if (item.kind === 'text' && kind === 'text') {
      setSelected(undefined);
      setDraft(item);
      return;
    }
    const made =
      item.kind === 'text'
        ? fitted(
            {
              ...item,
              text: longDate(locale, new Date()),
            },
            shape,
          )
        : item;
    onChange((before) => change(before, upsert(before.items, made)));
    setSelected(key);
    focusNext.current = key;
    const position = together === undefined ? page : together.order.indexOf(page);
    setSaid(t('sign.placed', { page: position + 1 }));
  };
  const addInTheMiddle = () => {
    const [scroller, stage] = ['.stage-scroller', '.stage'].map((name) =>
      root.current?.querySelector(name)?.getBoundingClientRect(),
    );
    if (scroller === undefined || stage === undefined || shape === undefined) return;
    const middle = (from: number, to: number, start: number, length: number) =>
      ((Math.max(from, start) + Math.min(to, start + length)) / 2 - start) / length;
    add({
      x: middle(scroller.left, scroller.right, stage.left, stage.width) * shape.width,
      y: middle(scroller.top, scroller.bottom, stage.top, stage.height) * shape.height,
    });
  };

  const type = (text: string) => {
    if (draft === undefined || shape === undefined) return;
    // Until it has a letter, a box has no direction, and grows from where the page was clicked.
    const typed = fitted({ ...draft, text }, shape);
    setDraft({ ...typed, at: text.trim() === '' ? draft.at : typed.at });
    const isEmpty = text.trim() === '';
    onChange((before) => {
      const others = before.items.filter(({ key }) => key !== typed.key);
      if (isEmpty && others.length === before.items.length) return before;
      const after = isEmpty ? others : upsert(before.items, typed);
      return change(before, after, `type ${String(typed.key)}`);
    });
  };
  const stopTyping = (goesToItem: boolean) => {
    if (draft === undefined) return;
    setDraft(undefined);
    settle();
    if (draft.text.trim() === '') return;
    setSelected(draft.key);
    if (goesToItem) focusNext.current = draft.key;
  };
  const open = (key: number) => {
    const item = items.find((one) => one.key === key);
    if (item?.kind !== 'text') return;
    setSelected(key);
    setDraft(item);
  };

  const settle = () => {
    onChange((before) => ({ ...before, group: undefined }));
  };
  const alter = (item: TextItem, group?: string) => {
    onChange((before) => change(before, upsert(before.items, item), group));
  };
  const place = (key: number, box: Box) => {
    const item = items.find((one) => one.key === key);
    if (item !== undefined) alter(resized(item, box, extentOf(item)), `place ${String(key)}`);
  };
  const scale = (by: number) => {
    if (current === undefined || shape === undefined) return;
    const box = boxOf(current, extentOf(current));
    alter(resized(current, scaleBox(box, box.width * by, shape), extentOf(current)));
  };
  const remove = (key: number) => {
    onChange((before) =>
      change(
        before,
        before.items.filter((one) => one.key !== key),
      ),
    );
    setSelected(undefined);
    setIsFull(false);
    setSaid(t('sign.removed'));
    root.current?.querySelector<HTMLElement>('.stage-scroller')?.focus();
  };
  /** For what is chosen, and for whatever comes next. */
  const restyle = (wanted: Partial<ItemStyle>) => {
    setStyle((before) => ({ ...before, ...wanted }));
    if (current === undefined || shape === undefined) return;
    if (current.kind !== 'text') {
      if (wanted.colour === undefined && wanted.size === undefined) return;
      const { colour = current.colour, size = current.size } = wanted;
      alter({ ...current, colour, size });
      return;
    }
    const { align = current.align, ...others } = wanted;
    alter(fitted({ ...realigned(current, align, extentOf(current)), ...others }, shape));
  };
  /** Also while a box is typed in, which stays open. */
  const toggleBold = () => {
    const wanted = { isBold: !shownStyle.isBold };
    if (draft === undefined) {
      restyle(wanted);
      return;
    }
    const after = { ...draft, ...wanted };
    setStyle((before) => ({ ...before, ...wanted }));
    setDraft(after);
    // An empty box is not among the others yet.
    if (items.some(({ key }) => key === after.key)) alter(after);
  };
  const history = together?.history ?? state;
  const undo = (edit: HistoryEdit) => {
    const { type: way } = edit;
    if (history[way === 'undo' ? 'past' : 'future'].length === 0) return;
    setSelected(undefined);
    setIsFull(false);
    if (together === undefined) onChange((before) => undoText(before, way));
    const isOfTexts = together?.onHistory(edit) ?? true;
    setSaid(isOfTexts ? t(way === 'undo' ? 'pages.undone' : 'pages.redone') : '');
  };
  const undoNow = useRef(undo);
  undoNow.current = undo;
  /** A click that only ends the typing in a box does not begin another. */
  const endsTyping = useRef(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      undoKeys(event, (edit) => {
        undoNow.current(edit);
      });
    };
    const onPointerDown = () => {
      endsTyping.current = false;
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, { capture: true });
    };
  }, []);

  const nameOf = (item: TextItem) =>
    item.kind === 'text' ? t('text.item', { text: item.text }) : t(NAMES[item.kind]);
  const problem = isFull
    ? t('text.tooMany', { count: MAX_ITEMS })
    : failed
      ? t('sign.noLetters')
      : draft !== undefined && draft.text.length >= MAX_LETTERS
        ? t('text.full', { count: MAX_LETTERS })
        : undefined;
  const hasFields = form?.kind === 'fields';
  // Beside the pages there is less room for the options, and undo is for both.
  const hasColumn = together?.column !== undefined;
  const historyTools = <HistoryTools pages={history} onEdit={undo} />;
  return (
    <Workspace
      root={root}
      pages={together?.column}
      side={
        <>
          {' '}
          {together?.folded}
          {together !== undefined && !hasColumn && historyTools}
          {/* Both texts always take their room, so that the height says nothing about the file. */}
          <div class="text-notice">
            <p class="hint" data-shown={!hasFields} aria-hidden={hasFields}>
              {t('text.only')}
            </p>
            <p class="hint" data-shown={hasFields} aria-hidden={!hasFields}>
              {t('text.hasFields')}
            </p>
          </div>
          <Chips
            label={t('text.what')}
            chips={KINDS.map((one) => ({ value: one, label: t(NAMES[one]) }))}
            value={kind}
            onChange={setKind}
          />
          <div class="stage-tools">
            <button
              type="button"
              class="button"
              data-kind="plain"
              data-action="add-item"
              onClick={addInTheMiddle}
            >
              {t('text.add')}
            </button>
            <p class="hint">{t('text.how')}</p>
          </div>
          <div class="text-style">
            <NumberInput
              label={t('text.size')}
              value={Math.round(shownStyle.size * 10) / 10}
              min={SIZES.min}
              max={SIZES.max}
              isInteger={false}
              isInline
              whenEmpty={12}
              onChange={(size) => {
                restyle({ size });
              }}
            />
            <Chips
              label={t('text.colour')}
              chips={colourNames.map((one) => ({ value: one, label: t(`colour.${one}`) }))}
              value={shownStyle.colour}
              onChange={(colour) => {
                restyle({ colour });
              }}
            />
            <Chips
              label={t('text.align')}
              chips={alignments.map((one) => ({ value: one, label: t(`text.${one}`) }))}
              value={shownStyle.align}
              onChange={(align) => {
                restyle({ align });
              }}
            />
            <div class="text-looks">
              <button
                type="button"
                class="button"
                data-kind="plain"
                data-option="bold"
                aria-pressed={shownStyle.isBold}
                aria-keyshortcuts="Control+B Meta+B"
                onMouseDown={(event) => {
                  // The box that is being typed in keeps the focus, and phones their keyboard.
                  if (draft !== undefined) event.preventDefault();
                }}
                onClick={toggleBold}
              >
                {t('text.bold')}
              </button>
              <label class="choice">
                <input
                  type="checkbox"
                  data-option="paper"
                  checked={shownStyle.hasPaper}
                  aria-describedby={`${id}-paper`}
                  onChange={({ currentTarget }) => {
                    restyle({ hasPaper: currentTarget.checked });
                  }}
                />
                {t('text.paper')}
              </label>
              <p id={`${id}-paper`} class="hint choice-hint">
                {t('text.paperNote')}
              </p>
            </div>
          </div>
          <div role="alert">{problem !== undefined && <p class="problem">{problem}</p>}</div>
          {together === undefined && historyTools}
        </>
      }
      stage={
        <>
          {' '}
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            order={together?.order}
            tools={hasColumn ? <HistoryIcons pages={history} onEdit={undo} /> : undefined}
            help={
              <p>
                {t('stage.keys')} {t('text.keys')}
              </p>
            }
            first={{ step: 'first.add-text', isNeeded: items.length === 0 && draft === undefined }}
            onPage={(to) => {
              setSelected(undefined);
              onChange((before) => ({ ...before, page: to, group: undefined }));
            }}
          >
            {shape !== undefined && (
              <PlacedItems
                page={shape}
                selected={selected}
                hint={t('text.keys')}
                items={items
                  .filter((item) => item.page === page && item.key !== draft?.key)
                  .flatMap((item) => {
                    const { picture, extent, hasFailed } = drawn.get(pictureOf(item).name) ?? {};
                    if (item.kind === 'text' && extent === undefined) return [];
                    const box = boxOf(item, extent);
                    const isBad = hasFailed === true ? { hasProblem: true } : {};
                    return [{ key: item.key, box, picture, name: nameOf(item), ...isBad }];
                  })}
                onSelect={setSelected}
                onChange={place}
                onSettle={settle}
                onRemove={remove}
                onOpen={open}
                onBlank={(at) => {
                  if (endsTyping.current) {
                    endsTyping.current = false;
                    setSelected(undefined);
                  } else add(at);
                }}
              />
            )}
            {shape !== undefined && draft !== undefined && (
              <Typing
                key={draft.key}
                item={draft}
                page={shape}
                onText={type}
                onBold={toggleBold}
                onMeasured={(extent) => {
                  // Shown in this place until the engine has drawn the text.
                  const { name } = pictureOf(draft);
                  if (!drawn.has(name)) drawn.set(name, { extent });
                }}
                onDone={(byKey) => {
                  endsTyping.current = draft.text.trim() !== '';
                  stopTyping(byKey);
                }}
              />
            )}
          </PageStage>
          <ItemTools isShown={current !== undefined}>
            {(
              [
                [
                  'edit',
                  'text.edit',
                  () => {
                    open(current?.key ?? 0);
                  },
                  current?.kind === 'text',
                ],
                [
                  'smaller',
                  'sign.smaller',
                  () => {
                    scale(1 / 1.2);
                  },
                  current !== undefined,
                ],
                [
                  'larger',
                  'sign.larger',
                  () => {
                    scale(1.2);
                  },
                  current !== undefined,
                ],
                [
                  'remove',
                  'sign.remove',
                  () => {
                    remove(current?.key ?? 0);
                  },
                  current !== undefined,
                ],
              ] as const
            )
              .filter(([, , , isPossible]) => isPossible)
              .map(([action, label, act]) => (
                <button
                  key={action}
                  type="button"
                  class="button"
                  data-kind="plain"
                  data-item={action}
                  onClick={() => {
                    act();
                  }}
                >
                  {t(label)}
                </button>
              ))}
          </ItemTools>
          <p role="status" class="visually-hidden">
            {said}
          </p>
        </>
      }
    />
  );
}

/**
 * Pictures of what is on the page, drawn by the engine from what goes into the file. What is being
 * typed is not drawn: the browser shows it, so typing never waits for the engine.
 */
function usePictures(
  model: ToolModel,
  { items, page }: TextState,
  typing: number | undefined,
  { shapes }: PagesState,
  onChange: Props['onChange'],
) {
  const [drawn] = useState(() => new Map<string, Drawn>());
  const [asked] = useState(() => new Set<string>());
  const [, setCount] = useState(0);
  const shape = shapes[page];
  const here = items.filter((item) => item.page === page && item.key !== typing);
  const isShown = useRef(true);
  useEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
    };
  }, []);
  useEffect(() => {
    if (drawn.size > MAX_PICTURES) {
      const needed = new Set(here.map((item) => pictureOf(item).name));
      for (const name of [...drawn.keys()].filter((one) => !needed.has(one))) {
        drawn.delete(name);
        asked.delete(name);
      }
    }
    for (const item of here) {
      const { name, content, unit } = pictureOf(item);
      if (asked.has(name)) continue;
      asked.add(name);
      const fit = item.kind === 'text' ? PIXELS.text : PIXELS.mark;
      void model.drawStamp(content, fit).then((picture) => {
        if (!isShown.current) return;
        const extent = picture && ([picture.size[0] / unit, picture.size[1] / unit] as const);
        drawn.set(
          name,
          picture === undefined || extent === undefined
            ? { extent: [3, 1.6], ...drawn.get(name), hasFailed: true }
            : { picture, extent },
        );
        setCount((count) => count + 1);
        if (shape !== undefined && extent !== undefined && item.kind === 'text') {
          onChange((before) => amend(before, item.key, (one) => inside(one, extent, name, shape)));
        }
      });
    }
  });
  const failed = here.some((item) => drawn.get(pictureOf(item).name)?.hasFailed === true);
  return { drawn, failed };
}

/** Text that grew beyond the end of the page moves up. */
function inside(item: TextItem, extent: Extent, name: string, shape: PageShape): TextItem {
  if (pictureOf(item).name !== name) return item;
  const box = boxOf(item, extent);
  const moved = moveBox(box, { x: 0, y: 0 }, shape);
  // Places are rounded, which is no reason to move anything.
  if (Math.abs(moved.x - box.x) < 0.1 && Math.abs(moved.y - box.y) < 0.1) return item;
  return { ...item, at: { x: item.at.x + moved.x - box.x, y: moved.y } };
}

interface TypingProps {
  readonly item: TextBox;
  readonly page: PageShape;
  readonly onText: (text: string) => void;
  readonly onBold: () => void;
  /** Its size in multiples of the size of its letters. */
  readonly onMeasured: (extent: Extent) => void;
  readonly onDone: (byKey: boolean) => void;
}

/** The box people type in, as large as its text, with the letters that the file will have. */
function Typing({ item, page, onText, onBold, onMeasured, onDone }: TypingProps) {
  const { t } = useLanguage();
  const box = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const field = area.current;
    field?.focus({ preventScroll: true });
    field?.setSelectionRange(field.value.length, field.value.length);
  }, []);
  const share = (part: number, whole: number) => `${String((part / whole) * 100)}%`;
  const side = sideOf(item);
  return (
    <div
      ref={box}
      class="typing"
      data-side={side === 0.5 ? 'middle' : side === 1 ? 'end' : 'start'}
      data-paper={item.hasPaper}
      style={{
        ...(side === 1
          ? { insetInlineEnd: share(page.width - item.at.x, page.width) }
          : { insetInlineStart: share(item.at.x, page.width) }),
        insetBlockStart: share(item.at.y, page.height),
        maxInlineSize: share(item.wrap, page.width),
        fontSize: `${String((item.size / page.width) * 100)}cqi`,
        textAlign: item.align,
        fontWeight: item.isBold ? 700 : 400,
        color: `rgb(${TEXT_COLOURS[item.colour].map((part) => Math.round(part * 255)).join(' ')})`,
      }}
    >
      {/* Gives the box its size. The mark at the end keeps an empty last line. */}
      <span aria-hidden="true" class="typing-size">
        {item.text}&#8203;
      </span>
      <textarea
        ref={area}
        dir="auto"
        rows={1}
        aria-label={t('text.typing')}
        autocomplete="off"
        spellcheck={false}
        maxLength={MAX_LETTERS}
        value={item.text}
        onInput={({ currentTarget }) => {
          onText(currentTarget.value);
        }}
        onKeyDown={(event) => {
          const isShortcut = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
          if (isShortcut && letterOf(event) === 'b') {
            // Firefox would open its bookmarks.
            event.preventDefault();
            if (!event.repeat) onBold();
            return;
          }
          if (event.key !== 'Escape' || event.isComposing) return;
          event.preventDefault();
          onDone(true);
        }}
        onBlur={() => {
          const own = box.current?.getBoundingClientRect();
          const stage = box.current?.parentElement?.getBoundingClientRect();
          if (own !== undefined && stage !== undefined && stage.width > 0) {
            const letter = (item.size * stage.width) / page.width;
            onMeasured([own.width / letter, own.height / letter]);
          }
          onDone(false);
        }}
      />
    </div>
  );
}
