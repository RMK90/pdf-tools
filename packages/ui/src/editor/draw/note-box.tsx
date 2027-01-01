import { useLayoutEffect, useRef } from 'preact/hooks';
import type { PageShape } from '../../pages.ts';
import type { Box } from '../../placement.ts';
import { MAX_NOTE } from './drawn.ts';

interface Props {
  readonly label: string;
  readonly text: string;
  /** Of the sign, as it is seen. */
  readonly box: Box;
  readonly page: PageShape;
  /** It has just been put there, or somebody opens it. */
  readonly takesFocus: boolean;
  readonly onFocused: () => void;
  readonly onText: (text: string) => void;
  /** Back to the sign, which the arrow keys move. */
  readonly onLeave: () => void;
  readonly onSettle: () => void;
}

/** The words of a note, typed beside its sign. */
export function NoteBox({
  label,
  text,
  box,
  page,
  takesFocus,
  onFocused,
  onText,
  onLeave,
  onSettle,
}: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (!takesFocus) return;
    area.current?.focus();
    onFocused();
  });
  const share = (part: number, whole: number) => `${String((part / whole) * 100)}%`;
  const isLow = box.y + box.height / 2 > page.height / 2;
  return (
    <div
      class="note-box"
      style={{
        // Beside the sign, or as near to it as the page allows.
        insetInlineStart: `max(0px, min(${share(box.x, page.width)}, 100% - var(--note-inline-size)))`,
        ...(isLow
          ? { insetBlockEnd: `calc(${share(page.height - box.y, page.height)} + 0.75rem)` }
          : { insetBlockStart: `calc(${share(box.y + box.height, page.height)} + 0.75rem)` }),
      }}
    >
      <textarea
        ref={area}
        class="text-input"
        dir="auto"
        rows={3}
        aria-label={label}
        placeholder={label}
        autocomplete="off"
        spellcheck={false}
        maxLength={MAX_NOTE}
        value={text}
        onInput={({ currentTarget }) => {
          onText(currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || event.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          onLeave();
        }}
        onBlur={onSettle}
      />
    </div>
  );
}
