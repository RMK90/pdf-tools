import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { moveWithin, resizeWithin, type Grip, type Hold, type Point } from './box-drag.ts';
import { Grips, useBoxDrag } from './box-frame.tsx';
import type { ToolModel } from './model.ts';
import { PageStage, placeStyle } from './page-stage.tsx';
import type { PagesState } from './pages.ts';
import { ObjectTools } from './object-tools.tsx';
import { SegmentedChoice } from './parts/index.ts';
import type { ObjectBar } from './editor/contract.ts';
import { besideBox, firstPlace, type Box } from './placement.ts';
import { seenPart } from './seen-part.ts';
import {
  addBoxes,
  changeBox,
  removeBox,
  noBoxes,
  SMALLEST,
  type RedactBox,
  type RedactBoxes,
} from './redact-boxes.ts';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly model: Pick<ToolModel, 'pageImages'>;
  readonly pages: PagesState;
  readonly colour: string;
  readonly state: RedactBoxes;
  readonly onChange: (change: (before: RedactBoxes) => RedactBoxes) => void;
  readonly children?: ComponentChildren;
}

/** How far an arrow key moves or stretches a box, in points. */
const NUDGE = 3;
/** The size of a box that a button adds, in points: about two words. */
const ADDED = [120, 20] as const;
/** Directions on the page, which are the same in every language. */
const ARROWS: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -NUDGE, y: 0 },
  ArrowRight: { x: NUDGE, y: 0 },
  ArrowUp: { x: 0, y: -NUDGE },
  ArrowDown: { x: 0, y: NUDGE },
};

/** How far from a box a mouse still pulls it, in pixels. */
const NEAR = 8;
const isWithin = (at: Point, { x, y, width, height }: Box, room: number) =>
  at.x >= x - room && at.x <= x + width + room && at.y >= y - room && at.y <= y + height + room;

