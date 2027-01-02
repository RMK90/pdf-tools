import { isolate } from '@pdf-tools/i18n/words';
import type { LineChange, LinePreview, LineTry, TextLine, TextLines } from '@pdf-tools/pdf-core';
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ToolModel } from '../model.ts';
import { placeStyle } from '../page-stage.tsx';
import type { PageShape, PagesState, Rotation } from '../pages.ts';
import { FloatingBar, type BarAction } from '../parts/floating-bar.tsx';
import { turnedStyle } from '../picture.tsx';
import { useLanguage } from '../text.tsx';
import { seenPage, turnBox, turnShape, type TurnedPage } from '../turned.ts';
import { markedParts } from './line-marks.ts';
import {
  answerLine,
  changeOf,
  dropLine,
  isSameLine,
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
  /** Holds the pages. */
  readonly root: RefObject<HTMLElement | null>;
  readonly state: LineState;
  readonly onChange: (by: (before: LineState) => LineState) => void;
  /** Lines can be chosen now: the tab is open, and nothing else is to be put on the page. */
  readonly isOpen: boolean;
  /** Its tab is open, whatever is to be put on the page. */
  readonly isInView: boolean;
  /** Nothing else on the page is chosen any more. */
  readonly onOpen: () => void;
  /** A press on the page beside all lines, in points of the page as it is seen. */
  readonly onBeside: (at: Spot) => void;
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
}

interface LinesView {
  readonly over: ComponentChildren;
  /** Lies below the words and all things: the changed lines of a page, whether it is the open one or not. */
  readonly under: (page: number) => ComponentChildren;
  /** What can be done with the words of this page. */
  readonly note: string;
  /** The note says that the open line goes into another font. */
  readonly isTold: boolean;
  readonly problem: string | undefined;
  /** For the line that is typed in: a bar below it, for the place beside the pages. */
  readonly tools: ComponentChildren;
  /** A click on the page beside everything that can be pressed there now. */
  readonly onBlank: (at: Spot) => void;
  /** Before a link on the page hears of a click. A finger goes through the lines, which lie over it. */
  readonly onClick: (event: MouseEvent) => void;
}

interface Spot {
  readonly x: number;
  readonly y: number;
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
/** A picture of a line, by all that it shows. */
const nameOf = (page: number, { line, text, inOurs = [] }: Omit<LineChange, 'page'>) =>
  JSON.stringify([page, line, text, inOurs]);

/** The lines that are in the file already, as a part of the tab "Text" (docs/tools/edit-pdf-line.md). */
export function useLines(setup: Setup): LinesView {
  const { model, pages, root, state, onChange, isOpen, isInView, onOpen, onBeside, says } = setup;
  const { locale, isTouch } = useLanguage();
  const { page, open } = state;
  const { reading, isComing } = useReading(model, pages, page, isOpen || open !== undefined);
  const drawn = useDrawn(model, state);
  useAnswers(model, state, onChange);
  /** A line that cannot be changed was chosen, and this says why. */
  const [refused, setRefused] = useState<TextLine>();
  useEffect(() => {
    setRefused(undefined);
  }, [page, isOpen, open === undefined]);

  const field = useRef<HTMLInputElement>(null);
  const tools = useRef<HTMLDivElement>(null);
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
    else {
      next.current = line;
      onChange(leaveLine);
    }
  };
  useEffect(() => {
    // The one before has stayed open after all, to show that it goes into another font.
    if (open?.isLeft === false) next.current = undefined;
  }, [open?.isLeft]);
  useEffect(() => {
    const line = next.current;
    if (line === undefined || open !== undefined) return;
    next.current = undefined;
    choose(line);
  });

