import type { FileWords } from '@pdf-tools/pdf-core';
import { locales } from '@pdf-tools/i18n/words';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { PageShape } from '../../pages.ts';
import type { Box } from '../../placement.ts';
import { useLanguage } from '../../text.tsx';
import { Written } from './written.tsx';

interface Props {
  readonly label: string;
  readonly text: string;
  readonly mostLetters: number;
  /** Of the mark, as it is seen. */
  readonly box: Box;
  readonly page: PageShape;
  /** Who wrote it and when, for a mark of the file. */
  readonly by?: FileWords | undefined;
  /** What becomes of that when the words are changed. */
  readonly hint?: string;
  readonly replies?: readonly FileWords[] | undefined;
  readonly repliesLabel?: string;
  /** Undefined where the words cannot be changed. */
  readonly onText?: ((text: string) => void) | undefined;
  /** It was opened to write in it. */
  readonly takesFocus: boolean;
  readonly onFocused: () => void;
  /** Back to the mark. */
  readonly onLeave: () => void;
  readonly onSettle: () => void;
}

/** What is said about a mark, beside it: the note itself, and the replies that a file holds. */
export function MarkBox({
  label,
  text,
  mostLetters,
  box,
  page,
  by,
  hint,
  replies = [],
  repliesLabel,
  onText,
  takesFocus,
  onFocused,
  onLeave,
  onSettle,
}: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (!takesFocus || area.current === null) return;
    area.current.focus({ preventScroll: true });
    onFocused();
  });
  const share = (part: number, whole: number) => `${String((part / whole) * 100)}%`;
  const { dir } = locales[useLanguage().locale];
  const isLow = box.y + box.height / 2 > page.height / 2;
  return (
    <div
      class="note-box mark-box"
      style={{
        insetInlineStart: `max(0px, min(${share(box.x, page.width)}, 100% - var(--note-inline-size)))`,
        ...(isLow
          ? { insetBlockEnd: `calc(${share(page.height - box.y, page.height)} + 0.5rem)` }
          : { insetBlockStart: `calc(${share(box.y + box.height, page.height)} + 0.5rem)` }),
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        onLeave();
      }}
    >
      {by !== undefined && (
        <p class="mark-written" dir={dir}>
          <Written of={by} isNamed />
        </p>
      )}
      <textarea
        ref={area}
        class="text-input"
        dir="auto"
        rows={3}
        aria-label={label}
        placeholder={label}
        autocomplete="off"
        spellcheck={false}
        maxLength={mostLetters}
        readOnly={onText === undefined}
        value={text}
        onInput={({ currentTarget }) => {
          onText?.(currentTarget.value);
        }}
        onBlur={onSettle}
      />
      {onText !== undefined && (by?.author ?? by?.date) !== undefined && (
        <p class="hint mark-hint" dir={dir}>
          {hint}
        </p>
      )}
      {replies.length > 0 && (
        <div role="group" aria-label={repliesLabel} class="mark-replies" dir={dir}>
          <p class="hint">{repliesLabel}</p>
          <ul>
            {replies.map((reply, at) => (
              <li key={at}>
                <Written of={reply} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
