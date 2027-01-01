import { areaOf, boxWay, HIGHLIGHTS, type Fill, type WordArea } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { Chips } from '../../chips.tsx';
import { useFocusPlaced } from '../../focus-placed.ts';
import { placeStyle } from '../../page-stage.tsx';
import type { PageShape } from '../../pages.ts';
import type { Box } from '../../placement.ts';
import type { StageSetup, StageView } from '../../stage-view.ts';
import { TEXT_COLOURS, type TextColour } from '../../text-items.ts';
import { useLanguage } from '../../text.tsx';
import { pageOf, seenBox, seenPage, turnBetween, turnSpot } from '../../turned.ts';
import { MAX_NOTE } from '../draw/drawn.ts';
import type { PageReads } from '../reads.ts';
import { selectedParts } from '../selecting.ts';
import { areasOf } from './areas.ts';
import { MarkBox } from './mark-box.tsx';
import {
  addOnWords,
  isFullOfMarks,
  MAX_MARKS,
  recolourMark,
  removeMark,
  sayOnMark,
  settleMarks,
  type AddedMark,
  type MarkColour,
  type MarkState,
  type WordsOnPage,
  type WordStyle,
} from './marked.ts';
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
  /** What can be done with selected words. Lies over the pages. */
  readonly bar: ComponentChildren;
  /** A click on the page, before anything else there hears of it. Says whether it was for a mark. */
  readonly onClick: (event: MouseEvent) => boolean;
}

const KINDS = {
  highlight: 'markHighlight',
  underline: 'markUnderline',
  strike: 'markStrike',
} as const;
const FILL_LABELS = {
  yellow: 'drawYellow',
  green: 'drawGreen',
  blue: 'drawBlue',
  pink: 'drawPink',
} as const satisfies Record<Fill, string>;
const fillNames = Object.keys(HIGHLIGHTS) as readonly Fill[];
const colourNames = Object.keys(TEXT_COLOURS) as readonly TextColour[];

/** What of the page under a click leaves that click to a mark along words. */
const TAKEN = 'button, input, textarea, select, .draw-layer, [data-placed], .note-box';

const boxOf = (areas: readonly WordArea[]): Box => areaOf(areas.map(boxWay));
const holds = ({ x, y, width, height }: Box, at: { readonly x: number; readonly y: number }) =>
  at.x >= x && at.x <= x + width && at.y >= y && at.y <= y + height;

/** Marks along words, whichever tab is open (docs/tools/edit-pdf-marks.md). */
export function useMarks({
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
}: Setup): MarksView {
  const { t } = useLanguage();
  const { page, added } = state;
  const [colours, setColours] = useState<Record<WordStyle['kind'], MarkColour>>({
    ...{ highlight: 'yellow', underline: 'red', strike: 'red' },
  });
  /** The mark whose note is open, and whether its words are about to be typed. */
  const [noted, setNoted] = useState<number>();
  const typesIn = useRef<number>(undefined);
  const [problem, setProblem] = useState<string>();
  const focusPlaced = useFocusPlaced(root);
  const shape = seenPage(pages, page);
  const current = added.find(({ key }) => key === selected);

  const nameOf = ({ kind, words, text }: AddedMark) =>
    says('markNamed', { kind: says(KINDS[kind]), text: text || words });

  const openNote = (key: number) => {
    typesIn.current = key;
    setNoted(key);
  };
  const add = (kind: WordStyle['kind'], on: readonly WordsOnPage[], withNote: boolean) => {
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
    if (first.page !== page) onGo(first.page);
    onSelect(mark?.key);
    if (mark === undefined) return;
    if (withNote) openNote(mark.key);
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
    add(action === 'note' ? 'highlight' : action, found.flat(), action === 'note');
  };

  const remove = (key: number) => {
    onChange((before) => removeMark(before, key));
    onSelect(undefined);
    say(t('sign.removed'));
    root.current?.querySelector<HTMLElement>('.stage-scroller')?.focus({ preventScroll: true });
  };
  const recolour = (colour: MarkColour) => {
    if (current === undefined) return;
    setColours((now) => ({ ...now, [current.kind]: colour }));
    onChange((before) => recolourMark(before, current.key, colour));
  };
  const markOn = (own: PageShape, one: AddedMark) => {
    const view = boxOf(one.areas);
    return { view, ...seenBox({}, view, { ...own, by: shape?.by ?? 0 }) };
  };

  const isNoted = current !== undefined && (noted === current.key || current.text !== '');
  const box = current && shape && markOn(shape, current).box;
  return {
    view: {
      options: null,
      things: {
        items:
          shape === undefined
            ? []
            : added
                .filter((one) => one.page === page)
                .map((one) => {
                  const { view, box: seen, turn } = markOn(shape, one);
                  return {
                    ...{ key: one.key, box: seen, turn, name: nameOf(one), picture: undefined },
                    stays: 'place' as const,
                    drawing: <WordLines mark={one} view={view} turn={turn} box={seen} />,
                  };
                }),
        onChange: () => undefined,
        onRemove: remove,
        onOpen: openNote,
      },
      still: (at) => {
        const other = seenPage(pages, at);
        if (other === undefined) return null;
        return added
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
      },
      over: isNoted && box !== undefined && shape !== undefined && current.page === page && (
        <MarkBox
          key={current.key}
          label={says('drawNoteText')}
          text={current.text}
          mostLetters={MAX_NOTE}
          box={box}
          page={shape}
          takesFocus={typesIn.current === current.key}
          onFocused={() => {
            typesIn.current = undefined;
          }}
          onText={(text) => {
            onChange((before) => sayOnMark(before, current.key, text));
          }}
          onLeave={() => {
            focusPlaced(current.key);
            setNoted(undefined);
          }}
          onSettle={() => {
            onChange(settleMarks);
          }}
        />
      ),
      tools: current !== undefined && (
        <>
          <Chips<MarkColour>
            label={t('text.colour')}
            chips={
              current.kind === 'highlight'
                ? fillNames.map((one) => ({ value: one, label: says(FILL_LABELS[one]) }))
                : colourNames.map((one) => ({ value: one, label: t(`colour.${one}`) }))
            }
            value={current.colour}
            onChange={recolour}
          />
          <button
            type="button"
            class="button"
            data-kind="plain"
            data-item="note"
            onClick={() => {
              openNote(current.key);
            }}
          >
            {says('markNote')}
          </button>
          <button
            type="button"
            class="button"
            data-kind="plain"
            data-item="remove"
            onClick={() => {
              remove(current.key);
            }}
          >
            {t('sign.remove')}
          </button>
        </>
      ),
      problem,
    },
    bar: (
      <WordBar
        root={root}
        says={says}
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
      if (sheet === undefined || shape === undefined || !isFree || event.detail === 0) return false;
      if (Number(target.closest('.stage-page')?.getAttribute('data-number')) !== page) return false;
      const seen = {
        x: ((event.clientX - sheet.left) / sheet.width) * shape.width,
        y: ((event.clientY - sheet.top) / sheet.height) * shape.height,
      };
      const at = turnSpot(seen, turnBetween(shape.by, pageOf({}, shape).by), shape);
      const under = added.findLast(
        (one) => one.page === page && one.areas.some((area) => holds(area, at)),
      );
      // The second click is for what lies below, such as a line of the text.
      if (under === undefined || under.key === selected) {
        if (current === undefined || under !== undefined) return false;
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