  const shape = seenPage(pages, page);
  /** In points of the page as it is seen. */
  const spotOn = (stage: Element, { clientX, clientY }: MouseEvent): Spot => {
    const box = stage.getBoundingClientRect();
    const points = (shape?.width ?? 0) / box.width;
    return { x: (clientX - box.left) * points, y: (clientY - box.top) * points };
  };
  /** The line whose field the last press has closed. That press does nothing else, unless it is on another line. */
  const ended = useRef<number>(undefined);
  /** Where that press was. Closing the field can make the note above shorter, and the page moves below the finger. */
  const pressedAt = useRef<Spot>(undefined);
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      ended.current = undefined;
      const stage = event.target instanceof Element ? event.target.closest('.stage') : null;
      pressedAt.current = stage === null ? undefined : spotOn(stage, event);
    };
    document.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, { capture: true });
    };
  });

  /** Once the keys are neither in the field nor in the bar beside it. */
  const leaveSoon = () => {
    if (opened === undefined) return;
    ended.current = opened.line;
    // A closed line gives the page new words. A finger that is on the old ones would press nothing.
    setTimeout(() => {
      const { activeElement: active } = document;
      if (active === field.current || tools.current?.contains(active) === true) return;
      onChange((before) =>
        before.open !== undefined && isSameLine(before.open, { page, line: opened.line })
          ? leaveLine(before)
          : before,
      );
    });
  };
  const finish = (by: (before: LineState) => LineState) => {
    focused.current = open?.line;
    onChange(by);
  };
  const own = pages.shapes[page];
  const lines = reading?.lines ?? [];
  const opened = open?.page === page ? lines.find(({ line }) => line === open.line) : undefined;
  const told = opened === undefined ? undefined : open?.told;
  const eitherOf = (letters: readonly string[]) =>
    new Intl.ListFormat(locale, { type: 'disjunction' }).format(letters.map(isolate));
  const reasonOf = (answer: LineTry | undefined): string | undefined => {
    switch (answer?.outcome) {
      case 'missing':
        return [
          says('lineMissing', { letters: eitherOf(answer.letters) }),
          ...(answer.isEarly === true ? [says('ownFontEarly')] : []),
        ].join(' ');
      case 'too-long':
        return says('lineLong');
      case 'unsure':
        return says('lineFont');
      case 'fits':
      case undefined:
        return undefined;
    }
  };
  const boxNow = (line: TextLine) =>
    drawn.get(nameOf(page, changeOf(state, { ...line, page })))?.box ?? line.box;
  const lineAt = (at: Spot) =>
    isOpen && shape !== undefined && own !== undefined
      ? lines.find((one) => isIn(boxOnPage(boxNow(one), own, shape), at))
      : undefined;
  /** A press on a page whose lines were not read yet, as on one that opens with this press. */
  const [pressed, setPressed] = useState<Spot & { readonly page: number }>();
  useEffect(() => {
    if (pressed === undefined || (pressed.page === page && isOpen && isComing())) return;
    setPressed(undefined);
    if (pressed.page !== page) return;
    const line = lineAt(pressed);
    if (line === undefined) onBeside(pressed);
    else choose(line);
  });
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
      .flatMap((one) => {
        const { line } = one;
        const picture = drawn.get(nameOf(of, one));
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
  const waiting = state.changes.flatMap((change) => {
    const line = lines.find((one) => one.line === change.line);
    const isShown =
      change.page === page && change.line !== opened?.line && !drawn.has(nameOf(page, change));
    return isShown && line !== undefined ? [{ line, text: change.text }] : [];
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
            {isOpen && (
              <Lines
                key={page}
                lines={lines.filter(({ line }) => line !== opened?.line)}
                boxOf={boxNow}
                textOf={(line) => textOfLine(state, { ...line, page })}
                focused={focused}
                onChoose={choose}
                says={says}
              />
            )}
          </>,
        )}
        {open !== undefined && opened !== undefined && (
          <LineField
            key={`${String(page)} ${String(opened.line)}`}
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
            onBlur={leaveSoon}
            onTools={() => {
              tools.current?.querySelector('button')?.focus();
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
    under: (of) => (
      <>
        {turnedPage(of, picturesOf(of))}
        {of === page &&
          shape !== undefined &&
          own !== undefined &&
          waiting.map(({ line, text }) => (
            <LineBox key={line.line} {...{ line, own }} page={shape} turn={turnOf(line)}>
              <span>{text}</span>
            </LineBox>
          ))}
      </>
    ),
    isTold: told !== undefined,
    note:
      told === undefined
        ? [
            ...(reading?.isScan === true
              ? [says('lineScan')]
              : !isInView
                ? [says('only')]
                : // A tick or a date is to be placed, and a click on a line does that.
                  isOpen
                  ? [says(isTouch ? 'lineHowTap' : 'lineHow')]
                  : []),
            ...(reading?.isSigned === true ? [says('lineSigned')] : []),
          ].join(' ')
        : says('ownFontShown', { letters: eitherOf(told.letters) }),
    problem,
    tools: open !== undefined && opened !== undefined && (
      <LineTools
        place={tools}
        {...{ root, field, says }}
        onDone={() => {
          finish(leaveLine);
        }}
        onDrop={() => {
          finish(dropLine);
        }}
        onLeft={leaveSoon}
      />
    ),
    onBlank: (at) => {
      const last = ended.current;
      ended.current = undefined;
      setRefused(undefined);
      const line = lineAt(last === undefined ? at : (pressedAt.current ?? at));
      if (line !== undefined && line.line !== last) choose(line);
      else if (last === undefined && opened !== undefined && !isUnfinished(state))
        finish(leaveLine);
      else if (last !== undefined) return;
      else if (isOpen && reading === undefined) setPressed({ ...at, page });
      else onBeside(at);
    },
    onClick: (event) => {
      const target = event.target as Element;
      const stage = target.closest('.stage');
      if (stage !== null && target === stage) {
        // The line came between the press and the release, so this click is neither for it nor for the page.
        const at = lineAt(spotOn(stage, event));
        if (at === undefined || pressedAt.current === undefined) return;
        if (lineAt(pressedAt.current)?.line !== at.line) return;
        event.stopPropagation();
        choose(at);
        return;
      }
      // The keyboard presses links too, at no place on the page.
      if (stage === null || !target.matches('.page-link') || event.detail === 0) return;
      const line = lineAt(spotOn(stage, event));
      if (line === undefined) return;
      event.stopPropagation();
      choose(line);
    },
  };
}

/** Of a line, in points of the page as it is seen. */
const boxOnPage = (box: TextLine['box'], own: PageShape, { by }: TurnedPage) =>
  turnBox(inPoints(box, own), by, own);
const inPoints = ({ x, y, ...size }: TextLine['box'], { width, height }: PageShape) => ({
  ...{ x: x * width, y: y * height },
  ...{ width: size.width * width, height: size.height * height },
});
const isIn = (box: PageShape & Spot, { x, y }: Spot) =>
  x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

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
  /** On to what can be done with it. */
  readonly onTools: () => void;
  readonly onDone: () => void;
  readonly onDrop: () => void;
}

/**
 * Lies over the line and has its size. The letters are not those of the file, which no browser can show: what the
 * file will show takes their place as soon as the field closes.
 */
function LineField({ open, line, field, own, page, turn, label, ...on }: FieldProps) {
  const { onText, onFocus, onBlur, onDone, onDrop, onTools } = on;
  useLayoutEffect(() => {
    field.current?.focus({ preventScroll: true });
    field.current?.select();
  }, []);
  const isBad = isUnfinished({ open } as LineState);
  return (
    <LineBox {...{ line, own, page, turn, isBad }}>
      {open.told !== undefined && <Preview {...open.told.preview} {...{ line, own }} />}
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
          if (event.isComposing) return;
          if (event.key === 'Tab' && !event.shiftKey) {
            // The bar stands after all pages, and the line would be closed on the way there.
            event.preventDefault();
            onTools();
          }
          if (event.key !== 'Enter' && event.key !== 'Escape') return;
          event.preventDefault();
          (event.key === 'Enter' ? onDone : onDrop)();
        }}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    </LineBox>
  );
}

interface ToolsProps {
  readonly place: RefObject<HTMLDivElement | null>;
  readonly root: RefObject<HTMLElement | null>;
  readonly field: RefObject<HTMLInputElement | null>;
  readonly says: Setup['says'];
  readonly onDone: () => void;
  readonly onDrop: () => void;
  /** The keys have left it. */
  readonly onLeft: () => void;
}

/** The two ends of a changed line, in a bar below it: people read what stands above. */
function LineTools({ place, root, field, says, onDone, onDrop, onLeft }: ToolsProps) {
  const within = {
    get current() {
      return root.current?.querySelector<HTMLElement>('.stage-scroller') ?? null;
    },
  };
  const at = () => {
    const box = field.current?.closest('.line-field');
    if (!box) return undefined;
    const below = box.querySelector('.line-preview[data-side=below]');
    const { left, top, right, bottom } = box.getBoundingClientRect();
    return { left, top, right, bottom: below?.getBoundingClientRect().bottom ?? bottom };
  };
  const toField = () => {
    field.current?.focus();
  };
  const actions: readonly BarAction[] = [
    { id: 'keep', label: says('lineKeep'), icon: 'undo', isKept: true, onPress: onDrop },
    { id: 'done', label: says('lineDone'), icon: 'check', isKept: true, onPress: onDone },
  ];
  return (
    <div
      ref={place}
      class="line-tools"
      onFocusOut={onLeft}
      onKeyDown={(event) => {
        if (event.key !== 'Tab' || !event.shiftKey) return;
        event.preventDefault();
        toField();
      }}
    >
      <FloatingBar
        {...{ at, within, actions }}
        label={says('lineField')}
        side="below"
        moreLabel={says('lineField')}
        onLeave={toField}
      />
    </div>
  );
}

/** The line as the file will show it, in a font of ours: below the field, or above it at the end of the page. */
function Preview({
  png,
  left,
  width,
  height,
  line,
  own,
}: LinePreview & Pick<FieldProps, 'line' | 'own'>) {
  const [url, setUrl] = useState<string>();
  useLayoutEffect(() => {
    const made = URL.createObjectURL(png);
    setUrl(made);
    return () => {
      URL.revokeObjectURL(made);
    };
  }, [png]);
  const upright = turnShape(own, line.turn);
  const box = turnBox(inPoints(line.box, own), ((360 - line.turn) % 360) as Rotation, own);
  const sized = (points: number) => `${String((points / upright.width) * 100)}cqi`;
  return (
    <img
      class="line-preview"
      data-side={box.y + box.height + 2 * height > upright.height ? 'above' : 'below'}
      alt=""
      src={url}
      style={{ insetInlineStart: sized(left), inlineSize: sized(width), blockSize: sized(height) }}
    />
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
  const box = turnBox(inPoints(line.box, own), ((360 - line.turn) % 360) as Rotation, own);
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
          fontWeight: line.isBold === true ? 700 : 400,
          fontStyle: line.isItalic === true ? 'italic' : 'normal',
        }}
      >
        {children}
      </div>
    </div>
  );
}

