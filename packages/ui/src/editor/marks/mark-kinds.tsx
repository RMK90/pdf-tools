import { SegmentedChoice, type PartIconName } from '../../parts/index.ts';
import type { EditorTool } from '../contract.ts';
import type { WordStyle } from './marked.ts';

export type MarkKind = WordStyle['kind'];

/** What the marker leaves, for as long as the page is open: whoever comes back to it goes on as before. */
export const lastMark: { kind: MarkKind } = { kind: 'highlight' };

const KINDS = {
  highlight: ['highlight', 'markHighlight'],
  underline: ['underline', 'markUnderline'],
  strike: ['strike', 'markStrike'],
} as const satisfies Record<MarkKind, readonly [PartIconName, string]>;
const kinds = Object.keys(KINDS) as readonly MarkKind[];

interface Props {
  readonly says: (name: string) => string;
  /** The pen is a tool of its own. On a phone it stands beside the others, since "Mark" holds all four. */
  readonly hasPen: boolean;
  readonly value: MarkKind | 'pen';
  readonly onKind?: (kind: MarkKind) => void;
  readonly onTool: ((tool: EditorTool) => void) | undefined;
}

/** How words are marked, and the pen: one choice in the strips of both tools. */
export function MarkKinds({ says, hasPen, value, onKind, onTool }: Props) {
  return (
    <SegmentedChoice<MarkKind | 'pen'>
      label={says('markWith')}
      segments={[
        ...kinds.map((kind) => ({
          value: kind,
          icon: KINDS[kind][0],
          label: says(KINDS[kind][1]),
        })),
        ...(hasPen
          ? [{ value: 'pen' as const, icon: 'draw' as const, label: says('drawPen') }]
          : []),
      ]}
      value={value}
      onChange={(to) => {
        if (to === 'pen') onTool?.('draw');
        else {
          lastMark.kind = to;
          onKind?.(to);
          if (value === 'pen') onTool?.('highlight');
        }
      }}
    />
  );
}
