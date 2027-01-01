import { marks, type FormInfo } from '@pdf-tools/pdf-core';
import { longDate, type MessageKey } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Chips } from './chips.tsx';
import { useFocusPlaced } from './focus-placed.ts';
import { HistoryTools, letterOf, useUndoKeys, type HistoryEdit } from './history-tools.tsx';
import type { Thumbnail, ToolModel } from './model.ts';
import { NumberInput } from './number-input.tsx';
import { PageStage } from './page-stage.tsx';
import type { PageShape, PagesState, Rotation } from './pages.ts';
import { ItemTools, PlacedItems, StillItems } from './placed-items.tsx';
import { freePlace, middleOf, moveBox, newKey, scaleBox, type Box } from './placement.ts';
import { seenPart } from './seen-part.ts';
import type { StageSetup, StageView } from './stage-view.ts';
import type { Change } from './use-holding.ts';
import {
  alignments,
  amend,
  boxOf,
  change,
  duplicateText,
  fitted,
  LINE_HEIGHT,
  MAX_ITEMS,
  MAX_LETTERS,
  newItem,
  pictureOf,
  realigned,
  resized,
  retyped,
  sideOf,
  SIZES,
  TEXT_COLOURS,
  undoText,
  upsert,
  widened,
  wordsOf,
  type Extent,
  type ItemStyle,
  type Spot,
  type TextBox,
  type TextColour,
  type TextItem,
  type TextState,
} from './text-items.ts';
import { turnedStyle } from './picture.tsx';
import { useLanguage } from './text.tsx';
import {
  onPage,
  ownBox,
  pageOf,
  placedOn,
  seenBox,
  seenPage,
  turnShape,
  type TurnedPage,
} from './turned.ts';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly form: FormInfo | undefined;
  readonly state: TextState;
  readonly onChange: (change: (state: TextState) => TextState) => void;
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
/** Room for a text of a few words, which has none yet. In shares of the size of its letters. */
const FIRST_EXTENT = [10, LINE_HEIGHT] as const;
/** Pictures kept of things on other pages. */
const MAX_PICTURES = 60;

interface Drawn {
  readonly picture?: Thumbnail;
  readonly extent?: Extent;
  readonly hasFailed?: boolean;
}

interface TextsSetup extends StageSetup, Pick<Props, 'state' | 'onChange'> {}

