import type { SeenBox } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { boxToMargins, marginBox, marginsOf } from './crop.ts';
import type { OptionValues, ToolModel } from './model.ts';
import { PageStage, placeStyle } from './page-stage.tsx';
import { keptPages, type PagesState } from './pages.ts';
import type { Box } from './placement.ts';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly options: OptionValues;
  readonly onOptions: (change: OptionValues) => void;
  readonly children: ComponentChildren;
}

const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
type Corner = (typeof CORNERS)[number];

interface Drag {
  readonly pointer: number;
  /** The place that stays where it is while the other corner follows the pointer. */
  readonly fixed: { readonly x: number; readonly y: number };
}

/** A press that moves less than this, in points, was not meant as a drawing. */
const SMALLEST = 8;

/**
 * One page with the part that stays. Drawing on it sets the margins, and the fields for the margins
 * show there: whatever the pointer can do, the keyboard does in the fields.
 */
export function CropStage({ model, pages, options, onOptions, children }: Props) {
  const { t } = useLanguage();
  const [page, setPage] = useState(0);
  const [trimmed, setTrimmed] = useState<{ readonly key: string; readonly box?: SeenBox }>();
  const [drag, setDrag] = useState<Drag>();
  const layer = useRef<HTMLDivElement>(null);
  const shape = pages.shapes[page] ?? { width: 1, height: 1 };
  const isTrim = options['how'] === 'trim';
  const isChosen = keptPages(pages, 'some').some((item) => item.page === page);

  const key = `${String(page)} ${String(options['space'])}`;
  useEffect(() => {
    if (!isTrim) return;
    let isCurrent = true;
    void model.trimBox(page, Number(options['space'])).then((box) => {
      if (isCurrent) setTrimmed(box === undefined ? { key } : { key, box });
    });
    return () => {
      isCurrent = false;
    };
  }, [model, isTrim, page, key]);

  const whole: SeenBox = [0, 0, shape.width, shape.height];
  const trimBox = trimmed?.key === key ? trimmed.box : undefined;
  const kept = isChosen ? (isTrim ? trimBox : marginBox(shape, marginsOf(options))) : whole;
  const [x, y, width, height] = kept ?? whole;
  const box = { x, y, width, height };

  const placeOf = (event: PointerEvent) => {
    const area = layer.current?.getBoundingClientRect();
    if (area === undefined || area.width === 0) return { x: 0, y: 0 };
    const inside = (value: number, most: number) => Math.min(Math.max(value, 0), most);
    return {
      x: inside(((event.clientX - area.left) / area.width) * shape.width, shape.width),
      y: inside(((event.clientY - area.top) / area.height) * shape.height, shape.height),
    };
  };
  const begin = (event: PointerEvent, corner?: Corner) => {
    if (event.button !== 0 || isTrim || !isChosen) return;
    event.stopPropagation();
    layer.current?.setPointerCapture(event.pointerId);
    const fixed =
      corner === undefined
        ? placeOf(event)
        : {
            x: corner.endsWith('left') ? x + width : x,
            y: corner.startsWith('top') ? y + height : y,
          };
    setDrag({ pointer: event.pointerId, fixed });
  };
  const follow = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    const to = placeOf(event);
    const drawn: Box = {
      x: Math.min(to.x, drag.fixed.x),
      y: Math.min(to.y, drag.fixed.y),
      width: Math.abs(to.x - drag.fixed.x),
      height: Math.abs(to.y - drag.fixed.y),
    };
    if (drawn.width < SMALLEST || drawn.height < SMALLEST) return;
    onOptions({ ...boxToMargins(drawn, shape) });
  };
  const end = (event: PointerEvent) => {
    if (drag?.pointer === event.pointerId) setDrag(undefined);
  };
  return (
    <Workspace
      side={
        <>
          {!isTrim && <p class="hint">{t('crop.draw')}</p>}
          {children}
        </>
      }
      stage={
        <PageStage shapes={pages.shapes} images={model.pageImages} page={page} onPage={setPage}>
          <div
            ref={layer}
            class="crop-layer"
            data-draws={!isTrim && isChosen}
            onPointerDown={(event) => {
              begin(event);
            }}
            onPointerMove={follow}
            onPointerUp={end}
            onPointerCancel={end}
          >
            <div class="crop-kept" data-kept style={placeStyle(box, shape)}>
              {!isTrim &&
                isChosen &&
                CORNERS.map((corner) => (
                  <span
                    key={corner}
                    class="crop-corner"
                    data-corner={corner}
                    onPointerDown={(event) => {
                      begin(event, corner);
                    }}
                  />
                ))}
            </div>
          </div>
        </PageStage>
      }
    />
  );
}
