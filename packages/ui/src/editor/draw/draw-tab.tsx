import { longDate } from '@pdf-tools/i18n/words';
import {
  directionOf,
  FILLS,
  LINES,
  type Fill,
  type LineName,
  type RemoteContent,
  type StampName,
} from '@pdf-tools/pdf-core';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Chips } from '../../chips.tsx';
import { useFocusPlaced } from '../../focus-placed.ts';
import { placeStyle } from '../../page-stage.tsx';
import { Picture, TurnedPicture } from '../../picture.tsx';
import { PicturePicker } from '../../picture-picker.tsx';
import {
  firstPlace,
  freePlace,
  middleOf,
  newKey,
  scaleBox,
  type Box,
  type Surroundings,
} from '../../placement.ts';
import { seenPart } from '../../seen-part.ts';
import type { StageSetup, StageView } from '../../stage-view.ts';
import { TEXT_COLOURS, type TextColour } from '../../text-items.ts';
import { useLanguage } from '../../text.tsx';
import { onPage, ownBox, pageOf, seenBox, seenPage, type TurnedPage } from '../../turned.ts';
import type { Change } from '../../use-holding.ts';
import { DrawLayer, type Drawable } from './draw-layer.tsx';
import {
  addDrawing,
  addStroke,
  boxAround,
  change,
  duplicateDrawing,
  isFull,
  isSaved,
  leastWidth,
  MAX_DRAWN,
  placedAt,
  refilled,
  shapeAt,
  type Drawing,
  type DrawState,
  type Made,
  type NewDrawing,
} from './drawn.ts';
import { TurnedLines } from './lines.tsx';
import { linkOf } from './link.ts';
import { NoteBox } from './note-box.tsx';
import { qrCode } from './qr.ts';

const TOOLS = {
  pen: 'drawPen',
  line: 'drawLine',
  arrow: 'drawArrow',
  box: 'drawBox',
  oval: 'drawOval',
  note: 'drawNote',
  image: 'drawImage',
  stamp: 'drawStamp',
  code: 'drawCode',
  select: 'drawSelect',
} as const;
type Tool = keyof typeof TOOLS;
const toolNames = Object.keys(TOOLS) as readonly Tool[];
const canDraw = (tool: Tool): tool is Drawable =>
  !['image', 'stamp', 'code', 'select'].includes(tool);
const HOW = {
  pen: 'drawPenHow',
  line: 'drawShapeHow',
  arrow: 'drawShapeHow',
  box: 'drawShapeHow',
  oval: 'drawShapeHow',
  note: 'drawNoteHow',
  image: 'drawAddHow',
  stamp: 'drawAddHow',
  code: 'drawCodeHow',
  select: 'drawSelectHow',
} as const satisfies Record<Tool, string>;

const colourNames = Object.keys(TEXT_COLOURS) as readonly TextColour[];
const LINE_LABELS = { thin: 'drawThin', medium: 'drawMedium', thick: 'drawThick' } as const;
const lineNames = Object.keys(LINES) as readonly LineName[];
const FILL_LABELS = {
  yellow: 'drawYellow',
  green: 'drawGreen',
  blue: 'drawBlue',
  pink: 'drawPink',
} as const satisfies Record<Fill, string>;
const fillNames = ['none', ...(Object.keys(FILLS) as readonly Fill[])] as const;

/** The words on a stamp, and its name in the file. */
const WORDS = {
  Approved: 'drawApproved',
  Paid: 'drawPaid',
  Draft: 'drawDraft',
} as const satisfies Partial<Record<StampName, string>>;
const words = Object.keys(WORDS) as readonly (keyof typeof WORDS)[];
/** Letters of a stamp and the frame around them, in points. */
const STAMP = { size: 24, frame: { line: 2.5, space: [10, 3] } } as const;
/** Longest side of a picture on the stage. Sharp at the largest zoom of most screens. */
const PICTURE_PIXELS = 900;

interface Setup extends StageSetup {
  readonly state: DrawState;
  readonly onChange: (by: (before: DrawState) => DrawState) => void;
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
}