/** Text, marks and dates on the page that is open, where people click. */
export function useTexts({
  model,
  pages,
  root,
  selected,
  onSelect: setSelected,
  isOpen,
  positionOf,
  say: setSaid,
  surroundings,
  state,
  onChange,
}: TextsSetup): StageView & {
  /** Begins a text there, whatever is chosen to be added. */
  readonly typeAt: (at: Spot) => void;
  /** What a click on the page adds. */
  readonly adds: Kind;
} {
  const { locale, t } = useLanguage();
  const id = useId();
  const [kind, setKind] = useState<Kind>('text');
  const [style, setStyle] = useState<ItemStyle>({
    size: 12,
    colour: 'black',
    align: 'start',
    isBold: false,
    hasPaper: false,
  });
  /** The box that is being typed in. It joins the others with its first letter. */
  const [draft, setDraft] = useState<TextBox>();
  const [isFull, setIsFull] = useState(false);
  const { items, page } = state;
  /** The page as it is turned now. What lies there counts from the page as it was turned before. */
  const shape = seenPage(pages, page);
  const { drawn, failed, ask, stills } = usePictures(model, state, draft?.key, pages, onChange);

  const focusPlaced = useFocusPlaced(root, isOpen);
  /** Of a text whose side is pulled, in multiples of the size of its letters. */
  const pulledHeight = useRef<number>(undefined);

  const extentOf = (item: TextItem) => drawn.get(pictureOf(item).name)?.extent;
  /** On the page that is open, unless another is given. */
  const seen = (item: TextItem, extent = extentOf(item), on = shape) => {
    const box = boxOf(item, extent);
    return on === undefined ? { box, turn: 0 as const } : seenBox(item, box, on);
  };
  const itemsOn = (at: number, on = shape) =>
    items
      .filter((item) => item.page === at && item.key !== draft?.key)
      .flatMap((item) => {
        const { picture, extent, hasFailed } = drawn.get(pictureOf(item).name) ?? {};
        if (item.kind === 'text' && extent === undefined) return [];
        const isBad = hasFailed === true ? { hasProblem: true } : {};
        const { box, turn } = seen(item, extent, on);
        const own = { key: item.key, box, turn, picture, name: nameOf(item), ...isBad };
        if (item.kind !== 'text' || on === undefined) return [own];
        const pictureBox =
          item.width === undefined ? undefined : seenBox(item, wordsOf(item, extent), on).box;
        // On a page that was turned since, its sides are no longer left and right.
        const sides = {
          widened: (wide: Box) => (
            <Words
              item={widened(item, wide)}
              page={on}
              onMeasured={(height) => {
                pulledHeight.current = height / item.size;
              }}
            />
          ),
        };
        return [{ ...own, pictureBox, ...(turn === 0 ? sides : {}) }];
      });
  const current = items.find(({ key }) => key === selected);
  const shownStyle: ItemStyle = { ...style, ...current, ...draft };

  const add = (at: Spot, what = kind) => {
    if (shape === undefined) return;
    if (items.length >= MAX_ITEMS) {
      setIsFull(true);
      return;
    }
    const key = newKey();
    const item = {
      ...newItem(what === 'date' ? 'text' : what, key, page, at, style, shape),
      ...placedOn(shape),
    };
    if (item.kind === 'text' && what === 'text') {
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
    focusPlaced(key);
    setSaid(t('sign.placed', { page: positionOf(page) + 1 }));
  };
  const addInTheMiddle = () => {
    if (shape === undefined) return;
    const view = seenPart(root.current, shape);
    const { taken = [], around } = surroundings?.() ?? {};
    // The one that is typed in lies with none of the parts.
    const own = items.filter((item) => item.page === page).map((item) => seen(item).box);
    const at = middleOf(view ?? { x: 0, y: 0, ...shape });
    const box = boxOf(
      newItem(kind === 'date' ? 'text' : kind, 0, page, at, style, shape),
      FIRST_EXTENT,
    );
    const wanted = { ...box, x: at.x - box.width / 2 };
    const free = freePlace(wanted, shape, { taken: [...own, ...taken], around, view });
    add(
      kind === 'text' || kind === 'date'
        ? { x: free.x + sideOf({ text: '', align: style.align }) * free.width, y: middleOf(free).y }
        : middleOf(free),
    );
  };

  const type = (text: string) => {
    if (draft === undefined || shape === undefined) return;
    // Until it has a letter, a box has no direction, and grows from where the page was clicked.
    const typed = fitted(retyped(draft, text), pageOf(draft, shape));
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
    if (goesToItem) focusPlaced(draft.key);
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
  const place = (key: number, box: Box, { page: to = page, isWidth = false }: Change) => {
    const item = items.find((one) => one.key === key);
    if (item === undefined || shape === undefined) return;
    if (to !== page) {
      const on = seenPage(pages, to);
      if (on !== undefined) moveTo(item, box, to, on);
      return;
    }
    if (isWidth && item.kind === 'text') {
      const after = widened(item, box);
      const { name } = pictureOf(after);
      // Shown as the browser has it until the engine has drawn it.
      const height = pulledHeight.current ?? box.height / item.size;
      if (!drawn.has(name)) drawn.set(name, { extent: [box.width / item.size, height] });
      alter(after, `place ${String(key)}`);
      return;
    }
    alter(resized(item, ownBox(item, box, shape), extentOf(item)), `place ${String(key)}`);
  };
  /** Put down on another page, upright as it was seen on this one. */
  const moveTo = (item: TextItem, box: Box, to: number, on: TurnedPage) => {
    if (shape === undefined) return;
    const { turn } = seen(item);
    const there = onPage(item, to, on, turn);
    alter(resized(there, ownBox(there, box, on), extentOf(item)), `place ${String(item.key)}`);
  };
  const scale = (by: number) => {
    if (current === undefined || shape === undefined) return;
    const { box } = seen(current);
    const scaled = ownBox(current, scaleBox(box, box.width * by, shape), shape);
    alter(resized(current, scaled, extentOf(current)));
  };
  const remove = (key: number) => {
    onChange((before) =>
      change(
        before,
        before.items.filter((one) => one.key !== key),
      ),
    );
    setSelected(undefined);
    setSaid(t('sign.removed'));
    root.current?.querySelector<HTMLElement>('.stage-scroller')?.focus();
  };
  const duplicate = (key: number) => {
    const item = items.find((one) => one.key === key);
    if (item === undefined || shape === undefined) return;
    if (items.length >= MAX_ITEMS) {
      setIsFull(true);
      return;
    }
    const copy = newKey();
    const own = pageOf(item, shape);
    onChange((before) => duplicateText(before, key, copy, extentOf(item), own));
    setSelected(copy);
    focusPlaced(copy);
    setSaid(t('sign.placed', { page: positionOf(page) + 1 }));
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
    const own = pageOf(current, shape);
    alter(fitted({ ...realigned(current, align, extentOf(current)), ...others }, own));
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
  /** A click that only ends the typing in a box does not begin another. */
  const endsTyping = useRef(false);
  useEffect(() => {
    const onPointerDown = () => {
      endsTyping.current = false;
    };
    document.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, { capture: true });
    };
  }, []);

  const nameOf = (item: TextItem) =>
    item.kind === 'text' ? t('text.item', { text: item.text }) : t(NAMES[item.kind]);
  const problem =
    isFull && items.length >= MAX_ITEMS
      ? t('text.tooMany', { count: MAX_ITEMS })
      : failed
        ? t('sign.noLetters')
        : draft !== undefined && draft.text.length >= MAX_LETTERS
          ? t('text.full', { count: MAX_LETTERS })
          : undefined;
  return {
    options: (
      <>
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
      </>
    ),
    things: {
      items: itemsOn(page),
      onChange: place,
      onSettle: settle,
      onRemove: remove,
      onDuplicate: duplicate,
      onOpen: open,
      hint: t('text.keys'),
    },
    still: (at) => {
      const on = seenPage(pages, at);
      if (on === undefined) return false;
      return (
        <StillTexts
          stills={stills}
          page={at}
          onSeen={() => {
            ask(items.filter((item) => item.page === at));
          }}
        >
          <StillItems items={itemsOn(at, on)} page={on} />
        </StillTexts>
      );
    },
    onBlank: (at) => {
      if (endsTyping.current) {
        endsTyping.current = false;
        setSelected(undefined);
      } else add(at);
    },
    onPlace: addInTheMiddle,
    over: shape !== undefined && draft !== undefined && (
      <Typing
        key={draft.key}
        item={draft}
        page={pageOf(draft, shape)}
        turn={seen(draft).turn}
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
    ),
    tools: current !== undefined && (
      <>
        {(
          [
            [
              'edit',
              'text.edit',
              () => {
                open(current.key);
              },
              current.kind === 'text',
            ],
            [
              'smaller',
              'sign.smaller',
              () => {
                scale(1 / 1.2);
              },
              true,
            ],
            [
              'larger',
              'sign.larger',
              () => {
                scale(1.2);
              },
              true,
            ],
            [
              'remove',
              'sign.remove',
              () => {
                remove(current.key);
              },
              true,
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
      </>
    ),
    problem,
    first: { step: 'first.add-text', isNeeded: items.length === 0 && draft === undefined },
    help: t('text.keys'),
    adds: kind,
    typeAt: (at) => {
      setKind('text');
      add(at, 'text');
    },
  };
}

/** Puts text, marks and dates on pages. */
export function TextTool({ model, pages, form, state, onChange }: Props) {
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number>();
  const [said, setSaid] = useState('');
  const { page } = state;
  const shape = pages.shapes[page];
  const { options, things, over, onBlank, onPlace, tools, problem, first, help } = useTexts({
    ...{ model, pages, root, selected, state, onChange },
    onSelect: setSelected,
    positionOf: (at) => at,
    say: setSaid,
  });
  const undo = ({ type: way }: HistoryEdit) => {
    if (state[way === 'undo' ? 'past' : 'future'].length === 0) return;
    setSelected(undefined);
    onChange((before) => undoText(before, way));
    setSaid(t(way === 'undo' ? 'pages.undone' : 'pages.redone'));
  };
  useUndoKeys(undo);
  const hasFields = form?.kind === 'fields';
  return (
    <Workspace
      root={root}
      side={
        <>
          {/* Both texts always take their room, so that the height says nothing about the file. */}
          <div class="text-notice">
            <p class="hint" data-shown={!hasFields} aria-hidden={hasFields}>
              {t('text.only')}
            </p>
            <p class="hint" data-shown={hasFields} aria-hidden={!hasFields}>
              {t('text.hasFields')}
            </p>
          </div>
          {options}
          <div role="alert">{problem !== undefined && <p class="problem">{problem}</p>}</div>
          <HistoryTools pages={state} onEdit={undo} />
        </>
      }
      stage={
        <>
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            help={
              <p>
                {t('stage.keys')} {help}
              </p>
            }
            first={first}
            onPage={(to) => {
              setSelected(undefined);
              onChange((before) => ({ ...before, page: to, group: undefined }));
            }}
          >
            {shape !== undefined && things !== undefined && (
              <PlacedItems
                page={shape}
                selected={selected}
                onSelect={setSelected}
                {...things}
                {...(onBlank === undefined ? {} : { onBlank })}
                {...(onPlace === undefined ? {} : { onPlace })}
              />
            )}
            {over}
          </PageStage>
          <ItemTools isShown={tools !== false}>{tools}</ItemTools>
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
  pages: PagesState,
  onChange: Props['onChange'],
) {
  const [drawn] = useState(() => new Map<string, Drawn>());
  const [asked] = useState(() => new Set<string>());
  /** Pages in view that are not open. */
  const [stills] = useState(() => new Set<number>());
  const [, setCount] = useState(0);
  const here = items.filter((item) => item.page === page && item.key !== typing);
  const isShown = useRef(true);
  useEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
    };
  }, []);
  const ask = (wanted: readonly TextItem[]) => {
    if (drawn.size > MAX_PICTURES) {
      const seen = items.filter((item) => item.page === page || stills.has(item.page));
      const needed = new Set([...seen, ...wanted].map((item) => pictureOf(item).name));
      for (const name of [...drawn.keys()].filter((one) => !needed.has(one))) {
        drawn.delete(name);
        asked.delete(name);
      }
    }
    for (const item of wanted) {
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
        const shape = seenPage(pages, item.page);
        if (shape !== undefined && extent !== undefined && item.kind === 'text') {
          const own = pageOf(item, shape);
          onChange((before) => amend(before, item.key, (one) => inside(one, extent, name, own)));
        }
      });
    }
  };
  useEffect(() => {
    ask(here);
  });
  const failed = here.some((item) => drawn.get(pictureOf(item).name)?.hasFailed === true);
  return { drawn, failed, ask, stills };
}

/** Asks for the pictures of a page that is in view and not open. */
function StillTexts({
  stills,
  page,
  onSeen,
  children,
}: {
  readonly stills: Set<number>;
  readonly page: number;
  readonly onSeen: () => void;
  readonly children: ComponentChildren;
}) {
  useEffect(() => {
    stills.add(page);
    return () => {
      stills.delete(page);
    };
  }, [stills, page]);
  useEffect(onSeen);
  return children;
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

/** The words of a box as the browser sets them, in the letters that the file will have. */
function Words({
  item: { text, size, align, isBold, hasPaper, colour },
  page,
  onMeasured,
}: {
  readonly item: TextBox;
  readonly page: PageShape;
  /** Its height, in points. */
  readonly onMeasured: (height: number) => void;
}) {
  const own = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const width = own.current?.closest('.placed-layer')?.clientWidth ?? 0;
    if (own.current !== null && width > 0)
      onMeasured((own.current.offsetHeight * page.width) / width);
  });
  return (
    <span
      ref={own}
      class="words"
      data-paper={hasPaper}
      style={{
        fontSize: `${String((size / page.width) * 100)}cqi`,
        textAlign: align,
        fontWeight: isBold ? 700 : 400,
        color: cssOf(colour),
      }}
    >
      {text}
    </span>
  );
}

const cssOf = (colour: TextColour) =>
  `rgb(${TEXT_COLOURS[colour].map((part) => Math.round(part * 255)).join(' ')})`;

interface TypingProps {
  readonly item: TextBox;
  /** As it was turned when the box was put there. */
  readonly page: PageShape;
  /** How far it was turned since. */
  readonly turn: Rotation;
  readonly onText: (text: string) => void;
  readonly onBold: () => void;
  /** Its size in multiples of the size of its letters. */
  readonly onMeasured: (extent: Extent) => void;
  readonly onDone: (byKey: boolean) => void;
}

/** The box people type in, as large as its text, with the letters that the file will have. */
function Typing({ item, page, turn, onText, onBold, onMeasured, onDone }: TypingProps) {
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
  const typing = (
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
        ...(item.width === undefined ? {} : { inlineSize: share(item.width, page.width) }),
        fontSize: `${String((item.size / page.width) * 100)}cqi`,
        textAlign: item.align,
        fontWeight: item.isBold ? 700 : 400,
        color: cssOf(item.colour),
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
            // As they are on the screen, where the text may lie on its side.
            const [measured, around] = [turnShape(own, turn), turnShape(stage, turn)];
            const letter = (item.size * around.width) / page.width;
            onMeasured([measured.width / letter, measured.height / letter]);
          }
          onDone(false);
        }}
      />
    </div>
  );
  if (turn === 0) return typing;
  return (
    <div class="turned typing-page" style={turnedStyle(turn, turnShape(page, turn))}>
      {typing}
    </div>
  );
}
