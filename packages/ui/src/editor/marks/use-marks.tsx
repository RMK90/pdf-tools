import {
  areaOf,
  boxWay,
  HIGHLIGHTS,
  type FileMarkKind,
  type FileWords,
  type Fill,
  type WordArea,
} from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { cssColour } from '../../ink-colours.ts';
import { ColourDots, type ColourDot } from '../../parts/index.ts';
import { useFocusPlaced } from '../../focus-placed.ts';
import { useMedia } from '../../media.ts';
import { LookButton } from '../../object-tools.tsx';
import { TurnedPicture } from '../../picture.tsx';
import { placeStyle } from '../../page-stage.tsx';
import type { PageImages } from '../../model.ts';
import type { PageShape } from '../../pages.ts';
import type { Box } from '../../placement.ts';
import type { StageSetup, StageView } from '../../stage-view.ts';
import { TEXT_COLOURS, type TextColour } from '../../text-items.ts';
import { useLanguage } from '../../text.tsx';
import { ownBox, pageOf, seenBox, seenPage, turnBetween, turnSpot } from '../../turned.ts';
import { MAX_NOTE } from '../draw/drawn.ts';
import type { PageReads } from '../reads.ts';
import type { ObjectBar } from '../contract.ts';
import { selectedParts, type Marker } from '../selecting.ts';
import { areasOf } from './areas.ts';
import { isOnMark } from './hits.ts';
import { MarkBox } from './mark-box.tsx';
import { lastMark, MarkKinds, type MarkKind } from './mark-kinds.tsx';
import {
  addOnWords,
  isFullOfMarks,
  MAX_MARKS,
  moveMark,
  recolourMark,
  removeMark,
  rgbOf,
  sayOnMark,
  settleMarks,
  type AddedMark,
  type MarkColour,
  type MarkState,
  type WordsOnPage,
  type WordStyle,
} from './marked.ts';
import { useFileMarks, type ShownMark } from './use-file-marks.ts';
import { WordBar, type WordAction } from './word-bar.tsx';
import { WordLines } from './word-lines.tsx';

interface Setup extends StageSetup {
  readonly state: MarkState;
  readonly onChange: (by: (before: MarkState) => MarkState) => void;
  readonly reads: PageReads;
  /** Opens a page, and leaves what is chosen. */
  readonly onGo: (page: number, share?: number) => void;
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
}

export interface MarksView {
  readonly view: StageView;
  /** The pictures of the pages, without the marks of the file that are shown by themselves. */
  readonly images: PageImages;
  /** Changes when a page needs another picture. */
  readonly edition: (page: number) => string;
  /** What can be done with selected words. Lies over the pages. */
  readonly bar: ComponentChildren;
  /** For `useSelecting`, while the tool is "Highlight". */
  readonly marker: Marker | undefined;
  /** A click on the page, before anything else there hears of it. Says whether it was for a mark. */
  readonly onClick: (event: MouseEvent) => boolean;
}

/** The label of each kind, as the list names it. */
export const KIND_LABELS = {
  highlight: 'commentHighlight',
  underline: 'commentUnderline',
  strike: 'commentStrike',
  squiggle: 'commentSquiggle',
  ink: 'drawPen',
  line: 'drawLine',
  arrow: 'drawArrow',
  box: 'drawBox',
  oval: 'drawOval',
  note: 'drawNote',
  stamp: 'drawStamp',
  shape: 'commentShape',
  text: 'commentText',
  caret: 'commentCaret',
  file: 'commentFile',
  other: 'commentOther',
} as const satisfies Record<FileMarkKind, string>;
/** Of one page, as things that the keyboard reaches. A click finds the others too. */
const MOST_THINGS = 200;
const FILL_LABELS = {
  yellow: 'drawYellow',
  green: 'drawGreen',
  blue: 'drawBlue',
  pink: 'drawPink',
} as const satisfies Record<Fill, string>;
const fillNames = Object.keys(HIGHLIGHTS) as readonly Fill[];
const colourNames = Object.keys(TEXT_COLOURS) as readonly TextColour[];

/** Colours beside the kinds in a strip. */
const IN_STRIP = 3;

