import {
  FILL_OPACITY,
  FILLS,
  LINES,
  NOTE_LINE,
  NOTE_SIZE,
  noteWays,
  type Way,
} from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import type { Rotation } from '../../pages.ts';
import { turnedStyle } from '../../picture.tsx';
import type { Box } from '../../placement.ts';
import { TEXT_COLOURS, type TextColour } from '../../text-items.ts';
import { boxAround, waysOf, type NewDrawing } from './drawn.ts';

/** In pixels: how near to a line a finger or the mouse takes hold of it. */
const HOLD = 20;

const rgb = (parts: readonly number[]) =>
  `rgb(${parts.map((part) => Math.round(part * 255)).join(' ')})`;
const inkOf = (colour: TextColour) => rgb(TEXT_COLOURS[colour]);

const pathOf = ({ start, curves, isClosed = false }: Way) =>
  `M${start.join(' ')}${curves.map((curve) => `C${curve.join(' ')}`).join('')}${isClosed ? 'Z' : ''}`;
/** A long drawing is worked out once, and not again for every movement of something else. */
const paths = new WeakMap<NewDrawing, string>();
function linesOf(item: NewDrawing): string {
  const known = paths.get(item);
  if (known !== undefined) return known;
  const path = waysOf(item).map(pathOf).join('');
  paths.set(item, path);
  return path;
}

interface Props {
  readonly item: NewDrawing;
  /** What of its page is shown, in points. All around the drawing if not said. */
  readonly view?: Box;
}

/** A drawing as it will be in the file, from the same curves. */
export function Lines({ item, view = boxAround(item) }: Props) {
  if (item.kind === 'stamp') return null;
  if (item.kind === 'note') return <NoteSign colour={item.colour} />;
  const path = linesOf(item);
  const fill = 'fill' in item ? rgb(FILLS[item.fill]) : 'none';
  return (
    <Drawing view={view} kind={'fill' in item ? 'filled' : 'open'}>
      <path
        d={path}
        fill={fill}
        fill-opacity={FILL_OPACITY}
        stroke={inkOf(item.colour)}
        stroke-width={LINES[item.line]}
        // A box keeps its corners, as in the file.
        stroke-linejoin={item.kind === 'box' ? 'miter' : 'round'}
        stroke-linecap="round"
      />
      <path class="lines-hold" d={path} stroke-width={HOLD} vector-effect="non-scaling-stroke" />
    </Drawing>
  );
}

const NoteSign = ({ colour }: { readonly colour: TextColour }) => (
  <Drawing view={{ x: 0, y: 0, width: NOTE_SIZE, height: NOTE_SIZE }} kind="note">
    {noteWays.map((way, at) => (
      <path
        key={at}
        d={pathOf(way)}
        fill={at === 0 ? rgb(FILLS.yellow) : 'none'}
        fill-opacity={FILL_OPACITY}
        stroke={inkOf(colour)}
        stroke-width={NOTE_LINE}
        stroke-linejoin="round"
        stroke-linecap="round"
      />
    ))}
  </Drawing>
);

function Drawing({
  view: { x, y, width, height },
  kind,
  children,
}: {
  readonly view: Box;
  readonly kind: 'filled' | 'open' | 'note';
  readonly children: ComponentChildren;
}) {
  return (
    <svg
      class="lines"
      data-kind={kind}
      viewBox={[x, y, width, height].join(' ')}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/** The same on a page that was turned after it was drawn. "box" is where it is seen now. */
export function TurnedLines({
  item,
  turn,
  box,
}: {
  readonly item: NewDrawing;
  readonly turn: Rotation;
  readonly box: Box;
}) {
  if (turn === 0) return <Lines item={item} />;
  return (
    <div class="turned" style={turnedStyle(turn, box)}>
      <Lines item={item} />
    </div>
  );
}