interface Reading {
  readonly reading: TextLines | undefined;
  /** Whether the engine is still to say what the page has. */
  readonly isComing: () => boolean;
}

/** The lines of a page, read once, and then those of the pages beside it, which are often pressed next. */
function useReading(
  model: ToolModel,
  { items }: PagesState,
  page: number,
  isWanted: boolean,
): Reading {
  const [known] = useState(() => new Map<number, TextLines>());
  const asking = useRef<number>(undefined);
  const [failed] = useState(() => new Set<number>());
  const [count, setCount] = useState(0);
  useEffect(() => {
    // The engine can have been stopped meanwhile. The next look asks again.
    failed.clear();
  }, [page, isWanted]);
  useEffect(() => {
    if (!isWanted || asking.current !== undefined) return;
    const position = items.findIndex((item) => item.page === page);
    const beside = [items[position + 1]?.page, items[position - 1]?.page];
    const next = [page, ...beside].find(
      (one) => one !== undefined && !known.has(one) && !failed.has(one),
    );
    if (next === undefined) return;
    asking.current = next;
    void model
      .ask(next, (engine, id, at) => engine.textLines(id, at))
      .then((lines) => {
        asking.current = undefined;
        if (lines === undefined) failed.add(next);
        else known.set(next, lines);
        setCount((before) => before + 1);
      });
  }, [items, page, isWanted, count]);
  const reading = known.get(page);
  // Of this drawing, as the lines can come before its effects run. A press would then look for its line among none.
  return { reading, isComing: () => reading === undefined && !failed.has(page) };
}