/** The first few, and always the present one: in place of the last, if it is a later one. */
function fewWith<Value extends string>(
  value: Value | undefined,
  most: number,
  all: readonly ColourDot<Value>[],
): readonly ColourDot<Value>[] {
  const at = all.findIndex((one) => one.value === value);
  return at < most ? all.slice(0, most) : [...all.slice(0, most - 1), ...all.slice(at, at + 1)];
}

/** What of the page under a click leaves that click to a mark along words. */
const TAKEN = 'button, input, textarea, select, .draw-layer, [data-placed], .note-box';

const boxOf = (areas: readonly WordArea[]): Box => areaOf(areas.map(boxWay));
const holds = ({ x, y, width, height }: Box, at: { readonly x: number; readonly y: number }) =>
  at.x >= x && at.x <= x + width && at.y >= y && at.y <= y + height;

/** Marks along words, whichever tab is open (docs/tools/edit-pdf-marks.md). */
export function useMarks({
  model,
  pages,
  root,
  selected,
  onSelect,
  say,
  state,
  onChange,
  reads,
  onGo,
  says,
  tool,
  onTool,
  isWide = true,
}: Setup): MarksView {
  const { t } = useLanguage();
  const { page, added } = state;
  const [colours, setColours] = useState<Record<WordStyle['kind'], MarkColour>>({
    ...{ highlight: 'yellow', underline: 'red', strike: 'red' },
  });
  const [kind, setKind] = useState<MarkKind>(lastMark.kind);
  /** The mark whose note is open, and whether its words are about to be typed. */
  const [noted, setNoted] = useState<number>();
  const typesIn = useRef<number>(undefined);
  const [problem, setProblem] = useState<string>();
  const focusPlaced = useFocusPlaced(root);
  const hasFinger = useMedia('(pointer: coarse)');
  /** Narrower than 390 pixels the strip has room for one dot beside the kinds. */
  const isNarrow = useMedia('(width < 24.375rem)');
  const shape = seenPage(pages, page);
  const current = added.find(({ key }) => key === selected);
  const files = useFileMarks(model, pages, state, selected);
  const here = files.on(page);
  const inFile = current === undefined ? here.find(({ key }) => key === selected) : undefined;

  const nameOf = ({ kind, words, text }: AddedMark) =>
    says('markNamed', { kind: says(KIND_LABELS[kind]), text: text || words });
  const nameInFile = ({ mark, text = mark.text }: ShownMark) => {
    const kind = says(KIND_LABELS[mark.kind]);
    return text === '' ? kind : says('markNamed', { kind, text: text.slice(0, 200) });
  };

  const openNote = (key: number) => {
    typesIn.current = key;
    setNoted(key);
  };
  const add = (
    kind: WordStyle['kind'],
    on: readonly WordsOnPage[],
    how: 'note' | 'choose' | 'go on',
  ) => {
    const first = on.find((one) => one.page === page) ?? on[0];
    if (first === undefined) return;
    if (isFullOfMarks(state, on.length)) {
      setProblem(says('markTooMany', { count: MAX_MARKS }));
      return;
    }
    setProblem(undefined);
    getSelection()?.removeAllRanges();
    // The types cannot say that each kind has its own colours here.
    const style = { kind, colour: colours[kind] } as WordStyle;
    const after = addOnWords(state, style, on);
    const mark = after.added.slice(added.length).find((one) => one.page === first.page);
    onChange(() => after);
    if (how === 'go on') {
      // The next words are marked in the same way, and the view stays where it is.
      say(says('markDone'));
      return;
    }
    if (first.page !== page) onGo(first.page);
    onSelect(mark?.key);
    if (mark === undefined) return;
    if (how === 'note') openNote(mark.key);
    else focusPlaced(mark.key);
    say(says('markDone'));
  };
  const act = async (action: WordAction) => {
    if (action === 'copy') {
      // What goes along comes from the words themselves ("selecting.ts").
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- the newer way needs a permission from the page around
      say(t(document.execCommand('copy') ? 'text.copied' : 'inspect.notCopied'));
      return;
    }
    add(
      action === 'note' ? 'highlight' : action,
      await wordsNow(),
      action === 'note' ? 'note' : 'choose',
    );
  };
  const wordsNow = async (): Promise<readonly WordsOnPage[]> => {
    const parts = selectedParts(root.current, { pages, reads }) ?? [];
    const found = await Promise.all(
      parts.map(async ({ page: of, range }): Promise<WordsOnPage[]> => {
        const read = await reads.load(of);
        if (read === undefined) return [];
        const own = range ?? ([0, read.written.length] as const);
        const areas = areasOf(read.words, own);
        return areas.length === 0 ? [] : [{ page: of, areas, words: read.written.slice(...own) }];
      }),
    );
    return found.flat();
  };
  /** Always the same one, since a pull that began with it also ends with it. */
  const marker = useRef<Marker>(undefined);
  const mark = useRef<() => Promise<void>>(undefined);
  mark.current = async () => {
    add(lastMark.kind, await wordsNow(), 'go on');
  };
  marker.current ??= {
    isHeld: false,
    onPulled: () => {
      void mark.current?.().finally(() => {
        getSelection()?.removeAllRanges();
        if (marker.current !== undefined) marker.current.isHeld = false;
      });
    },
  };

  const remove = (key: number) => {
    onChange((before) =>
      removeMark(
        before,
        key,
        here.find((one) => one.key === key),
      ),
    );
    onSelect(undefined);
    say(t('sign.removed'));
    root.current?.querySelector<HTMLElement>('.stage-scroller')?.focus({ preventScroll: true });
  };
  const recolour = (colour: MarkColour) => {
    if (current !== undefined) {
      setColours((now) => ({ ...now, [current.kind]: colour }));
      onChange((before) => recolourMark(before, current.key, colour));
    } else if (inFile !== undefined)
      onChange((before) => recolourMark(before, inFile.key, colour, inFile));
  };
  const markOn = (own: PageShape, one: AddedMark) => {
    const view = boxOf(one.areas);
    return { view, ...seenBox({}, view, { ...own, by: shape?.by ?? 0 }) };
  };

  /** Where one of the file is now, and its picture. */
  const fileOn = (own: PageShape, { mark: { box }, by = { x: 0, y: 0 }, picture }: ShownMark) => {
    const on = { ...own, by: seenPage(pages, page)?.by ?? 0 };
    const place = (one: Box) => seenBox({}, { ...one, x: one.x + by.x, y: one.y + by.y }, on);
    // Its picture is as large as whole pixels, which is a little more.
    return { ...place(box), ...(picture && { picture, around: place(picture.box).box }) };
  };
  const shownNote = ((): ShownNote | undefined => {
    if (shape === undefined) return undefined;
    if (current !== undefined) {
      if (current.page !== page || (noted !== current.key && current.text === '')) return undefined;
      return { box: markOn(shape, current).box, text: current.text, canSay: true };
    }
    if (inFile === undefined) return undefined;
    const { mark, text = mark.text } = inFile;
    if (noted !== inFile.key && text === '' && mark.replies.length === 0) return undefined;
    return {
      ...{ box: fileOn(shape, inFile).box, text, canSay: mark.can.note, replies: mark.replies },
      ...(text === mark.text ? { by: mark } : {}),
    };
  })();
  const chosen = current ?? inFile;
  /** The colours that the chosen one can have, and the one that it has. */
  const palette = (() => {
    if (current !== undefined) return { isFill: current.kind === 'highlight', now: current.colour };
    if (inFile?.mark.can.recolour !== true) return undefined;
    const { mark, colour } = inFile;
    return { isFill: mark.kind === 'highlight', now: colour ?? nameOfColour(mark) };
  })();
  /** In a strip there is room for three beside the kinds. The bar of a mark has all of them. */
  const dots = (
    isFill: boolean,
    value: MarkColour | undefined,
    onPick: (to: MarkColour) => void,
    most = Infinity,
    size: 'bar' | 'sheet' = 'bar',
  ) => (
    <ColourDots<MarkColour>
      label={t('text.colour')}
      isLabelSeen={size === 'sheet'}
      size={size}
      dots={fewWith(value, most, [
        ...(isFill
          ? fillNames.map((one) => ({
              ...{ value: one, label: says(FILL_LABELS[one]), colour: cssColour(HIGHLIGHTS[one]) },
            }))
          : colourNames.map((one) => ({
              ...{ value: one, label: t(`colour.${one}`), colour: cssColour(TEXT_COLOURS[one]) },
            }))),
      ])}
      value={value}
      onChange={onPick}
    />
  );
  const bar: ObjectBar | undefined = chosen && {
    label: 'mark' in chosen ? nameInFile(chosen) : nameOf(chosen),
    lead:
      palette !== undefined ? (
        dots(palette.isFill, palette.now, recolour)
      ) : inFile !== undefined && !Object.values(inFile.mark.can).includes(true) ? (
        <p class="mark-fixed">{says('commentFixed')}</p>
      ) : undefined,
    actions: [
      ...(current !== undefined || inFile?.mark.can.note === true
        ? [
            {
              ...{ id: 'note', label: says('markNote'), icon: 'note' as const },
              onPress: () => {
                openNote(chosen.key);
              },
            },
          ]
        : []),
      {
        ...{ id: 'delete', label: t('thing.delete'), icon: 'delete' as const },
        ...{ startsGroup: true, isKept: true },
        onPress: () => {
          remove(chosen.key);
        },
      },
    ],
  };
  const isMarking = tool === 'highlight';
  const colourWith = (colour: MarkColour) => {
    setColours((now) => ({ ...now, [kind]: colour }));
  };
  return {
    marker: isMarking ? marker.current : undefined,
    images: files.images,
    edition: files.edition,
    view: {
      options: null,
      bar,
      ...(isMarking && {
        settings: (
          <>
            <MarkKinds {...{ says, onTool }} hasPen={!isWide} value={kind} onKind={setKind} />
            {isNarrow ? (
              <LookButton
                labels={[t('text.colour')]}
                colour={cssColour(rgbOf(kind, colours[kind]))}
              >
                {dots(kind === 'highlight', colours[kind], colourWith, undefined, 'sheet')}
              </LookButton>
            ) : (
              dots(kind === 'highlight', colours[kind], colourWith, isWide ? undefined : IN_STRIP)
            )}
          </>
        ),
        hint: says(hasFinger ? 'markHowTouch' : 'markHow'),
      }),
      things: {
        items:
          shape === undefined
            ? []
            : [
                ...here
                  .filter(
                    ({ key, mark, picture }, at) =>
                      key === selected ||
                      (!mark.isHidden && (at < MOST_THINGS || picture !== undefined)),
                  )
                  .map((one) => {
                    const { box: seen, turn, around = seen } = fileOn(shape, one);
                    const isHeld = one.key === selected && one.mark.can.move;
                    return {
                      ...{ key: one.key, box: around, turn, name: nameInFile(one) },
                      ...{ picture: one.picture, isInk: one.mark.isInk },
                      stays: isHeld ? ('size' as const) : ('place' as const),
                    };
                  }),
                ...added
                  .filter((one) => one.page === page)
                  .map((one) => {
                    const { view, box: seen, turn } = markOn(shape, one);
                    return {
                      ...{ key: one.key, box: seen, turn, name: nameOf(one), picture: undefined },
                      stays: 'place' as const,
                      drawing: <WordLines mark={one} view={view} turn={turn} box={seen} />,
                    };
                  }),
              ],
        onChange: (key, to) => {
          const one = here.find((mark) => mark.key === key);
          if (one === undefined || shape === undefined) return;
          const from = one.picture?.box ?? one.mark.box;
          const { x, y } = ownBox({}, to, shape);
          onChange((before) => moveMark(before, one, { x: x - from.x, y: y - from.y }));
        },
        onSettle: () => {
          onChange(settleMarks);
        },
        onRemove: remove,
        onOpen: openNote,
      },
      still: (at) => {
        const other = seenPage(pages, at);
        if (other === undefined) return null;
        const ofFile = files.on(at).flatMap(({ key, mark, by = { x: 0, y: 0 }, picture }) => {
          if (picture === undefined) return [];
          const view = { ...picture.box, x: picture.box.x + by.x, y: picture.box.y + by.y };
          const { box: seen, turn } = seenBox({}, view, other);
          return [
            <div key={key} class="still-item" data-ink={mark.isInk} style={placeStyle(seen, other)}>
              <TurnedPicture of={picture} turn={turn} box={seen} />
            </div>,
          ];
        });
        const own = added
          .filter((one) => one.page === at)
          .map((one) => {
            const view = boxOf(one.areas);
            const { box: seen, turn } = seenBox({}, view, other);
            return (
              <div key={one.key} class="draw-still" style={placeStyle(seen, other)}>
                <WordLines mark={one} view={view} turn={turn} box={seen} />
              </div>
            );
          });
        return [...ofFile, ...own];
      },
      over: shownNote !== undefined && chosen !== undefined && shape !== undefined && (
        <MarkBox
          key={chosen.key}
          label={says('drawNoteText')}
          text={shownNote.text}
          // What a file says stays as long as it is.
          mostLetters={Math.max(MAX_NOTE, inFile?.mark.text.length ?? 0)}
          box={shownNote.box}
          page={shape}
          by={shownNote.by}
          hint={says('commentNameGoes')}
          replies={shownNote.replies}
          repliesLabel={says('commentReplies')}
          takesFocus={typesIn.current === chosen.key}
          onFocused={() => {
            typesIn.current = undefined;
          }}
          onText={
            shownNote.canSay
              ? (text) => {
                  onChange((before) => sayOnMark(before, chosen.key, text, inFile));
                }
              : undefined
          }
          onLeave={() => {
            focusPlaced(chosen.key);
            setNoted(undefined);
          }}
          onSettle={() => {
            onChange(settleMarks);
          }}
        />
      ),
      problem,
    },
    bar: (
      <WordBar
        root={root}
        says={says}
        marker={isMarking ? marker.current : undefined}
        onAct={(action) => {
          void act(action);
        }}
      />
    ),
    onClick: (event) => {
      const target = event.target as Element;
      const sheet = target.closest('.stage-page')?.getBoundingClientRect();
      // A line that can be changed lies below the marks, and is a button as well.
      const isFree = target.closest(TAKEN) === null || target.matches('.line');
      // A key that presses a button has no place.
      const isKey = event.isTrusted && event.detail === 0;
      if (sheet === undefined || shape === undefined || !isFree || isKey) return false;
      if (Number(target.closest('.stage-page')?.getAttribute('data-number')) !== page) return false;
      const seen = {
        x: ((event.clientX - sheet.left) / sheet.width) * shape.width,
        y: ((event.clientY - sheet.top) / sheet.height) * shape.height,
      };
      const at = turnSpot(seen, turnBetween(shape.by, pageOf({}, shape).by), shape);
      const under =
        added.findLast((one) => one.page === page && one.areas.some((area) => holds(area, at))) ??
        here.findLast(
          ({ mark, by }) =>
            !mark.isHidden && isOnMark(mark, { x: at.x - (by?.x ?? 0), y: at.y - (by?.y ?? 0) }),
        );
      // The second click is for what lies below, such as a line of the text.
      if (under === undefined || under.key === selected) {
        if (chosen === undefined || under !== undefined) return false;
        // Beside it, a click only leaves it.
        event.stopPropagation();
        onSelect(undefined);
        setNoted(undefined);
        return true;
      }
      event.stopPropagation();
      onSelect(under.key);
      setNoted(undefined);
      focusPlaced(under.key);
      return true;
    },
  };
}

interface ShownNote {
  readonly box: Box;
  readonly text: string;
  readonly canSay: boolean;
  readonly by?: FileWords;
  readonly replies?: readonly FileWords[];
}

/** The name of the colour that a mark of the file has, if it is one of those that the editor offers. */
function nameOfColour({ kind, color }: ShownMark['mark']): MarkColour | undefined {
  const names = kind === 'highlight' ? fillNames : colourNames;
  return names.find((name) =>
    rgbOf(kind, name).every((part, at) => Math.abs(part - (color?.[at] ?? -1)) < 0.01),
  );
}
