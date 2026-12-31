import { isolate } from '@pdf-tools/i18n/words';
import type { LineChange, LineTry, TextLine, TextLines } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ToolModel } from '../model.ts';
import { placeStyle } from '../page-stage.tsx';
import type { PageShape, PagesState, Rotation } from '../pages.ts';
import { turnedStyle } from '../picture.tsx';
import { useLanguage } from '../text.tsx';
import { seenPage, turnBox, turnShape } from '../turned.ts';
import { markedParts } from './line-marks.ts';
import {
  answerLine,
  dropLine,
  isUnfinished,
  leaveLine,
  openLine,
  resumeLine,
  textOfLine,
  typeInLine,
  type LineState,
  type OpenLine,
} from './line-state.ts';

interface Setup {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly state: LineState;
  readonly onChange: (by: (before: LineState) => LineState) => void;
  /** Lines can be chosen now: the tab is open, and nothing else is to be put on the page. */
  readonly isOpen: boolean;
  /** Nothing else on the page is chosen any more. */
  readonly onOpen: () => void;
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
}

interface LinesView {
  readonly over: ComponentChildren;
  readonly still: (page: number) => ComponentChildren;
  /** What can be done with the words of this page. */
  readonly note: string;
  readonly problem: string | undefined;
  /** For the line that is typed in. */
  readonly tools: ComponentChildren;
  /** Whether the click that comes now only ended the typing. Asked once for each. */
  readonly takesClick: () => boolean;
}

/** A changed line as the file will show it. */
interface Drawn {
  readonly url: string;
  readonly box: TextLine['box'];
}

const WHOLE = { width: 1, height: 1 };
/** Pixels for one point: sharp on most screens at the size that the page begins with. */
const SCALE = 4;
/** More than any line has. */
const MOST_LETTERS = 1000;
const KEYS: Readonly<Record<string, (at: number, count: number) => number>> = {
  ArrowDown: (at) => at + 1,
  ArrowRight: (at) => at + 1,
  ArrowUp: (at) => at - 1,
  ArrowLeft: (at) => at - 1,
  Home: () => 0,
  End: (_, count) => count - 1,
};
const nameOf = (page: number, line: number, text: string) =>
  `${String(page)} ${String(line)} ${text}`;

