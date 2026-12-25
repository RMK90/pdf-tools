import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import type { ToolModel } from './model.ts';
import { PageStage, placeStyle } from './page-stage.tsx';
import type { PagesState } from './pages.ts';
import { firstPlace, moveBox, type Box } from './placement.ts';
import {
  addBoxes,
  boxBetween,
  changeBox,
  removeBox,
  noBoxes,
  resizeBox,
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

interface Point {
  readonly x: number;
  readonly y: number;
}
/** What the pointer that is down does. Places are in points of the page. */
type Drag = { readonly pointer: number; readonly from: Point } & (
  | { readonly does: 'draw'; readonly to: Point }
  | { readonly does: 'move' | 'resize'; readonly key: number; readonly box: Box }
);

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

/** One page at a time, to draw boxes over what goes. The buttons and keys can do all of it too. */
export function RedactTool({ model, pages, colour, state, onChange, children }: Props) {
  const { t } = useLanguage();
  const keysId = useId();
  const [page, setPage] = useState(0);
  const [draws, setDraws] = useState(true);
  const [drag, setDrag] = useState<Drag>();
  const layer = useRef<HTMLDivElement>(null);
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

  const shape = pages.shapes[page] ?? { width: 1, height: 1 };
  const here = state.boxes.filter((one) => one.page === page);
  const selected = here.find(({ key }) => key === state.selected);
  const select = (key: number | undefined) => {
    onChange((before) => ({ ...before, selected: key }));
  };
  const remove = (key: number) => {
    onChange((before) => removeBox(before, key));
    layer.current?.closest<HTMLElement>('.stage-scroller')?.focus({ preventScroll: true });
  };

  const placeOf = (event: PointerEvent): Point => {
    const area = layer.current?.getBoundingClientRect();
    if (area === undefined || area.width === 0) return { x: 0, y: 0 };
    return {
      x: ((event.clientX - area.left) / area.width) * shape.width,
      y: ((event.clientY - area.top) / area.height) * shape.height,
    };
  };
  const begin = (event: PointerEvent, drag: (at: Point) => Drag) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    layer.current?.setPointerCapture(event.pointerId);
    setDrag(drag(placeOf(event)));
  };
  const hold = (event: PointerEvent, { key, box }: RedactBox, does: 'move' | 'resize') => {
    takesFocus.current = true;
    select(key);
    begin(event, (from) => ({ pointer: event.pointerId, from, does, key, box }));
  };
  const follow = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    const to = placeOf(event);
    if (drag.does === 'draw') {
      setDrag({ ...drag, to });
      return;
    }
    const by = { x: to.x - drag.from.x, y: to.y - drag.from.y };
    const change = drag.does === 'move' ? moveBox : resizeBox;
    const box = change(drag.box, by, shape);
    onChange((before) => changeBox(before, drag.key, box));
  };
  const end = (event: PointerEvent, isKept: boolean) => {
    if (drag?.pointer !== event.pointerId) return;
    setDrag(undefined);
    if (drag.does !== 'draw') return;
    const box = isKept ? boxBetween(drag.from, placeOf(event), shape) : undefined;
    if (box === undefined) select(undefined);
    else {
      takesFocus.current = true;
      onChange((before) => addBoxes(before, [{ page, box }]));
    }
  };
  const onKeyDown = (event: KeyboardEvent, { key, box }: RedactBox) => {
    const by = ARROWS[event.key];
    if (by !== undefined) {
      const change = event.shiftKey ? resizeBox : moveBox;
      onChange((before) => changeBox(before, key, change(box, by, shape)));
    } else if (event.key === 'Delete' || event.key === 'Backspace') remove(key);
    else return;
    event.preventDefault();
  };
  const drawn = drag?.does === 'draw' ? boxBetween(drag.from, drag.to, shape) : undefined;
  return (
    <Workspace
      side={
        <>
          {' '}
          <p class="hint">{t('redact.hint')}</p>
          <div class="stage-tools" role="group" aria-label={t('redact.tools')}>
            <button
              type="button"
              class="button"
              data-kind="plain"
              onClick={() => {
                const others = here.map(({ box }) => box);
                const box = firstPlace(ADDED, shape, others, true);
                takesFocus.current = true;
                addedByButton.current = true;
                onChange((before) => addBoxes(before, [{ page, box }]));
              }}
            >
              {t('redact.add')}
            </button>
            <button
              type="button"
              class="button"
              data-kind="plain"
              disabled={selected === undefined}
              onClick={() => {
                if (selected !== undefined) remove(selected.key);
              }}
            >
              {t('redact.remove')}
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
        <>
          {' '}
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            onPage={setPage}
            help={<p id={keysId}>{t('redact.keys')}</p>}
          >
            <div
              ref={layer}
              class="redact-layer"
              data-draws={draws}
              data-colour={colour}
              // A press would give the focus to the area that scrolls, and a browser may scroll to it
              // then, away from under the pointer.
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onPointerDown={(event) => {
                if (!draws) return;
                begin(event, (from) => ({
                  pointer: event.pointerId,
                  from,
                  does: 'draw',
                  to: from,
                }));
              }}
              onPointerMove={follow}
              onPointerUp={(event) => {
                end(event, true);
              }}
              onPointerCancel={(event) => {
                end(event, false);
              }}
            >
              {here.map((one, index) => (
                <div
                  key={one.key}
                  class="placed"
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
                    <span
                      class="placed-corner"
                      onPointerDown={(event) => {
                        hold(event, one, 'resize');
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
          <div class="stage-tools" role="group" aria-label={t('redact.mode')}>
            {([true, false] as const).map((one) => (
              <button
                key={String(one)}
                type="button"
                class="button"
                data-kind="plain"
                aria-pressed={draws === one}
                onClick={() => {
                  setDraws(one);
                }}
              >
                {t(one ? 'redact.draw' : 'redact.scroll')}
              </button>
            ))}
          </div>
        </>
      }
    />
  );
}
