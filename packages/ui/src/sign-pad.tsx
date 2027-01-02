import type { RemoteContent } from '@pdf-tools/pdf-core';
import { useId, useRef, useState } from 'preact/hooks';
import { cssColour, type Rgb } from './ink-colours.ts';
import { inkContent, smoothStroke, type Point } from './ink.ts';
import type { ToolModel } from './model.ts';
import { Button, ColourDots, Field, SegmentedChoice } from './parts/index.ts';
import { PicturePicker } from './picture-picker.tsx';
import { useLanguage } from './text.tsx';

export const INKS = {
  black: [0.07, 0.07, 0.1],
  blue: [0.05, 0.15, 0.6],
  red: [0.7, 0.05, 0.05],
} as const satisfies Record<string, Rgb>;
export type Ink = keyof typeof INKS;
export const inkNames = Object.keys(INKS) as readonly Ink[];

const WAYS = ['draw', 'type', 'image'] as const;
type Way = (typeof WAYS)[number];
type Strokes = readonly (readonly Point[])[];

/** What is being made. It is kept apart from what shows it, which can come and go. */
export interface Draft {
  readonly way: Way;
  readonly strokes: Strokes;
  readonly name: string;
}
export const emptyDraft: Draft = { way: 'draw', strokes: [], name: '' };

/** The drawing area, in its own units: wide and low beside a page, and higher where it has the sheet to itself. */
const PAD = { width: 600, low: 200, high: 284, pen: 5 } as const;

interface Props {
  readonly model: ToolModel;
  readonly draft: Draft;
  readonly onDraft: (change: (before: Draft) => Draft) => void;
  readonly ink: Ink;
  readonly onInk: (ink: Ink) => void;
  /** On the page, in the colour that is chosen. */
  readonly onDone: (content: RemoteContent) => void;
  readonly onName: (name: string) => void;
  /** "scale" is the number of pixels for each unit of the drawing. */
  readonly onSave: (content: RemoteContent, scale: number) => void;
  readonly onProblem: () => void;
  readonly isHigh?: boolean;
}

/**
 * Where a signature is drawn, typed or chosen, in the sheet of the editor and beside the page of "Sign PDF"
 * (docs/tools/signing.md).
 */
export function SignaturePanel({
  model,
  draft,
  onDraft,
  ink,
  onInk,
  onDone,
  onName,
  onSave,
  onProblem,
  isHigh = false,
}: Props) {
  const { t } = useLanguage();
  const pad = useRef<SVGSVGElement>(null);
  const [isSaved, setIsSaved] = useState(false);
  const { way, strokes, name } = draft;
  const isEmpty = strokes.length === 0;
  const drawn = () => inkContent(strokes, PAD.pen, INKS[ink]);
  const inks = (
    <ColourDots
      label={t('sign.colour')}
      isLabelSeen
      size="sheet"
      dots={inkNames.map((one) => ({
        ...{ value: one, label: t(`colour.${one}`), colour: cssColour(INKS[one]) },
      }))}
      value={ink}
      onChange={onInk}
    />
  );
  return (
    <div class="sign-panel">
      <SegmentedChoice
        label={t('sign.how')}
        isWide
        segments={WAYS.map((one) => ({ value: one, label: t(`sign.${one}`) }))}
        value={way}
        onChange={(one) => {
          onDraft((before) => ({ ...before, way: one }));
        }}
      />
      {way === 'draw' && (
        <>
          <DrawPad
            pad={pad}
            height={isHigh ? PAD.high : PAD.low}
            ink={cssColour(INKS[ink])}
            strokes={strokes}
            onStrokes={(change) => {
              onDraft((before) => ({ ...before, strokes: change(before.strokes) }));
            }}
          />
          <div class="sign-inks">
            {inks}
            <Button
              kind="plain"
              icon="download"
              isOff={isEmpty}
              data-action="save-drawing"
              onPress={() => {
                const content = drawn();
                if (content === undefined) return;
                setIsSaved(true);
                onSave(content, pixelsOf(pad.current));
              }}
            >
              {t('sign.saveFile')}
            </Button>
          </div>
          <Button
            kind="primary"
            isWide
            isLarge
            isOff={isEmpty}
            data-action="add-drawing"
            onPress={() => {
              const content = drawn();
              if (content !== undefined) onDone(content);
            }}
          >
            {t('sign.add')}
          </Button>
          <p class="hint" role="status">
            {isSaved && t('sign.saveNote')}
          </p>
        </>
      )}
      {way === 'type' && (
        <>
          <Field
            label={t('sign.name')}
            value={name}
            onInput={(text) => {
              onDraft((before) => ({ ...before, name: text }));
            }}
            onEnter={() => {
              onName(name);
            }}
          />
          <div class="sign-inks">{inks}</div>
          <Button
            kind="primary"
            isWide
            isLarge
            isOff={name.trim() === ''}
            data-action="add-name"
            onPress={() => {
              onName(name);
            }}
          >
            {t('sign.add')}
          </Button>
        </>
      )}
      {way === 'image' && (
        <PicturePicker
          model={model}
          label={t('sign.choosePicture')}
          cutsPaper
          onDone={(picture) => {
            if (picture === undefined) onProblem();
            else onDone({ type: 'picture', picture });
          }}
        />
      )}
    </div>
  );
}