/** The same lines, with the number that their page has in its own file. */
const linesAt = (lines: readonly LineChange[], page: number): readonly LineChange[] =>
  lines.map((one) => ({ ...one, page }));

/** Asks the engine about what is typed. It never waits for more than the answer to one text. */
function useAnswers(model: ToolModel, state: LineState, onChange: Setup['onChange']): void {
  const isAsking = useRef(false);
  const [, setCount] = useState(0);
  const { open, changes } = state;
  useEffect(() => {
    if (open === undefined || open.answer !== undefined || isAsking.current) return;
    isAsking.current = true;
    const { page, line, text, inOurs } = open;
    const change = { page, line, text, ...(inOurs && { inOurs }) };
    const others = changes.filter((one) => one.page === page);
    void model
      .ask(page, (engine, id, at) =>
        engine.tryLine(id, { ...change, page: at }, linesAt(others, at)),
      )
      .then((answer = { outcome: 'unsure' }) => {
        isAsking.current = false;
        onChange((before) => answerLine(before, change, answer));
        setCount((count) => count + 1);
      });
  });
}

/** Pictures of the changed lines, those of the open page first. They stay for as long as the file is open. */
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
    const draw = async (at: number) => {
      const own = changes.filter((one) => one.page === at);
      if (own.every((one) => drawn.has(nameOf(at, one)))) return;
      const pictures = await model.ask(at, (engine, id, number) =>
        engine.drawLines(id, number, linesAt(own, number), SCALE),
      );
      if (!isShown.current) return;
      for (const { line, box, png } of pictures ?? []) {
        const change = own.find((one) => one.line === line);
        if (change === undefined) continue;
        const name = nameOf(at, change);
        const old = drawn.get(name);
        if (old !== undefined) URL.revokeObjectURL(old.url);
        drawn.set(name, { url: URL.createObjectURL(png), box });
      }
      setCount((count) => count + 1);
    };
    // Usually they are there already, but none is after the file was made and somebody goes on.
    const others = [...new Set(changes.map((one) => one.page))].filter((one) => one !== page);
    void draw(page);
    for (const other of others) void draw(other);
  }, [page, changes]);
  return drawn;
}
