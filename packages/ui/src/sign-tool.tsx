import { longDate } from '@pdf-tools/i18n/words';
import type { RemoteContent } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Chips } from './chips.tsx';
import { Picture } from './picture.tsx';
import { useFocusPlaced } from './focus-placed.ts';
import { inkContent, smoothStroke, type Point } from './ink.ts';
import type { StampInput, Thumbnail, ToolModel } from './model.ts';
import { PageStage } from './page-stage.tsx';
import type { PagesState } from './pages.ts';
import { ItemTools, PlacedItems, StillItems } from './placed-items.tsx';
import { PicturePicker } from './picture-picker.tsx';
import { besideBox, firstPlace, newKey, scaleBox, type Box } from './placement.ts';
import { seenPart } from './seen-part.ts';
import type { StageSetup, StageView } from './stage-view.ts';
import { useLanguage } from './text.tsx';
import {
  ownBox,
  placedOn,
  placeInFile,
  seenBox,
  seenPage,
  onPage,
  turnedFor,
  type OnPage,
} from './turned.ts';
import type { Change } from './use-holding.ts';
import { Workspace } from './workspace.tsx';

/** Something that was drawn, typed or chosen, and can go on any number of pages. */
interface Made {
  readonly id: number;
  readonly kind: 'signature' | 'date';
  readonly content: RemoteContent;
  readonly picture: Thumbnail;
  readonly size: readonly [width: number, height: number];
}

interface Placement extends OnPage {
  readonly key: number;
  readonly made: number;
  readonly page: number;
  /** On the page as it was turned when this was put there. */
  readonly box: Box;
}

export interface SignState {
  /** Lives as long as the page is open, and is stored nowhere. */
  readonly made: readonly Made[];
  readonly placed: readonly Placement[];
  readonly page: number;
  /** Something was put into its place. */
  readonly hasMoved: boolean;
  /** What was placed before, for the editor, which can undo. They hold places, never a signature. */
  readonly past: readonly (readonly Placement[])[];
  readonly future: readonly (readonly Placement[])[];
  /** Changes of one group are one step, such as a drag. */
  readonly group: string | undefined;
}

export const emptySigning: SignState = {
  ...{ made: [], placed: [], page: 0, hasMoved: false },
  ...{ past: [], future: [], group: undefined },
};

const MAX_STEPS = 100;

export function changePlaced(
  state: SignState,
  placed: readonly Placement[],
  group?: string,
): SignState {
  const isSame = group !== undefined && group === state.group;
  const past = isSame ? state.past : [...state.past, state.placed].slice(-MAX_STEPS);
  return { ...state, placed, past, future: [], group };
}

/** What was made stays at hand, to be placed again. */
export function undoSigning(state: SignState, way: 'undo' | 'redo'): SignState {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const placed = state[from].at(-1);
  if (placed === undefined) return state;
  const [old, now] = [new Set(state.placed), new Set(placed)];
  const changed = placed.find((one) => !old.has(one)) ?? state.placed.find((one) => !now.has(one));
  return {
    ...state,
    placed,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], state.placed],
    group: undefined,
    page: changed?.page ?? state.page,
  };
}

/** What the work needs: each thing once, and all its places. */
export function signingInput({ made, placed }: SignState): StampInput {
  const used = made.filter(({ id }) => placed.some((one) => one.made === id));
  return {
    contents: used.map(({ content }) => content),
    places: placed.map(({ made: id, page, box, on }) => ({
      content: used.findIndex((one) => one.id === id),
      page,
      ...placeInFile(on === undefined ? {} : { on }, box),
      size: [box.width, box.height] as const,
    })),
  };
}

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly state: SignState;
  readonly onChange: (change: (state: SignState) => SignState) => void;
}

const COLOURS = {
  black: [0.07, 0.07, 0.1],
  blue: [0.05, 0.15, 0.6],
  red: [0.7, 0.05, 0.05],
} as const;
type Colour = keyof typeof COLOURS;
const colourNames = Object.keys(COLOURS) as Colour[];
const WAYS = ['draw', 'type', 'image'] as const;
/** Longest side of the picture on the stage. Sharp at the largest zoom of most screens. */
const PICTURE_PIXELS = 900;
const DATE_SIZE = 12;

interface SigningSetup extends StageSetup, Pick<Props, 'state' | 'onChange'> {}