/** Drawings, notes, images, stamps and codes on the page that is open (docs/tools/edit-pdf-draw.md). */
export function useDrawing({
  model,
  pages,
  root,
  selected,
  onSelect: setSelected,
  isOpen = true,
  positionOf,
  say: setSaid,
  surroundings,
  onChosen,
  state,
  onChange,
  says,
}: Setup): StageView {
  const { locale, t } = useLanguage();
  const id = useId();
  const [tool, setTool] = useState<Tool>('pen');
  const [colour, setColour] = useState<TextColour>('red');
  const [line, setLine] = useState<LineName>('medium');
  const [fill, setFill] = useState<Fill>();
  const [link, setLink] = useState('');
  const [problem, setProblem] = useState<string>();
  const isPressed = useRef(false);
  /** The note whose words are about to be typed. */
  const typesIn = useRef<number>(undefined);
  const { made, items, page } = state;
  const shape = seenPage(pages, page);
  const file = model.state.files[0]?.key;
  const focusPlaced = useFocusPlaced(root, isOpen);

  const current = items.find(({ key }) => key === selected);
  // Somebody pressed a drawing with another tab open, to change it. The next press is not to draw.
  const isChosen = current !== undefined;
  useLayoutEffect(() => {
    if (isOpen && isChosen) setTool('select');
  }, [isOpen]);
  const style = { colour, line, fill };
  const madeOf = (item: NewDrawing) =>
    item.kind === 'stamp' ? made.find((one) => one.id === item.made) : undefined;
  const leastOf = (item: Drawing) => {
    const content = madeOf(item)?.content;
    return content === undefined ? 0 : leastWidth(content);
  };
  const seen = (item: Drawing, on: TurnedPage) => seenBox(item, boxAround(item), on);

  const say = () => {
    setSaid(t('sign.placed', { page: positionOf(page) + 1 }));
  };
  const add = (
    drawn: NewDrawing | ((before: DrawState) => NewDrawing),
    from = document.activeElement,
    kind = typeof drawn === 'function' ? undefined : drawn.kind,
  ) => {
    if (shape === undefined) return;
    if (isFull(state)) {
      setProblem(says('drawTooMany', { count: MAX_DRAWN }));
      return;
    }
    const key = newKey();
    const drawingFor = typeof drawn === 'function' ? drawn : () => drawn;
    onChange((before) => addDrawing(before, page, shape, drawingFor(before), key));
    setSelected(key);
    if (kind === 'note') typesIn.current = key;
    else focusPlaced(key, from);
    say();
  };
  /** What lies on the page already. Called with the newest drawings, of which two can come in one moment. */
  const surroundingsOf = (before: DrawState, on: TurnedPage): Surroundings => {
    const { taken = [], around = [] } = surroundings?.() ?? {};
    const own = before.items.filter((item) => item.page === page);
    const boxesOf = (isSolid: boolean) =>
      own
        .filter((item) => (item.kind === 'stamp' || item.kind === 'note') === isSolid)
        .map((item) => seen(item, on).box);
    return {
      taken: [...boxesOf(true), ...taken],
      around: [...boxesOf(false), ...around],
      view: seenPart(root.current, on),
    };
  };
  const addInTheMiddle = () => {
    if (!canDraw(tool) || tool === 'pen' || shape === undefined) return;
    const { x, y } = middleOf(seenPart(root.current, shape) ?? { x: 0, y: 0, ...shape });
    const wanted = shapeAt(tool, [x, y], shape, style);
    if (wanted === undefined) return;
    add(
      (before) => {
        const box = boxAround(wanted);
        const free = freePlace(box, shape, surroundingsOf(before, shape));
        return shapeAt(tool, [x + free.x - box.x, y + free.y - box.y], shape, style) ?? wanted;
      },
      document.activeElement,
      tool,
    );
  };

  const put = (one: Made, from = document.activeElement) => {
    if (shape === undefined) return;
    add((before) => {
      const around = surroundingsOf(before, shape);
      const box = firstPlace(one.size, shape, around, one.name !== 'Image');
      return { kind: 'stamp', made: one.id, box };
    }, from);
  };
  const make = async (name: StampName, content: RemoteContent, sentence?: string) => {
    setProblem(undefined);
    const from = document.activeElement;
    const picture = await model.drawStamp(content, PICTURE_PIXELS);
    // Another file has taken its place meanwhile.
    if (model.state.files[0]?.key !== file) return;
    if (picture === undefined) {
      setProblem(t(content.type === 'picture' ? 'sign.noPicture' : 'sign.noLetters'));
      return;
    }
    const { size } = picture;
    const one: Made = {
      ...{ id: newKey(), name, content, picture, size },
      ...(sentence === undefined ? {} : { says: sentence }),
    };
    onChange((before) => ({ ...before, made: [...before.made, one] }));
    put(one, from);
  };
  const stampWith = (name: StampName, text: string) => {
    const known = made.find(
      ({ content }) =>
        content.type === 'text' && content.text === text && content.color === TEXT_COLOURS[colour],
    );
    if (known !== undefined) {
      setProblem(undefined);
      put(known);
      return;
    }
    void make(
      name,
      {
        ...{ type: 'text', text, color: TEXT_COLOURS[colour], align: 'start' },
        ...STAMP,
        direction: directionOf(text),
      },
      text,
    );
  };
  const addCode = () => {
    const found = linkOf(link);
    const rows = found.link === undefined ? undefined : qrCode(found.link);
    if (found.link === undefined || rows === undefined) {
      setProblem(says(found.problem ?? 'drawNoLink'));
      return;
    }
    void make('Code', { type: 'code', rows, text: found.link }, found.link);
  };

  const settle = () => {
    onChange((before) => (before.group === undefined ? before : { ...before, group: undefined }));
  };
  const alter = (item: Drawing, group?: string) => {
    onChange((before) =>
      change(
        before,
        before.items.map((one) => (one.key === item.key ? item : one)),
        group,
      ),
    );
  };
  const place = (key: number, wanted: Box, { page: to = page }: Change, group?: string) => {
    const before = items.find((one) => one.key === key);
    const there = seenPage(pages, to);
    if (before === undefined || shape === undefined || there === undefined) return;
    // Put down on another page, upright as it was seen on this one.
    const item = to === page ? before : onPage(before, to, there, seen(before, shape).turn);
    const box = ownBox(item, wanted, there);
    const wide = Math.max(box.width, leastOf(item));
    alter(placedAt(item, { ...box, width: wide, height: (box.height * wide) / box.width }), group);
  };
  const resize = (by: number) => {
    if (current === undefined || shape === undefined) return;
    const { box } = seen(current, shape);
    place(current.key, scaleBox(box, box.width * by, shape), {});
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
    if (isFull(state)) {
      setProblem(says('drawTooMany', { count: MAX_DRAWN }));
      return;
    }
    const copy = newKey();
    const own = pageOf(item, shape);
    onChange((before) => duplicateDrawing(before, key, copy, own));
    setSelected(copy);
    focusPlaced(copy);
    say();
  };
  const open = (key: number) => {
    if (items.find((one) => one.key === key)?.kind !== 'note') return;
    const words = root.current?.querySelector<HTMLElement>('.note-box textarea');
    // What is chosen already is not drawn again by this. So nothing may wait for that: the words would
    // take the focus at the next change, whatever that is, and a phone would shut the options again.
    if (key === selected && words) words.focus();
    else {
      typesIn.current = key;
      setSelected(key);
    }
  };

  /** For what is chosen, and for whatever comes next. */
  const recolour = (wanted: TextColour) => {
    setColour(wanted);
    if (current !== undefined && 'colour' in current) alter({ ...current, colour: wanted });
  };
  const thicken = (wanted: LineName) => {
    setLine(wanted);
    if (current !== undefined && 'line' in current) alter({ ...current, line: wanted });
  };
  const refill = (wanted: Fill | undefined) => {
    setFill(wanted);
    if (current?.kind !== 'box' && current?.kind !== 'oval') return;
    alter(refilled(current, wanted));
  };

  const nameOf = (item: Drawing) => {
    if (item.kind === 'note') return says('drawNoteNamed', { text: item.text });
    return madeOf(item)?.says ?? says(TOOLS[item.kind === 'stamp' ? 'image' : item.kind]);
  };
  /** The kind that the options are about. */
  const kind = current?.kind ?? tool;
  const shown = {
    colour: current !== undefined && 'colour' in current ? current.colour : colour,
    line: current !== undefined && 'line' in current ? current.line : line,
    fill: current?.kind === 'box' || current?.kind === 'oval' ? current.fill : fill,
  };
  const hasFill = kind === 'box' || kind === 'oval';
  const hasLine = hasFill || kind === 'pen' || kind === 'line' || kind === 'arrow';
  const hasColour = hasLine || kind === 'note' || (tool === 'stamp' && current === undefined);

  const again = made.filter(({ name }) =>
    tool === 'code'
      ? name === 'Code'
      : tool === 'stamp' || tool === 'image'
        ? name === 'Image'
        : false,
  );
  const isPlacing = tool === 'stamp' || tool === 'image' || tool === 'code';
  const drawingOf = (item: Drawing, on: TurnedPage) => {
    const { box, turn } = seen(item, on);
    return { box, turn, picture: madeOf(item)?.picture };
  };

  const chosen = [
    says(TOOLS[current?.kind !== 'stamp' ? kind : isPlacing ? tool : 'image']),
    ...(hasColour ? [t(`colour.${shown.colour}`)] : []),
    ...(hasLine ? [says(LINE_LABELS[shown.line])] : []),
  ];

  return {
    chosen: `${says('drawWith')}: ${new Intl.ListFormat(locale, { type: 'unit' }).format(chosen)}`,
    options: (
      <>
        {/* With a finger or the mouse, a tool is chosen once. The arrow keys go through all of them. */}
        <div
          class="draw-tools"
          onPointerDown={() => {
            isPressed.current = true;
          }}
          onKeyDown={() => {
            isPressed.current = false;
          }}
          onClick={({ target }) => {
            if (!isPressed.current || !(target instanceof HTMLInputElement)) return;
            // What is put on the page with a button of its own still needs that.
            if (!['image', 'stamp', 'code'].includes(target.value)) setTimeout(() => onChosen?.());
          }}
        >
          <Chips
            label={says('drawWith')}
            chips={toolNames.map((one) => ({ value: one, label: says(TOOLS[one]) }))}
            value={tool}
            onChange={(one) => {
              setTool(one);
              setProblem(undefined);
              setSelected(undefined);
            }}
          />
        </div>
        {hasFill && <p class="hint draw-says">{says('drawHides')}</p>}
        {canDraw(tool) && tool !== 'pen' && (
          <button
            type="button"
            class="button"
            data-kind="plain"
            data-action="add-shape"
            onClick={addInTheMiddle}
          >
            {t('text.add')}
          </button>
        )}
        {hasColour && (
          <Chips
            label={t('text.colour')}
            chips={colourNames.map((one) => ({ value: one, label: t(`colour.${one}`) }))}
            value={shown.colour}
            onChange={recolour}
          />
        )}
        {hasLine && (
          <Chips
            label={says('drawWidth')}
            chips={lineNames.map((one) => ({ value: one, label: says(LINE_LABELS[one]) }))}
            value={shown.line}
            onChange={thicken}
          />
        )}
        {hasFill && (
          <Chips
            label={says('drawFill')}
            chips={fillNames.map((one) => ({
              value: one,
              label: says(one === 'none' ? 'drawNoFill' : FILL_LABELS[one]),
            }))}
            value={shown.fill ?? 'none'}
            onChange={(one) => {
              refill(one === 'none' ? undefined : one);
            }}
          />
        )}
        {tool === 'stamp' && (
          <div class="stage-tools">
            {words.map((name) => (
              <button
                key={name}
                type="button"
                class="button"
                data-kind="plain"
                data-stamp={name}
                onClick={() => {
                  stampWith(name, says(WORDS[name]));
                }}
              >
                {says(WORDS[name])}
              </button>
            ))}
            <button
              type="button"
              class="button"
              data-kind="plain"
              data-stamp="Date"
              onClick={() => {
                stampWith('Date', longDate(locale, new Date()));
              }}
            >
              {says('drawToday')}
            </button>
          </div>
        )}
        {(tool === 'stamp' || tool === 'image') && (
          <div class="draw-image">
            <PicturePicker
              // The paper around ink is no part of a stamp, but white is a colour of a photo.
              key={tool}
              model={model}
              label={says(tool === 'stamp' ? 'drawOwnStamp' : 'drawChooseImage')}
              cutsPaper={tool === 'stamp'}
              onDone={(picture) => {
                if (picture === undefined) setProblem(t('sign.noPicture'));
                else void make('Image', { type: 'picture', picture });
              }}
            />
          </div>
        )}
        {tool === 'code' && (
          <div class="sign-row">
            <label for={`${id}-link`}>{says('drawLink')}</label>
            <input
              id={`${id}-link`}
              class="text-input"
              type="text"
              inputMode="url"
              dir="ltr"
              autocomplete="off"
              autocapitalize="off"
              spellcheck={false}
              value={link}
              onInput={({ currentTarget }) => {
                setLink(currentTarget.value);
                setProblem(undefined);
              }}
              onKeyDown={(event) => {
                // Enter also ends a word that an input method is still composing.
                if (event.key !== 'Enter' || event.isComposing) return;
                event.preventDefault();
                addCode();
              }}
            />
            <button
              type="button"
              class="button"
              data-kind="plain"
              data-action="add-code"
              onClick={addCode}
            >
              {says('drawAddCode')}
            </button>
          </div>
        )}
        {isPlacing && again.length > 0 && (
          <ul class="sign-made" aria-label={t('sign.made')}>
            {again.map((one, at) => (
              <li key={one.id}>
                <button
                  type="button"
                  class="sign-again"
                  aria-label={t('sign.putAgain', {
                    name: one.says ?? says('drawImageNumber', { number: at + 1 }),
                  })}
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
      </>
    ),
    things: {
      items: items
        .filter((item) => item.page === page)
        .flatMap((item) => {
          if (shape === undefined) return [];
          const { box, turn, picture } = drawingOf(item, shape);
          const isShape = item.kind !== 'stamp' && item.kind !== 'note';
          return [
            {
              ...{ key: item.key, box, turn, picture, name: nameOf(item) },
              ...(item.kind === 'stamp'
                ? {}
                : {
                    // Its lines stay as thick as they are while it is pulled, so it is drawn anew for that.
                    drawing: (now: Box) => (
                      <TurnedLines
                        item={placedAt(item, ownBox(item, now, shape))}
                        turn={turn}
                        box={now}
                      />
                    ),
                  }),
              isHollow: isShape && !('fill' in item),
              isFree: isShape && item.kind !== 'pen',
              ...(item.kind === 'note' ? { stays: 'size' as const } : {}),
              leastWidth: leastOf(item),
              hasProblem: !isSaved(item) && item.key !== selected,
            },
          ];
        }),
      onChange: (key, box, how) => {
        place(key, box, how, `place ${String(key)}`);
      },
      onSettle: settle,
      onRemove: remove,
      onDuplicate: duplicate,
      onOpen: open,
    },
    still: (at) => {
      const other = seenPage(pages, at);
      if (other === undefined) return null;
      return items
        .filter((item) => item.page === at)
        .map((item) => {
          const { box, turn, picture } = drawingOf(item, other);
          return (
            <div key={item.key} class="draw-still" style={placeStyle(box, other)}>
              {picture !== undefined && <TurnedPicture of={picture} turn={turn} box={box} />}
              <TurnedLines item={item} turn={turn} box={box} />
            </div>
          );
        });
    },
    pulls: canDraw(tool),
    ...(isOpen && tool === 'select'
      ? {
          onBlank: () => {
            setSelected(undefined);
          },
        }
      : {}),
    over: isOpen && shape !== undefined && (
      <>
        {canDraw(tool) && (
          <DrawLayer
            tool={tool}
            style={style}
            page={shape}
            onBegin={() => {
              setProblem(undefined);
              setSelected(undefined);
            }}
            onStroke={(points, pixel) => {
              if (isFull(state)) setProblem(says('drawTooMany', { count: MAX_DRAWN }));
              else {
                onChange((before) => addStroke(before, page, shape, points, style, pixel));
                say();
              }
            }}
            onShape={add}
          />
        )}
        {current?.kind === 'note' && current.page === page && (
          <NoteBox
            key={current.key}
            label={says('drawNoteText')}
            text={current.text}
            box={seen(current, shape).box}
            page={shape}
            takesFocus={typesIn.current === current.key}
            onFocused={() => {
              typesIn.current = undefined;
            }}
            onText={(text) => {
              alter({ ...current, text }, `note ${String(current.key)}`);
            }}
            onLeave={() => {
              focusPlaced(current.key);
              setSaid('');
            }}
            onSettle={settle}
          />
        )}
      </>
    ),
    tools: current !== undefined && (
      <>
        {(
          [
            [
              'smaller',
              () => {
                resize(1 / 1.2);
              },
              current.kind !== 'note',
            ],
            [
              'larger',
              () => {
                resize(1.2);
              },
              current.kind !== 'note',
            ],
            [
              'remove',
              () => {
                remove(current.key);
              },
              true,
            ],
          ] as const
        )
          .filter(([, , isPossible]) => isPossible)
          .map(([action, act]) => (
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
    problem:
      problem ??
      (items.some((item) => !isSaved(item) && item.key !== selected)
        ? says('drawEmptyNote')
        : undefined),
    first: { text: says(HOW[tool]), isNeeded: true },
  };
}
