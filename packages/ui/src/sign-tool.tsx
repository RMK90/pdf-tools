import type { PicturePixels, RemoteContent } from '@pdf-tools/pdf-core';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Picture } from './file-list.tsx';
import { inkContent, smoothStroke, type Point } from './ink.ts';
import type { StampInput, Thumbnail, ToolModel } from './model.ts';
import { PageStage } from './page-stage.tsx';
import type { PagesState } from './pages.ts';
import { PlacedItems } from './placed-items.tsx';
import { firstPlace, scaleBox, type Box } from './placement.ts';
import { useLanguage } from './text.tsx';

/** Something that was drawn, typed or chosen, and can go on any number of pages. */
interface Made {
  readonly id: number;
  readonly kind: 'signature' | 'date';
  readonly content: RemoteContent;
  readonly picture: Thumbnail;
  readonly size: readonly [width: number, height: number];
}

interface Placement {
  readonly key: number;
  readonly made: number;
  readonly page: number;
  readonly box: Box;
}

export interface SignState {
  /** Lives as long as the page is open, and is stored nowhere. */
  readonly made: readonly Made[];
  readonly placed: readonly Placement[];
  readonly page: number;
}

export const emptySigning: SignState = { made: [], placed: [], page: 0 };

/** What the work needs: each thing once, and all its places. */
export function signingInput({ made, placed }: SignState): StampInput {
  const used = made.filter(({ id }) => placed.some((one) => one.made === id));
  return {
    contents: used.map(({ content }) => content),
    places: placed.map(({ made: id, page, box }) => ({
      content: used.findIndex((one) => one.id === id),
      page,
      at: [box.x, box.y] as const,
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

let lastId = 0;

/** Makes signatures and dates, and puts them on pages. */
export function SignTool({ model, pages, state, onChange }: Props) {
  const { locale, t } = useLanguage();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [way, setWay] = useState<(typeof WAYS)[number]>('draw');
  const [colour, setColour] = useState<Colour>('black');
  const [name, setName] = useState('');
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date()),
  );
  const [selected, setSelected] = useState<number>();
  const [problem, setProblem] = useState<'sign.noLetters' | 'sign.noPicture'>();
  const [said, setSaid] = useState('');
  const { made, placed, page } = state;
  const shape = pages.shapes[page];

  /** The focus goes to what has just been put on the page, so that arrows move it at once. */
  const focusNext = useRef<number>(undefined);
  useEffect(() => {
    const key = focusNext.current;
    if (key === undefined) return;
    focusNext.current = undefined;
    root.current?.querySelector<HTMLElement>(`[data-placed="${String(key)}"]`)?.focus();
  });

  const put = ({ id: madeId, size, kind }: Made) => {
    if (shape === undefined) return;
    const key = ++lastId;
    onChange((current) => {
      const others = current.placed.filter((one) => one.page === page).map(({ box }) => box);
      const box = firstPlace(size, shape, others, kind === 'date');
      return { ...current, placed: [...current.placed, { key, made: madeId, page, box }] };
    });
    setSelected(key);
    focusNext.current = key;
    setSaid(t('sign.placed', { page: page + 1 }));
  };
  const make = async (kind: Made['kind'], content: RemoteContent) => {
    setProblem(undefined);
    const drawn = await model.drawStamp(content, PICTURE_PIXELS);
    if (drawn === undefined) {
      setProblem(content.type === 'picture' ? 'sign.noPicture' : 'sign.noLetters');
      return;
    }
    const one: Made = { id: ++lastId, kind, content, picture: drawn, size: drawn.size };
    onChange((current) => ({ ...current, made: [...current.made, one] }));
    put(one);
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

  const change = (key: number, box: Box) => {
    onChange((current) => ({
      ...current,
      placed: current.placed.map((one) => (one.key === key ? { ...one, box } : one)),
    }));
  };
  const remove = (key: number) => {
    onChange((current) => ({
      ...current,
      placed: current.placed.filter((one) => one.key !== key),
    }));
    setSelected(undefined);
    setSaid(t('sign.removed'));
    root.current?.querySelector<HTMLElement>('.stage-scroller')?.focus();
  };
  const current = placed.find(({ key }) => key === selected);
  const resize = (by: number) => {
    if (current === undefined || shape === undefined) return;
    change(current.key, scaleBox(current.box, current.box.width * by, shape));
  };
  const onEveryPage = () => {
    if (current === undefined) return;
    onChange((before) => {
      const has = new Set(
        before.placed.filter((one) => one.made === current.made).map((one) => one.page),
      );
      const more = pages.shapes.flatMap((other, at) => {
        if (has.has(at)) return [];
        const { box } = current;
        // The same place, or as near to it as a smaller page allows.
        const width = Math.min(box.width, other.width, (other.height * box.width) / box.height);
        const height = (width * box.height) / box.width;
        const x = Math.min(box.x, other.width - width);
        const y = Math.min(box.y, other.height - height);
        return [{ key: ++lastId, made: current.made, page: at, box: { x, y, width, height } }];
      });
      return { ...before, placed: [...before.placed, ...more] };
    });
    setSaid(t('sign.everywhere', { count: pages.shapes.length }));
  };

  const labelOf = (madeId: number) => {
    const one = made.find((candidate) => candidate.id === madeId);
    const alike = made.filter(({ kind }) => kind === one?.kind);
    const number = alike.findIndex((candidate) => candidate.id === madeId) + 1;
    return t(one?.kind === 'date' ? 'sign.dateNumber' : 'sign.number', { number });
  };
  return (
    <div class="sign" ref={root}>
      <fieldset class="sign-ways">
        <legend>{t('sign.how')}</legend>
        {WAYS.map((one) => (
          <label class="choice" key={one}>
            <input
              type="radio"
              name={`${id}-way`}
              value={one}
              checked={way === one}
              onChange={() => {
                setWay(one);
                setProblem(undefined);
              }}
            />
            {t(`sign.${one}`)}
          </label>
        ))}
      </fieldset>
      <fieldset class="sign-ways">
        <legend>{t('sign.colour')}</legend>
        {colourNames.map((one) => (
          <label class="choice" key={one}>
            <input
              type="radio"
              name={`${id}-colour`}
              value={one}
              checked={colour === one}
              onChange={() => {
                setColour(one);
              }}
            />
            {t(`colour.${one}`)}
          </label>
        ))}
      </fieldset>
      {way === 'draw' && (
        <DrawPad color={COLOURS[colour]} onDone={(content) => void make('signature', content)} />
      )}
      {way === 'type' && (
        <form
          class="sign-row"
          onSubmit={(event) => {
            event.preventDefault();
            write('signature', name, 40);
          }}
        >
          <label for={`${id}-name`}>{t('sign.name')}</label>
          <input
            id={`${id}-name`}
            class="text-input"
            dir="auto"
            autocomplete="off"
            spellcheck={false}
            value={name}
            onInput={({ currentTarget }) => {
              setName(currentTarget.value);
            }}
          />
          <button type="submit" class="button" data-kind="plain" data-action="add-name">
            {t('sign.add')}
          </button>
        </form>
      )}
      {way === 'image' && (
        <ImagePicker
          model={model}
          onDone={(picture) => {
            if (picture === undefined) setProblem('sign.noPicture');
            else void make('signature', { type: 'picture', picture });
          }}
        />
      )}
      <form
        class="sign-row"
        onSubmit={(event) => {
          event.preventDefault();
          write('date', date, DATE_SIZE);
        }}
      >
        <label for={`${id}-date`}>{t('sign.date')}</label>
        <input
          id={`${id}-date`}
          class="text-input"
          dir="auto"
          autocomplete="off"
          value={date}
          onInput={({ currentTarget }) => {
            setDate(currentTarget.value);
          }}
        />
        <button type="submit" class="button" data-kind="plain" data-action="add-date">
          {t('sign.addDate')}
        </button>
      </form>
      <div role="alert">{problem !== undefined && <p class="problem">{t(problem)}</p>}</div>
      {made.length > 0 && (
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
      )}
      <PageStage
        shapes={pages.shapes}
        images={model.pageImages}
        page={page}
        onPage={(to) => {
          setSelected(undefined);
          onChange((before) => ({ ...before, page: to }));
        }}
      >
        {shape !== undefined && (
          <PlacedItems
            page={shape}
            selected={selected}
            items={placed
              .filter((one) => one.page === page)
              .flatMap(({ key, made: madeId, box }) => {
                const one = made.find((candidate) => candidate.id === madeId);
                if (one === undefined) return [];
                return [{ key, box, picture: one.picture, name: labelOf(madeId) }];
              })}
            onSelect={setSelected}
            onChange={change}
            onRemove={remove}
          />
        )}
      </PageStage>
      <div class="stage-tools" role="group" aria-label={t('sign.chosen')}>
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
                if (current !== undefined) remove(current.key);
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
            disabled={current === undefined}
            onClick={act}
          >
            {t(`sign.${action}`)}
          </button>
        ))}
      </div>
      <p role="status" class="visually-hidden">
        {said}
      </p>
    </div>
  );
}

/** Of the drawing area, in its own units. */
const PAD = { width: 600, height: 200, pen: 5 } as const;

function DrawPad({
  color,
  onDone,
}: {
  readonly color: readonly [number, number, number];
  readonly onDone: (content: RemoteContent) => void;
}) {
  const { t } = useLanguage();
  const [strokes, setStrokes] = useState<readonly (readonly Point[])[]>([]);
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
      </div>
    </div>
  );
}

/** The line on the screen, from the same curves that go into the document. */
function pathOf(points: readonly Point[]): string {
  const { start, curves } = smoothStroke(points);
  return `M${start.join(' ')}${curves.map((curve) => `C${curve.join(' ')}`).join('')}`;
}

function ImagePicker({
  model,
  onDone,
}: {
  readonly model: ToolModel;
  readonly onDone: (picture: PicturePixels | undefined) => void;
}) {
  const { t } = useLanguage();
  const id = useId();
  const [cutsPaper, setCutsPaper] = useState(true);
  return (
    <div class="sign-image">
      <label class="choice">
        <input
          type="checkbox"
          checked={cutsPaper}
          onChange={({ currentTarget }) => {
            setCutsPaper(currentTarget.checked);
          }}
        />
        {t('sign.cutPaper')}
      </label>
      <label for={id}>{t('sign.choosePicture')}</label>
      <input
        id={id}
        type="file"
        accept="image/*"
        onChange={({ currentTarget }) => {
          const [file] = currentTarget.files ?? [];
          // So that the same picture can be chosen again.
          currentTarget.value = '';
          if (file !== undefined) void model.readStampPicture(file, cutsPaper).then(onDone);
        }}
      />
    </div>
  );
}