interface PadProps {
  readonly pad: { current: SVGSVGElement | null };
  readonly height: number;
  readonly ink: string;
  readonly strokes: Strokes;
  readonly onStrokes: (change: (before: Strokes) => Strokes) => void;
}

function DrawPad({ pad, height, ink, strokes, onStrokes }: PadProps) {
  const { t } = useLanguage();
  const how = useId();
  const hand = useRef<{ readonly id: number; readonly isPen: boolean }>(undefined);
  const pointsOf = (event: PointerEvent): Point[] => {
    const box = pad.current?.getBoundingClientRect();
    if (box === undefined || box.width === 0) return [];
    // The browser joins several movements into one event. All of them make a smoother line.
    const joined = event.getCoalescedEvents();
    return (joined.length > 0 ? joined : [event]).map(({ clientX, clientY }) => [
      ((clientX - box.left) / box.width) * PAD.width,
      ((clientY - box.top) / box.height) * height,
    ]);
  };
  const end = (event: PointerEvent) => {
    if (hand.current?.id === event.pointerId) hand.current = undefined;
  };
  return (
    <div class="sign-pad-box">
      <svg
        ref={pad}
        class="sign-pad"
        viewBox={`0 0 ${String(PAD.width)} ${String(height)}`}
        role="img"
        aria-label={t('sign.pad')}
        aria-describedby={how}
        // Or Safari selects the drawing, drags it like a picture at the next stroke, and that stroke ends.
        onMouseDown={(event) => {
          event.preventDefault();
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const isPen = event.pointerType === 'pen';
          const before = hand.current;
          // A hand that rests beside a pen draws nothing. Where it came first, its stroke goes.
          if (before !== undefined && (before.isPen || !isPen)) return;
          hand.current = { id: event.pointerId, isPen };
          event.currentTarget.setPointerCapture(event.pointerId);
          const points = pointsOf(event);
          onStrokes((all) => [...(before === undefined ? all : all.slice(0, -1)), points]);
        }}
        onPointerMove={(event) => {
          if (hand.current?.id !== event.pointerId) return;
          const points = pointsOf(event);
          onStrokes((all) => [...all.slice(0, -1), [...(all.at(-1) ?? []), ...points]]);
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <line
          class="sign-baseline"
          x1={PAD.width * 0.055}
          x2={PAD.width * 0.945}
          y1={height * 0.79}
          y2={height * 0.79}
        />
        <path
          d={strokes.map(pathOf).join(' ')}
          fill="none"
          stroke={ink}
          stroke-width={PAD.pen}
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <p id={how} class="sign-pad-how" data-shown={strokes.length === 0}>
        {t('sign.padHint')}
      </p>
      {strokes.length > 0 && (
        <button
          type="button"
          class="sign-clear"
          data-action="clear-drawing"
          onClick={() => {
            onStrokes(() => []);
          }}
        >
          {t('sign.clear')}
        </button>
      )}
    </div>
  );
}

/** As many as the screen shows for each unit of the pad, and never less than one. */
const pixelsOf = (pad: SVGSVGElement | null) =>
  Math.max(1, ((pad?.getBoundingClientRect().width ?? 0) * devicePixelRatio) / PAD.width);

/** The line on the screen, from the same curves that go into the document. */
function pathOf(points: readonly Point[]): string {
  const { start, curves } = smoothStroke(points);
  return `M${start.join(' ')}${curves.map((curve) => `C${curve.join(' ')}`).join('')}`;
}
