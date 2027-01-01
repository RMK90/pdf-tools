import { boxWay, wordLine, type Way } from '@pdf-tools/pdf-core';
import type { Rotation } from '../../pages.ts';
import { turnedStyle } from '../../picture.tsx';
import type { Box } from '../../placement.ts';
import { rgbOf, type AddedMark } from './marked.ts';

const pathOf = ({ start, curves, isClosed = false }: Way) =>
  `M${start.join(' ')}${curves.map((curve) => `C${curve.join(' ')}`).join('')}${isClosed ? 'Z' : ''}`;

/** A mark along words as it will be in the file, from the same lines. */
export function WordLines({
  mark,
  view,
  turn,
  box,
}: {
  readonly mark: AddedMark;
  /** On its page as the file has it. */
  readonly view: Box;
  readonly turn: Rotation;
  /** Where it is seen now. */
  readonly box: Box;
}) {
  const color = `rgb(${rgbOf(mark.kind, mark.colour)
    .map((part) => Math.round(part * 255))
    .join(' ')})`;
  const { x, y, width, height } = view;
  return (
    <div class="turned" style={turnedStyle(turn, box)}>
      <svg
        class="lines"
        data-kind={mark.kind === 'highlight' ? 'filled' : 'open'}
        viewBox={[x, y, width, height].join(' ')}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {mark.kind === 'highlight' ? (
          <path d={mark.areas.map((area) => pathOf(boxWay(area))).join('')} fill={color} />
        ) : (
          mark.areas.map((area, at) => {
            const { way, line } = wordLine(area, mark.kind);
            return <path key={at} d={pathOf(way)} stroke={color} stroke-width={line} />;
          })
        )}
      </svg>
    </div>
  );
}