/** The lines that are in the file already, as a part of the tab "Text" (docs/tools/edit-pdf-line.md). */
export function useLines(setup: Setup): LinesView {
  const { model, pages, state, onChange, isOpen, onOpen, says } = setup;
  const { locale } = useLanguage();
  const { page, open } = state;
  const reading = useReading(model, page, isOpen || open !== undefined);
  const drawn = useDrawn(model, state);
  useAnswers(model, state, onChange);
  /** A line that cannot be changed was chosen, and this says why. */
  const [refused, setRefused] = useState<TextLine>();
  useEffect(() => {
    setRefused(undefined);
  }, [page, isOpen, open === undefined]);

  const field = useRef<HTMLInputElement>(null);
  /** The line that gets the focus once it is there again. */
  const focused = useRef<number>(undefined);
  /** Chosen while the engine still looked at the one before. */
  const next = useRef<TextLine>(undefined);
  const choose = (line: TextLine) => {
    setRefused(line.why === undefined ? undefined : line);
    if (line.why !== undefined) return;
    onOpen();
    if (open === undefined) onChange((before) => openLine(before, { ...line, page }));
    else if (isUnfinished(state)) field.current?.focus();
    else next.current = line;
  };
  useEffect(() => {
    const line = next.current;
    if (line === undefined || open !== undefined) return;
    next.current = undefined;
    choose(line);
  });

  const endsTyping = useRef(false);
  useEffect(() => {
    const onPointerDown = () => {
      endsTyping.current = false;
    };
    document.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, { capture: true });
    };
  }, []);

  const finish = (by: (before: LineState) => LineState) => {
    focused.current = open?.line;
    onChange(by);
  };
  const shape = seenPage(pages, page);
  const own = pages.shapes[page];
  const lines = reading?.lines ?? [];
  const opened = open?.page === page ? lines.find(({ line }) => line === open.line) : undefined;
  const reasonOf = (answer: LineTry | undefined): string | undefined => {
    switch (answer?.outcome) {
      case 'missing':
        return says('lineMissing', {
          letters: new Intl.ListFormat(locale, { type: 'disjunction' }).format(
            answer.letters.map(isolate),
          ),
        });
      case 'too-long':
        return says('lineLong');
      case 'unsure':
        return says('lineFont');
      case 'fits':
      case undefined:
        return undefined;
    }
  };
  const isElsewhere = open !== undefined && open.page !== page;
  const problem =
    isElsewhere && isUnfinished(state)
      ? says('lineUnfinished')
      : (reasonOf(open?.answer) ??
        (refused?.why === undefined
          ? undefined
          : says({ font: 'lineFont', script: 'lineScript', turned: 'lineTurned' }[refused.why])));

  const picturesOf = (of: number) =>
    state.changes
      .filter((one) => one.page === of && !(open?.page === of && open.line === one.line))
      .flatMap(({ line, text }) => {
        const picture = drawn.get(nameOf(of, line, text));
        return picture === undefined
          ? []
          : [
              <img
                key={line}
                class="line-picture"
                data-line-picture={line}
                alt=""
                src={picture.url}
                style={placeStyle(picture.box, WHOLE)}
              />,
            ];
      });
  /** As it was typed, until the engine has drawn it. */
  const waiting = state.changes.flatMap(({ page: at, line: number, text }) => {
    const line = lines.find((one) => one.line === number);
    const isShown = at === page && number !== opened?.line && !drawn.has(nameOf(at, number, text));
    return isShown && line !== undefined ? [{ line, text }] : [];
  });
  const turnOf = (line: TextLine) => ((line.turn + (shape?.by ?? 0)) % 360) as Rotation;
  const turnedPage = (of: number, children: ComponentChildren) => {
    const seen = seenPage(pages, of);
    return (
      seen !== undefined && (
        <div class="turned line-page" style={turnedStyle(seen.by, seen)}>
          {children}
        </div>
      )
    );
  };
  return {
    over: shape !== undefined && own !== undefined && (
      <>
        {turnedPage(
          page,
          <>
            {picturesOf(page)}
            {isOpen && (
              <Lines
                key={page}
                lines={lines.filter(({ line }) => line !== opened?.line)}
                boxOf={(line) =>
                  drawn.get(nameOf(page, line.line, textOfLine(state, { ...line, page })))?.box ??
                  line.box
                }
                textOf={(line) => textOfLine(state, { ...line, page })}
                focused={focused}
                onChoose={choose}
                says={says}
              />
            )}
          </>,
        )}
        {waiting.map(({ line, text }) => (
          <LineBox key={line.line} {...{ line, own }} page={shape} turn={turnOf(line)}>
            <span>{text}</span>
          </LineBox>
        ))}
        {open !== undefined && opened !== undefined && (
          <LineField
            key={nameOf(page, opened.line, '')}
            {...{ open, field, own }}
            line={opened}
            turn={turnOf(opened)}
            page={shape}
            label={says('lineField')}
            onText={(text) => {
              onChange((before) => typeInLine(before, text));
            }}
            onFocus={() => {
              onChange(resumeLine);
            }}
            onBlur={() => {
              endsTyping.current = true;
              onChange(leaveLine);
            }}
            onDone={() => {
              finish(leaveLine);
            }}
            onDrop={() => {
              finish(dropLine);
            }}
          />
        )}
      </>
    ),
    still: (of) => turnedPage(of, picturesOf(of)),
    note: [
      says(reading?.isScan === true ? 'lineScan' : 'only'),
      ...(reading?.isSigned === true ? [says('lineSigned')] : []),
    ].join(' '),
    problem,
    tools: open !== undefined && (
      <>
        {(
          [
            ['done', 'lineDone', leaveLine],
            ['keep', 'lineKeep', dropLine],
          ] as const
        ).map(([action, label, by]) => (
          <button
            key={action}
            type="button"
            class="button"
            data-kind="plain"
            data-line-action={action}
            onMouseDown={(event) => {
              // The field keeps the focus until the click, so that leaving it changes nothing yet.
              event.preventDefault();
            }}
            onClick={() => {
              finish(by);
            }}
          >
            {says(label)}
          </button>
        ))}
      </>
    ),
    takesClick: () => {
      const takes = endsTyping.current;
      endsTyping.current = false;
      setRefused(undefined);
      return takes;
    },
  };
}