/** What a signature is made with, in the parts that the tool shows apart from each other. */
interface SigningView extends StageView {
  /** The way to make one, and its colour. */
  readonly choosing: ComponentChildren;
  /** Where it is drawn, typed or chosen. */
  readonly making: ComponentChildren;
  readonly dating: ComponentChildren;
  /** What was made, to be placed again. */
  readonly again: ComponentChildren;
}

/** Signatures and dates on the page that is open. */
export function useSigning({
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
}: SigningSetup): SigningView {
  const { locale, t } = useLanguage();
  const [way, setWay] = useState<(typeof WAYS)[number]>('draw');
  const [colour, setColour] = useState<Colour>('black');
  // Kept here, as a phone that is turned shows the pad in another place.
  const [strokes, setStrokes] = useState<Strokes>([]);
  const [name, setName] = useState('');
  const [date, setDate] = useState(() => longDate(locale, new Date()));
  const [problem, setProblem] = useState<'sign.noLetters' | 'sign.noPicture'>();
  const { made, placed, page, hasMoved } = state;
  const file = model.state.files[0]?.key;
  const shape = seenPage(pages, page);

  const focusPlaced = useFocusPlaced(root, isOpen);

  const put = ({ id: madeId, size, kind }: Made, from = document.activeElement) => {
    if (shape === undefined) return;
    const key = newKey();
    const view = seenPart(root.current, shape);
    onChange((current) => {
      const own = current.placed
        .filter((one) => one.page === page)
        .map((one) => seenBox(one, one.box, shape).box);
      const { taken = [], around } = surroundings?.() ?? {};
      const box = firstPlace(
        size,
        shape,
        { taken: [...own, ...taken], around, view },
        kind === 'date',
      );
      const one = { key, made: madeId, page, box, ...placedOn(shape) };
      return changePlaced(current, [...current.placed, one]);
    });
    setSelected(key);
    focusPlaced(key, from);
    setSaid(t('sign.placed', { page: positionOf(page) + 1 }));
  };
  const make = async (kind: Made['kind'], content: RemoteContent) => {
    setProblem(undefined);
    const from = document.activeElement;
    const drawn = await model.drawStamp(content, PICTURE_PIXELS);
    // Another file has taken its place meanwhile. A signature is never carried over by itself.
    if (model.state.files[0]?.key !== file) return;
    if (drawn === undefined) {
      setProblem(content.type === 'picture' ? 'sign.noPicture' : 'sign.noLetters');
      return;
    }
    const one: Made = { id: newKey(), kind, content, picture: drawn, size: drawn.size };
    onChange((current) => ({ ...current, made: [...current.made, one] }));
    put(one, from);
  };
  const write = (kind: Made['kind'], text: string, size: number) => {
    if (text.trim() === '') return;
    const direction = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text) ? 'rtl' : 'ltr';
    void make(kind, {
      type: 'text',
      text: text.trim(),
      size,
      color: COLOURS[colour],
      direction,
      align: 'start',
    });
  };

  /** For the next time. This page keeps nothing of it, so the browser gives it to the person at once. */
  const saved = useRef<string>(undefined);
  useEffect(
    () => () => {
      if (saved.current !== undefined) URL.revokeObjectURL(saved.current);
    },
    [],
  );
  const saveDrawing = async (content: RemoteContent, scale: number) => {
    const picture = await model.stampPicture(content, scale);
    if (picture === undefined) return;
    // The last one is let go only now: a phone asks first whether to save, and reads the file after that.
    if (saved.current !== undefined) URL.revokeObjectURL(saved.current);
    saved.current = URL.createObjectURL(picture);
    const link = document.createElement('a');
    link.href = saved.current;
    link.download = `${t('sign.fileName')}.png`;
    link.click();
  };

  const change = (key: number, seen: Box, { page: to = page }: Change) => {
    const there = seenPage(pages, to);
    if (shape === undefined || there === undefined) return;
    const moved = (one: Placement): Placement => {
      if (to === page) return { ...one, box: ownBox(one, seen, shape) };
      // Put down on another page, upright as it was seen on this one.
      const after = onPage(one, to, there, seenBox(one, one.box, shape).turn);
      return { ...after, box: ownBox(after, seen, there) };
    };
    onChange((current) => ({
      ...changePlaced(
        current,
        current.placed.map((one) => (one.key === key ? moved(one) : one)),
        `place ${String(key)}`,
      ),
      hasMoved: true,
    }));
  };
  const settle = () => {
    onChange((current) => ({ ...current, group: undefined }));
  };
  const remove = (key: number) => {
    onChange((current) =>
      changePlaced(
        current,
        current.placed.filter((one) => one.key !== key),
      ),
    );
    setSelected(undefined);
    setSaid(t('sign.removed'));
    root.current?.querySelector<HTMLElement>('.stage-scroller')?.focus();
  };
  const duplicate = (key: number) => {
    const one = placed.find((candidate) => candidate.key === key);
    if (one === undefined || shape === undefined) return;
    const copy = newKey();
    const box = ownBox(one, besideBox(seenBox(one, one.box, shape).box, shape), shape);
    onChange((before) => changePlaced(before, [...before.placed, { ...one, key: copy, box }]));
    setSelected(copy);
    focusPlaced(copy);
    setSaid(t('sign.placed', { page: positionOf(page) + 1 }));
  };
  const current = placed.find(({ key }) => key === selected);
  const resize = (by: number) => {
    if (current === undefined || shape === undefined) return;
    const { box } = seenBox(current, current.box, shape);
    change(current.key, scaleBox(box, box.width * by, shape), {});
  };
  const onEveryPage = () => {
    if (current === undefined || shape === undefined) return;
    const { box, turn } = seenBox(current, current.box, shape);
    onChange((before) => {
      const has = new Set(
        before.placed.filter((one) => one.made === current.made).map((one) => one.page),
      );
      const more = pages.items.flatMap(({ page: at }) => {
        const other = seenPage(pages, at);
        if (has.has(at) || other === undefined) return [];
        // The same place, or as near to it as a smaller page allows.
        const width = Math.min(box.width, other.width, (other.height * box.width) / box.height);
        const height = (width * box.height) / box.width;
        const x = Math.min(box.x, other.width - width);
        const y = Math.min(box.y, other.height - height);
        // As seen, it stands there as it stands here, however the two pages are turned.
        const on = placedOn(turnedFor(other, turn));
        const own = ownBox(on, { x, y, width, height }, other);
        return [{ key: newKey(), made: current.made, page: at, box: own, ...on }];
      });
      return changePlaced(before, [...before.placed, ...more]);
    });
    setSaid(t('sign.everywhere', { count: pages.items.length }));
  };

  const labelOf = (madeId: number) => {
    const one = made.find((candidate) => candidate.id === madeId);
    const alike = made.filter(({ kind }) => kind === one?.kind);
    const number = alike.findIndex((candidate) => candidate.id === madeId) + 1;
    return t(one?.kind === 'date' ? 'sign.dateNumber' : 'sign.number', { number });
  };
  const choosing = (
    <>
      <Chips
        label={t('sign.how')}
        chips={WAYS.map((one) => ({ value: one, label: t(`sign.${one}`) }))}
        value={way}
        onChange={(one) => {
          setWay(one);
          setProblem(undefined);
        }}
      />
      <Chips
        label={t('sign.colour')}
        chips={colourNames.map((one) => ({ value: one, label: t(`colour.${one}`) }))}
        value={colour}
        onChange={setColour}
      />
    </>
  );
  const making = (
    <>
      {way === 'draw' && (
        <DrawPad
          strokes={strokes}
          onStrokes={setStrokes}
          color={COLOURS[colour]}
          onDone={(content) => void make('signature', content)}
          onSave={saveDrawing}
        />
      )}
      {way === 'type' && (
        <TextRow
          label={t('sign.name')}
          value={name}
          onInput={setName}
          action="add-name"
          button={t('sign.add')}
          onAdd={() => {
            write('signature', name, 40);
          }}
        />
      )}
      {way === 'image' && (
        <PicturePicker
          model={model}
          label={t('sign.choosePicture')}
          cutsPaper
          onDone={(picture) => {
            if (picture === undefined) setProblem('sign.noPicture');
            else void make('signature', { type: 'picture', picture });
          }}
        />
      )}
    </>
  );
  const dating = (
    <TextRow
      label={t('sign.date')}
      value={date}
      onInput={setDate}
      action="add-date"
      button={t('sign.addDate')}
      onAdd={() => {
        write('date', date, DATE_SIZE);
      }}
    />
  );
  const again = made.length > 0 && (
    <ul class="sign-made" aria-label={t('sign.made')}>
      {made.map((one) => (
        <li key={one.id}>
          <button
            type="button"
            class="sign-again"
            aria-label={t('sign.putAgain', { name: labelOf(one.id) })}
            onClick={() => {
              put(one);
            }}
          >
            <Picture of={one.picture} />
          </button>
        </li>
      ))}
    </ul>
  );
  const itemsOn = (at: number) => {
    const seen = seenPage(pages, at);
    return placed
      .filter((one) => one.page === at)
      .flatMap((one) => {
        const own = made.find((candidate) => candidate.id === one.made);
        if (own === undefined || seen === undefined) return [];
        const { box, turn } = seenBox(one, one.box, seen);
        return [{ key: one.key, box, turn, picture: own.picture, name: labelOf(one.made) }];
      });
  };
  return {
    ...{ choosing, making, dating, again },
    options: (
      <>
        <div class="sign-choices">{choosing}</div>
        {making}
        {dating}
        {again}
      </>
    ),
    things: {
      items: itemsOn(page),
      onChange: change,
      onSettle: settle,
      onRemove: remove,
      onDuplicate: duplicate,
    },
    still: (at) => {
      const seen = seenPage(pages, at);
      return seen !== undefined && <StillItems items={itemsOn(at)} page={seen} />;
    },
    tools: current !== undefined && (
      <>
        {(
          [
            [
              'smaller',
              () => {
                resize(1 / 1.2);
              },
            ],
            [
              'larger',
              () => {
                resize(1.2);
              },
            ],
            ['everyPage', onEveryPage],
            [
              'remove',
              () => {
                remove(current.key);
              },
            ],
          ] as const
        ).map(([action, act]) => (
          <button
            key={action}
            type="button"
            class="button"
            data-kind="plain"
            data-item={action}
            onClick={act}
          >
            {t(`sign.${action}`)}
          </button>
        ))}
      </>
    ),
    // Beside everything, a click only leaves what was chosen.
    onBlank: () => {
      setSelected(undefined);
    },
    problem: problem && t(problem),
    first: { step: 'first.sign', isNeeded: made.length > 0 && !hasMoved },
  };
}

