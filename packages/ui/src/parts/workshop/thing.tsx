import { useRef, useState } from 'preact/hooks';
import { dragBox, type Hold, type Point } from '../../box-drag.ts';
import type { Box } from '../../placement.ts';
import {
  ColourDots,
  CornerHandles,
  CountChip,
  FloatingBar,
  Hint,
  type ColourDot,
} from '../index.ts';
import type { Words } from './words.ts';

const PAGE = { width: 480, height: 640 };
const START: Box = { x: 60, y: 300, width: 190, height: 64 };

interface Props {
  readonly w: Words;
  readonly inks: readonly ColourDot<'black' | 'blue' | 'red'>[];
}

/** Two pages in something that scrolls, with one thing. Only to see the handles and the bar at work. */
export function ThingOnPage({ w, inks }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const thing = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState(START);
  const [ink, setInk] = useState<'black' | 'blue' | 'red'>('blue');
  const [isThere, setIsThere] = useState(true);
  const [isPulled, setIsPulled] = useState(false);
  const held = useRef<{ hold: Hold; start: Box; from: Point; pointer: number }>(undefined);

  const pointOf = ({ clientX, clientY }: PointerEvent): Point => {
    const around = page.current?.getBoundingClientRect();
    return { x: clientX - (around?.left ?? 0), y: clientY - (around?.top ?? 0) };
  };
  const take = (event: PointerEvent, hold: Hold) => {
    event.stopPropagation();
    if (held.current !== undefined) return;
    page.current?.setPointerCapture(event.pointerId);
    held.current = { hold, start: box, from: pointOf(event), pointer: event.pointerId };
    setIsPulled(true);
  };
  const end = (event: PointerEvent) => {
    if (held.current?.pointer !== event.pointerId) return;
    held.current = undefined;
    setIsPulled(false);
  };
  return (
    <div class="shop-stage">
      <div
        ref={area}
        class="shop-scroller"
        data-scroller=""
        tabIndex={0}
        role="group"
        aria-label={w.pages}
      >
        <div class="shop-pages">
          <div
            ref={page}
            class="shop-sheet"
            dir="ltr"
            data-page=""
            onPointerMove={(event) => {
              const now = held.current;
              if (now?.pointer !== event.pointerId) return;
              const next = dragBox({
                ...now,
                to: pointOf(event),
                area: PAGE,
                least: 24,
                ratio: START.width / START.height,
              });
              if (next !== undefined) setBox(next);
            }}
            onPointerUp={end}
            onPointerCancel={end}
          >
            {isThere && (
              <div
                ref={thing}
                class="shop-thing part-chosen"
                data-thing=""
                style={{
                  left: `${String(box.x)}px`,
                  top: `${String(box.y)}px`,
                  width: `${String(box.width)}px`,
                  height: `${String(box.height)}px`,
                  color: inks.find(({ value }) => value === ink)?.colour ?? '',
                }}
                onPointerDown={(event) => {
                  take(event, 'move');
                }}
              >
                <svg viewBox="0 0 150 52" aria-hidden="true">
                  <path d="M6 38c14-5 22-30 30-30s-10 36 0 36 10-18 20-18-2 16 12 16 22-10 34-10 18 5 42 2" />
                </svg>
                <CornerHandles onHold={take} />
              </div>
            )}
          </div>
          <div class="shop-sheet" />
          {isThere && (
            <FloatingBar
              label={w.chosen}
              moreLabel={w.more}
              within={area}
              isHidden={isPulled}
              at={() => thing.current?.getBoundingClientRect()}
              lead={<ColourDots label={w.ink} dots={inks} value={ink} onChange={setInk} />}
              actions={[
                {
                  id: 'duplicate',
                  label: w.duplicate,
                  icon: 'copy',
                  startsGroup: true,
                  onPress: () => undefined,
                },
                { id: 'file', label: w.saveFile, icon: 'download', onPress: () => undefined },
                {
                  id: 'delete',
                  label: w.delete,
                  icon: 'delete',
                  startsGroup: true,
                  isKept: true,
                  onPress: () => {
                    setIsThere(false);
                  },
                },
              ]}
            />
          )}
        </div>
      </div>
      <span class="shop-chip">
        <CountChip>
          <bdi>1 / 2</bdi>
        </CountChip>
      </span>
      <Hint of="sign" text={w.hint} />
    </div>
  );
}
