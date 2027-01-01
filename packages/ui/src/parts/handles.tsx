import type { Grip } from '../box-drag.ts';

const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
const SIDES = ['left', 'right'] as const;

interface Props {
  /** "sides" has one more at each side, for the width of a text. */
  readonly kind?: 'corners' | 'sides' | undefined;
  /** A press on one. What follows is up to the caller: capture the pointer on a layer that stays. */
  readonly onHold: (event: PointerEvent, grip: Grip) => void;
}

/**
 * What a chosen thing is resized with: 22 px to see, 44 to touch. Left is left in every language. They lie on the
 * edge of the nearest element with a position, which is the box of the thing, and take no focus: with the keyboard
 * the thing itself is resized.
 *
 * Into a small thing they reach by a quarter at most, so that its middle can still be dragged. The class `part-chosen`
 * on the box draws the line around it.
 */
export function CornerHandles({ kind = 'corners', onHold }: Props) {
  const grips: readonly Grip[] = kind === 'sides' ? [...SIDES, ...CORNERS] : CORNERS;
  return (
    <>
      {grips.map((grip) => (
        <span key={grip} class="part-knob" data-knob={grip} aria-hidden="true" />
      ))}
      {grips.map((grip) => (
        <span
          key={grip}
          class="part-handle"
          data-grip={grip}
          aria-hidden="true"
          onPointerDown={(event) => {
            onHold(event, grip);
          }}
        />
      ))}
    </>
  );
}
