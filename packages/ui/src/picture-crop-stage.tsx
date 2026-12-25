import { isolate } from '@pdf-tools/i18n';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { formatPixels } from './format.ts';
import type { PixelSize } from './model.ts';
import { placeStyle, Stage } from './page-stage.tsx';
import { boxFrom, moveCrop, resizeCrop, type CropTarget } from './picture-crop.ts';
import type { Box } from './placement.ts';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly file: File;
  readonly pixels: PixelSize;
  readonly target: CropTarget;
  readonly box: Box;
  readonly onBox: (box: Box) => void;
  readonly children: ComponentChildren;
}

const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
type Corner = (typeof CORNERS)[number];
type Point = Readonly<Record<'x' | 'y', number>>;

type Drag = { readonly pointer: number } &
  /** The corner that stays where it is while the other one follows the pointer. */
  (
    | { readonly fixed: Point }
    /** The whole box follows, from where it was. */
    | { readonly from: Point; readonly box: Box }
  );

/** Share of the picture that one press of an arrow key goes. */
const KEY_STEP = 0.01;
const ARROWS: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/**
 * A picture with the part that stays. Draw a new one beside it, drag it, or pull its corners. The arrow
 * keys move it, and change its size with Shift.
 */
export function PictureCropStage({ file, pixels, target, box, onBox, children }: Props) {
  const { t } = useLanguage();
  const hintId = useId();
  const layer = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag>();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    // Without a type, so that the browser goes by the content, as when it was read.
    const made = URL.createObjectURL(file.slice());
    setUrl(made);
    return () => {
      URL.revokeObjectURL(made);
    };
  }, [file]);

  const placeOf = (event: PointerEvent): Point => {
    const area = layer.current?.getBoundingClientRect();
    if (area === undefined || area.width === 0) return { x: 0, y: 0 };
    const inside = (share: number) => Math.min(Math.max(share, 0), 1);
    return {
      x: inside((event.clientX - area.left) / area.width) * pixels.width,
      y: inside((event.clientY - area.top) / area.height) * pixels.height,
    };
  };
  const begin = (event: PointerEvent, on: Corner | 'box' | 'picture') => {
    if (event.button !== 0) return;
    event.stopPropagation();
    layer.current?.setPointerCapture(event.pointerId);
    const pointer = event.pointerId;
    const from = placeOf(event);
    // A box over the whole picture leaves no room beside it, and cannot move: draw a new one there.
    const canMove = box.width < pixels.width || box.height < pixels.height;
    if (on === 'picture' || (on === 'box' && !canMove)) setDrag({ pointer, fixed: from });
    else if (on === 'box') setDrag({ pointer, from, box });
    else {
      const fixed = {
        x: on.endsWith('left') ? box.x + box.width : box.x,
        y: on.startsWith('top') ? box.y + box.height : box.y,
      };
      setDrag({ pointer, fixed });
    }
  };
  const follow = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    const to = placeOf(event);
    if ('fixed' in drag) {
      const drawn = boxFrom(drag.fixed, to, pixels, target.ratio);
      if (drawn !== undefined) onBox(drawn);
      return;
    }
    const by = { x: Math.round(to.x - drag.from.x), y: Math.round(to.y - drag.from.y) };
    onBox(moveCrop(drag.box, by, pixels));
  };
  const end = (event: PointerEvent) => {
    if (drag?.pointer === event.pointerId) setDrag(undefined);
  };
  const pressKey = (event: KeyboardEvent) => {
    const way = ARROWS[event.key];
    if (way === undefined) return;
    event.preventDefault();
    const step = Math.max(1, Math.round(Math.max(pixels.width, pixels.height) * KEY_STEP));
    const by = { x: way.x * step, y: way.y * step };
    onBox(event.shiftKey ? resizeCrop(box, by, pixels, target.ratio) : moveCrop(box, by, pixels));
  };

  const isEnlarged = target.size !== undefined && box.width < target.size.width - 1;
  return (
    <Workspace
      side={children}
      stage={
        <>
          <Stage
            shape={pixels}
            name={t('cropImage.stage')}
            isDrawn={url !== undefined}
            help={<p id={hintId}>{t('cropImage.how')}</p>}
            bar={
              <span data-crop-size role="status">
                {t('cropImage.size', { size: isolate(formatPixels(box)) })}
              </span>
            }
          >
            {url !== undefined && <img src={url} alt="" draggable={false} />}
            <div
              ref={layer}
              class="crop-layer"
              data-draws="true"
              onPointerDown={(event) => {
                begin(event, 'picture');
              }}
              onPointerMove={follow}
              onPointerUp={end}
              onPointerCancel={end}
            >
              <div
                class="crop-kept"
                data-crop-box
                data-round={target.isRound}
                tabIndex={0}
                role="group"
                aria-label={t('cropImage.box')}
                aria-describedby={hintId}
                style={placeStyle(box, pixels)}
                onKeyDown={pressKey}
                onPointerDown={(event) => {
                  begin(event, 'box');
                }}
              >
                {CORNERS.map((corner) => (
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
          </Stage>
          <p class="hint stage-note" role="status">
            {isEnlarged && t('cropImage.enlarged')}
          </p>
        </>
      }
    />
  );
}