/** Makes signatures and dates, and puts them on pages. */
export function SignTool({ model, pages, state, onChange }: Props) {
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number>();
  const [said, setSaid] = useState('');
  const { page } = state;
  const shape = pages.shapes[page];
  const { choosing, making, dating, again, things, tools, problem, first, onBlank } = useSigning({
    ...{ model, pages, root, selected, state, onChange },
    onSelect: setSelected,
    positionOf: (at) => at,
    say: setSaid,
  });
  return (
    <Workspace
      root={root}
      first={
        <>
          {choosing}
          {making}
        </>
      }
      side={
        <>
          {dating}
          <div role="alert">{problem !== undefined && <p class="problem">{problem}</p>}</div>
          {again}
        </>
      }
      stage={
        <>
          {' '}
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            help={<p>{t('stage.keys')}</p>}
            first={first}
            onPage={(to) => {
              setSelected(undefined);
              onChange((before) => ({ ...before, page: to }));
            }}
          >
            {shape !== undefined && things !== undefined && (
              <PlacedItems
                page={shape}
                selected={selected}
                onSelect={setSelected}
                {...things}
                {...(onBlank === undefined ? {} : { onBlank })}
              />
            )}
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

interface TextRowProps {
  readonly label: string;
  readonly value: string;
  readonly onInput: (value: string) => void;
  readonly action: string;
  readonly button: string;
  readonly onAdd: () => void;
}

/** No form element: the sandbox of the frame lets no form be sent, so its event never comes. */
function TextRow({ label, value, onInput, action, button, onAdd }: TextRowProps) {
  const id = useId();
  return (
    <div class="sign-row">
      <label for={id}>{label}</label>
      <input
        id={id}
        class="text-input"
        type="text"
        dir="auto"
        autocomplete="off"
        spellcheck={false}
        value={value}
        onInput={({ currentTarget }) => {
          onInput(currentTarget.value);
        }}
        onKeyDown={(event) => {
          // Enter also ends a word that an input method is still composing.
          if (event.key !== 'Enter' || event.isComposing) return;
          event.preventDefault();
          onAdd();
        }}
      />
      <button type="button" class="button" data-kind="plain" data-action={action} onClick={onAdd}>
        {button}
      </button>
    </div>
  );
}

/** Of the drawing area, in its own units. */
const PAD = { width: 600, height: 200, pen: 5 } as const;

type Strokes = readonly (readonly Point[])[];

function DrawPad({
  color,
  strokes,
  onStrokes: setStrokes,
  onDone,
  onSave,
}: {
  readonly strokes: Strokes;
  readonly onStrokes: (change: Strokes | ((before: Strokes) => Strokes)) => void;
  readonly color: readonly [number, number, number];
  readonly onDone: (content: RemoteContent) => void;
  /** "scale" is the number of pixels for each unit of the drawing. */
  readonly onSave: (content: RemoteContent, scale: number) => Promise<void>;
}) {
  const { t } = useLanguage();
  const note = useId();
  const pointer = useRef<number>(undefined);
  const pad = useRef<SVGSVGElement>(null);

  const pointsOf = (event: PointerEvent): Point[] => {
    const box = pad.current?.getBoundingClientRect();
    if (box === undefined || box.width === 0) return [];
    // The browser joins several movements into one event. All of them make a smoother line.
    const joined = event.getCoalescedEvents();
    return (joined.length > 0 ? joined : [event]).map(({ clientX, clientY }) => [
      ((clientX - box.left) / box.width) * PAD.width,
      ((clientY - box.top) / box.height) * PAD.height,
    ]);
  };
  const end = (event: PointerEvent) => {
    if (pointer.current === event.pointerId) pointer.current = undefined;
  };
  const ink = `rgb(${color.map((part) => Math.round(part * 255)).join(' ')})`;
  return (
    <div class="sign-pad-box">
      <svg
        ref={pad}
        class="sign-pad"
        viewBox={`0 0 ${String(PAD.width)} ${String(PAD.height)}`}
        role="img"
        aria-label={t('sign.pad')}
        // Or Safari selects the drawing, drags it like a picture at the next stroke, and that stroke ends.
        onMouseDown={(event) => {
          event.preventDefault();
        }}
        onPointerDown={(event) => {
          if (event.button !== 0 || pointer.current !== undefined) return;
          pointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          const points = pointsOf(event);
          setStrokes((before) => [...before, points]);
        }}
        onPointerMove={(event) => {
          if (pointer.current !== event.pointerId) return;
          const points = pointsOf(event);
          setStrokes((before) => [...before.slice(0, -1), [...(before.at(-1) ?? []), ...points]]);
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <path
          d={strokes.map(pathOf).join(' ')}
          fill="none"
          stroke={ink}
          stroke-width={PAD.pen}
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <p class="hint">{t('sign.padHint')}</p>
      <div class="job-actions">
        <button
          type="button"
          class="button"
          data-kind="plain"
          data-action="add-drawing"
          disabled={strokes.length === 0}
          onClick={() => {
            const content = inkContent(strokes, PAD.pen, color);
            if (content !== undefined) onDone(content);
          }}
        >
          {t('sign.add')}
        </button>
        <button
          type="button"
          class="button"
          data-kind="plain"
          data-action="clear-drawing"
          disabled={strokes.length === 0}
          onClick={() => {
            setStrokes([]);
          }}
        >
          {t('sign.clear')}
        </button>
        <button
          type="button"
          class="button"
          data-kind="plain"
          data-action="save-drawing"
          aria-describedby={note}
          disabled={strokes.length === 0}
          onClick={() => {
            const content = inkContent(strokes, PAD.pen, color);
            if (content !== undefined) void onSave(content, pixelsOf(pad.current));
          }}
        >
          {t('sign.saveFile')}
        </button>
      </div>
      <p id={note} class="hint">
        {t('sign.saveNote')}
      </p>
    </div>
  );
}

/** As many as the screen shows for each unit of the pad, and never less than one. */
const pixelsOf = (pad: SVGSVGElement | null) =>
  Math.max(1, ((pad?.getBoundingClientRect().width ?? 0) * devicePixelRatio) / PAD.width);

/** The line on the screen, from the same curves that go into the document. */
function pathOf(points: readonly Point[]): string {
  const { start, curves } = smoothStroke(points);
  return `M${start.join(' ')}${curves.map((curve) => `C${curve.join(' ')}`).join('')}`;
}