/** One page at a time, to draw boxes over what goes. The buttons and keys can do all of it too. */
export function RedactTool({ model, pages, colour, state, onChange, children }: Props) {
  const { t } = useLanguage();
  const keysId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [draws, setDraws] = useState(true);
  const [drawn, setDrawn] = useState<Box>();
  const rules = { area: pages.shapes[page] ?? { width: 1, height: 1 }, least: SMALLEST };
  const shape = rules.area;
  const here = state.boxes.filter((one) => one.page === page);
  const selected = here.find(({ key }) => key === state.selected);
  const { layer, placeOf, begin, follows, isHeld } = useBoxDrag(
    rules,
    () =>
      selected && {
        box: selected.box,
        onBox: (to) => {
          onChange((before) => changeBox(before, selected.key, to));
        },
      },
  );
  /** The chosen box takes the focus, so that the keys work at once. */
  const takesFocus = useRef(false);
  /** Only then it may be out of sight. */
  const addedByButton = useRef(false);
  useEffect(() => {
    if (!takesFocus.current) return;
    takesFocus.current = false;
    layer.current
      ?.querySelector<HTMLElement>('[data-selected=true] > button')
      ?.focus({ preventScroll: !addedByButton.current });
    addedByButton.current = false;
  });

  const select = (key: number | undefined) => {
    onChange((before) => ({ ...before, selected: key }));
  };
  const remove = (key: number) => {
    onChange((before) => removeBox(before, key));
    layer.current?.closest<HTMLElement>('.stage-scroller')?.focus({ preventScroll: true });
  };

  /** Where there is room in view, for who draws nothing. */
  const add = () => {
    const taken = here.map(({ box }) => box);
    const scroller = layer.current?.closest('.stage-scroller');
    const view = seenPart(scroller?.parentElement, shape);
    const box = firstPlace(ADDED, shape, { taken, view }, true);
    takesFocus.current = true;
    addedByButton.current = true;
    onChange((before) => addBoxes(before, [{ page, box }]));
  };
  const duplicate = ({ box }: RedactBox) => {
    takesFocus.current = true;
    onChange((before) => addBoxes(before, [{ page, box: besideBox(box, shape) }]));
  };
  const place = useRef(add);
  place.current = add;
  useEffect(() => {
    const scroller = layer.current?.closest('.stage-scroller');
    const onEnter = (event: Event) => {
      // On the page itself, and not on a box.
      if (event.target !== scroller || (event as KeyboardEvent).key !== 'Enter') return;
      event.preventDefault();
      place.current();
    };
    scroller?.addEventListener('keydown', onEnter);
    return () => scroller?.removeEventListener('keydown', onEnter);
  }, []);

  const draw = (event: PointerEvent) => {
    if (!draws) return;
    let last: Box | undefined;
    const from = { ...placeOf(event), width: 0, height: 0 };
    begin(
      event,
      'draw',
      from,
      (box) => {
        last = box;
        setDrawn(box);
      },
      (isKept) => {
        const box = isKept ? last : undefined;
        setDrawn(undefined);
        if (box === undefined) select(undefined);
        else {
          takesFocus.current = true;
          onChange((before) => addBoxes(before, [{ page, box }]));
        }
      },
    );
  };
  const hold = (event: PointerEvent, { key, box }: RedactBox, how: Hold) => {
    takesFocus.current = true;
    select(key);
    begin(event, how, box, (to) => {
      onChange((before) => changeBox(before, key, to));
    });
  };
  /**
   * What can be pulled reaches far out for a finger, over the next line and its box. A mouse is exact,
   * so further out it means what lies there.
   */
  const pull = (event: PointerEvent, one: RedactBox, grip: Grip) => {
    const at = placeOf(event);
    const near = (NEAR * shape.width) / Math.max(1, layer.current?.clientWidth ?? 1);
    if (event.pointerType === 'touch' || isWithin(at, one.box, near)) {
      hold(event, one, grip);
      return;
    }
    const other = here.findLast(({ box }) => isWithin(at, box, 0));
    if (other === undefined) draw(event);
    else hold(event, other, 'move');
  };
  const onKeyDown = (event: KeyboardEvent, one: RedactBox) => {
    const { key, box } = one;
    const by = ARROWS[event.key];
    const isCopy = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd';
    if (isCopy) {
      if (!event.repeat) duplicate(one);
    } else if (by !== undefined) {
      const change = event.shiftKey ? resizeWithin : moveWithin;
      onChange((before) => changeBox(before, key, change(box, by, rules)));
    } else if (event.key === 'Delete' || event.key === 'Backspace') remove(key);
    else return;
    event.preventDefault();
  };
  const bar: ObjectBar | undefined = selected && {
    label: t('redact.box', { number: here.indexOf(selected) + 1 }),
    actions: [
      {
        ...{ id: 'duplicate', label: t('thing.duplicate'), icon: 'copy' },
        onPress: () => {
          duplicate(selected);
        },
      },
      {
        ...{ id: 'delete', label: t('thing.delete'), icon: 'delete', isKept: true },
        startsGroup: true,
        onPress: () => {
          remove(selected.key);
        },
      },
    ],
  };
  return (
    <Workspace
      side={
        <>
          <div class="stage-tools" role="group" aria-label={t('redact.tools')}>
            <button type="button" class="button" data-kind="plain" onClick={add}>
              {t('redact.add')}
            </button>
            <button
              type="button"
              class="button"
              data-kind="plain"
              disabled={state.boxes.length === 0}
              onClick={() => {
                onChange((before) => ({ ...noBoxes, lastKey: before.lastKey }));
              }}
            >
              {t('redact.removeAll')}
            </button>
            <span role="status" class="hint">
              {t('redact.count', { count: state.boxes.length })}
            </span>
          </div>
          {children}
        </>
      }
      stage={
        <div ref={root} class="redact-stage">
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            onPage={setPage}
            help={
              <>
                <p>{t('redact.hint')}</p>
                <p id={keysId}>
                  {t('redact.keys')} {t('stage.place')}
                </p>
              </>
            }
            first={{ step: 'first.redact', isNeeded: state.boxes.length === 0 }}
            beside={<ObjectTools {...{ bar, root, isHeld }} />}
          >
            <div
              class="box-layer redact-layer"
              data-draws={draws}
              data-colour={colour}
              onPointerDown={draw}
              {...follows}
            >
              {here.map((one, index) => (
                <div
                  key={one.key}
                  class="placed"
                  data-box=""
                  data-selected={one.key === state.selected}
                  style={placeStyle(one.box, shape)}
                >
                  <button
                    type="button"
                    class="placed-item redact-box"
                    aria-label={t('redact.box', { number: index + 1 })}
                    aria-describedby={keysId}
                    aria-pressed={one.key === state.selected}
                    onPointerDown={(event) => {
                      hold(event, one, 'move');
                    }}
                    onFocus={() => {
                      select(one.key);
                    }}
                    onKeyDown={(event) => {
                      onKeyDown(event, one);
                    }}
                  />
                  {one.key === state.selected && (
                    <Grips
                      onHold={(event, grip) => {
                        pull(event, one, grip);
                      }}
                    />
                  )}
                </div>
              ))}
              {drawn !== undefined && (
                <div class="placed" style={placeStyle(drawn, shape)}>
                  <span class="placed-item redact-box" />
                </div>
              )}
            </div>
          </PageStage>
          <div class="stage-tools">
            <SegmentedChoice
              label={t('redact.mode')}
              segments={[
                { value: 'draw', label: t('redact.draw') },
                { value: 'scroll', label: t('redact.scroll') },
              ]}
              value={draws ? 'draw' : 'scroll'}
              onChange={(mode) => {
                setDraws(mode === 'draw');
              }}
            />
          </div>
        </div>
      }
    />
  );
}