interface LinesProps {
  readonly lines: readonly TextLine[];
  readonly boxOf: (line: TextLine) => TextLine['box'];
  readonly textOf: (line: TextLine) => string;
  readonly focused: { current: number | undefined };
  readonly onChoose: (line: TextLine) => void;
  readonly says: Setup['says'];
}

/** Every line of the page as a button. One of them is in the order of the Tab key, and arrows go on from it. */
function Lines({ lines, boxOf, textOf, focused, onChoose, says }: LinesProps) {
  const id = useId();
  const [active, setActive] = useState(0);
  const group = useRef<HTMLDivElement>(null);
  const goTo = (at: number) => {
    const button = group.current?.querySelectorAll<HTMLElement>('[data-line]')[at];
    if (button === undefined) return;
    setActive(at);
    button.focus();
  };
  useEffect(() => {
    if (focused.current === undefined) return;
    const at = lines.findIndex(({ line }) => line === focused.current);
    // It comes back when its field has closed, which waits for the engine.
    if (at < 0) return;
    focused.current = undefined;
    if (document.activeElement === document.body) goTo(at);
  });
  if (lines.length === 0) return null;
  const tab = Math.min(active, lines.length - 1);
  return (
    <div ref={group} role="group" aria-label={says('lines')} aria-describedby={id}>
      {lines.map((line, at) => (
        <button
          key={line.line}
          type="button"
          class="line"
          data-line={line.line}
          tabIndex={at === tab ? 0 : -1}
          // Where the file does not say its letters, or in another order, there is nothing to read out.
          aria-label={line.why === undefined ? textOf(line) : says('lineOther')}
          aria-disabled={line.why !== undefined}
          style={placeStyle(boxOf(line), WHOLE)}
          onFocus={() => {
            setActive(at);
          }}
          onKeyDown={(event) => {
            const to = KEYS[event.key]?.(at, lines.length);
            if (to === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
            event.preventDefault();
            event.stopPropagation();
            goTo(to);
          }}
          onClick={() => {
            onChoose(line);
          }}
        />
      ))}
      <span id={id} hidden>
        {says('lineKeys')}
      </span>
    </div>
  );
}

interface FieldProps {
  readonly open: OpenLine;
  readonly line: TextLine;
  readonly field: { current: HTMLInputElement | null };
  /** The page as it is in the file, and as it is seen. */
  readonly own: PageShape;
  readonly page: PageShape;
  /** Of the line on the page as it is seen. */
  readonly turn: Rotation;
  readonly label: string;
  readonly onText: (text: string) => void;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
  readonly onDone: () => void;
  readonly onDrop: () => void;
}

/**
 * Lies over the line and has its size. The letters are not those of the file, which no browser can show: what the
 * file will show takes their place as soon as the field closes.
 */
function LineField({ open, line, field, own, page, turn, label, ...on }: FieldProps) {
  const { onText, onFocus, onBlur, onDone, onDrop } = on;
  useLayoutEffect(() => {
    field.current?.focus({ preventScroll: true });
    field.current?.select();
  }, []);
  const isBad = isUnfinished({ open } as LineState);
  return (
    <LineBox {...{ line, own, page, turn, isBad }}>
      <span aria-hidden="true" class="line-marks">
        {markedParts(open.text, open.answer).map(({ text, isMarked }, at) =>
          isMarked ? <mark key={at}>{text}</mark> : text,
        )}
        &#8203;
      </span>
      <input
        ref={field}
        type="text"
        dir="auto"
        aria-label={label}
        aria-invalid={isBad}
        autocomplete="off"
        autocapitalize="off"
        spellcheck={false}
        maxLength={MOST_LETTERS}
        value={open.text}
        onInput={({ currentTarget }) => {
          onText(currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) return;
          event.preventDefault();
          (event.key === 'Enter' ? onDone : onDrop)();
        }}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    </LineBox>
  );
}

interface BoxProps extends Pick<FieldProps, 'line' | 'own' | 'page' | 'turn'> {
  readonly isBad?: boolean;
  readonly children: ComponentChildren;
}

/** Text at the place of a line, and as large as its letters. */
function LineBox({ line, own, page, turn, isBad, children }: BoxProps) {
  // As if the page was turned so that the line can be read.
  const upright = turnShape(own, line.turn);
  const inPoints = {
    ...{ x: line.box.x * own.width, y: line.box.y * own.height },
    ...{ width: line.box.width * own.width, height: line.box.height * own.height },
  };
  const box = turnBox(inPoints, ((360 - line.turn) % 360) as Rotation, own);
  const { inlineSize, ...place } = placeStyle(box, upright);
  return (
    <div class="turned typing-page" style={turnedStyle(turn, page)}>
      <div
        class="line-field"
        data-problem={isBad}
        style={{
          ...place,
          minInlineSize: inlineSize,
          fontSize: `${String((line.size / upright.width) * 100)}cqi`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** The lines of a page, read once. */
function useReading(model: ToolModel, page: number, isWanted: boolean): TextLines | undefined {
  const [known] = useState(() => new Map<number, TextLines>());
  const [asked] = useState(() => new Set<number>());
  const [, setCount] = useState(0);
  useEffect(() => {
    if (!isWanted || asked.has(page)) return;
    asked.add(page);
    void model
      .ask(page, (engine, id, at) => engine.textLines(id, at))
      .then((lines) => {
        // The engine can have been stopped meanwhile. The next look asks again.
        if (lines === undefined) asked.delete(page);
        else known.set(page, lines);
        setCount((count) => count + 1);
      });
  }, [page, isWanted]);
  return known.get(page);
}

/** The same lines, with the number that their page has in its own file. */
const linesAt = (lines: readonly LineChange[], page: number): readonly LineChange[] =>
  lines.map(({ line, text }) => ({ page, line, text }));

/** Asks the engine about what is typed. It never waits for more than the answer to one text. */
function useAnswers(model: ToolModel, state: LineState, onChange: Setup['onChange']): void {
  const isAsking = useRef(false);
  const [, setCount] = useState(0);
  const { open, changes } = state;
  useEffect(() => {
    if (open === undefined || open.answer !== undefined || isAsking.current) return;
    isAsking.current = true;
    const { page, line, text } = open;
    const change = { page, line, text };
    const others = changes.filter((one) => one.page === page);
    void model
      .ask(page, (engine, id, at) =>
        engine.tryLine(id, { page: at, line, text }, linesAt(others, at)),
      )
      .then((answer = { outcome: 'unsure' }) => {
        isAsking.current = false;
        onChange((before) => answerLine(before, change, answer));
        setCount((count) => count + 1);
      });
  });
}

/** Pictures of the changed lines of the open page. They stay for as long as the file is open. */
function useDrawn(model: ToolModel, { page, changes }: LineState): ReadonlyMap<string, Drawn> {
  const [drawn] = useState(() => new Map<string, Drawn>());
  const [, setCount] = useState(0);
  const isShown = useRef(true);
  useEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
      for (const { url } of drawn.values()) URL.revokeObjectURL(url);
      drawn.clear();
    };
  }, []);
  useEffect(() => {
    const own = changes.filter((one) => one.page === page);
    if (own.every(({ line, text }) => drawn.has(nameOf(page, line, text)))) return;
    void model
      .ask(page, (engine, id, at) => engine.drawLines(id, at, linesAt(own, at), SCALE))
      .then((pictures = []) => {
        if (!isShown.current) return;
        for (const { line, box, png } of pictures) {
          const text = own.find((one) => one.line === line)?.text;
          if (text === undefined) continue;
          const name = nameOf(page, line, text);
          const old = drawn.get(name);
          if (old !== undefined) URL.revokeObjectURL(old.url);
          drawn.set(name, { url: URL.createObjectURL(png), box });
        }
        setCount((count) => count + 1);
      });
  }, [page, changes]);
  return drawn;
}
