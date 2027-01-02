import { longDate } from '@pdf-tools/i18n/words';
import type { RemoteContent } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { FinePicture } from './picture.tsx';
import { useFocusPlaced } from './focus-placed.ts';
import {
  cssColour,
  hasColour,
  kinIn,
  onePerKin,
  originOf,
  recoloured,
  type Kin,
} from './ink-colours.ts';
import type { ObjectBar } from './editor/contract.ts';
import { ObjectTools } from './object-tools.tsx';
import { ColourDots, useIsPhone } from './parts/index.ts';
import type { StampInput, ToolModel } from './model.ts';
import { PageStage } from './page-stage.tsx';
import type { PagesState } from './pages.ts';
import { PlacedItems, StillItems } from './placed-items.tsx';
import { besideBox, firstPlace, newKey, type Box } from './placement.ts';
import { seenPart } from './seen-part.ts';
import { emptyDraft, inkNames, INKS, SignaturePanel, type Draft, type Ink } from './sign-pad.tsx';
import type { StageSetup, StageView } from './stage-view.ts';
import { useLanguage } from './text.tsx';
import {
  ownBox,
  placedOn,
  placeInFile,
  seenBox,
  seenPage,
  onPage,
  turnedFor,
  type OnPage,
} from './turned.ts';
import type { Change } from './use-holding.ts';
import { Workspace } from './workspace.tsx';

/** Something that was drawn, typed or chosen, and can go on any number of pages. */
interface Made extends Kin {
  readonly kind: 'signature' | 'date';
  readonly size: readonly [width: number, height: number];
}

interface Placement extends OnPage {
  readonly key: number;
  readonly made: number;
  readonly page: number;
  /** On the page as it was turned when this was put there. */
  readonly box: Box;
}

export interface SignState {
  /** Lives as long as the page is open, and is stored nowhere. */
  readonly made: readonly Made[];
  readonly placed: readonly Placement[];
  readonly page: number;
  /** Something was put into its place. */
  readonly hasMoved: boolean;
  /** What was placed before, for the editor, which can undo. They hold places, never a signature. */
  readonly past: readonly (readonly Placement[])[];
  readonly future: readonly (readonly Placement[])[];
  /** Changes of one group are one step, such as a drag. */
  readonly group: string | undefined;
}

export const emptySigning: SignState = {
  ...{ made: [], placed: [], page: 0, hasMoved: false },
  ...{ past: [], future: [], group: undefined },
};

const MAX_STEPS = 100;

export function changePlaced(
  state: SignState,
  placed: readonly Placement[],
  group?: string,
): SignState {
  const isSame = group !== undefined && group === state.group;
  const past = isSame ? state.past : [...state.past, state.placed].slice(-MAX_STEPS);
  return { ...state, placed, past, future: [], group };
}

/** What was made stays at hand, to be placed again. */
export function undoSigning(state: SignState, way: 'undo' | 'redo'): SignState {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const placed = state[from].at(-1);
  if (placed === undefined) return state;
  const [old, now] = [new Set(state.placed), new Set(placed)];
  const changed = placed.find((one) => !old.has(one)) ?? state.placed.find((one) => !now.has(one));
  return {
    ...state,
    placed,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], state.placed],
    group: undefined,
    page: changed?.page ?? state.page,
  };
}

/** What the work needs: each thing once, and all its places. */
export function signingInput({ made, placed }: SignState): StampInput {
  const used = made.filter(({ id }) => placed.some((one) => one.made === id));
  return {
    contents: used.map(({ content }) => content),
    places: placed.map(({ made: id, page, box, on }) => ({
      content: used.findIndex((one) => one.id === id),
      page,
      ...placeInFile(on === undefined ? {} : { on }, box),
      size: [box.width, box.height] as const,
    })),
  };
}

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly state: SignState;
  readonly onChange: (change: (state: SignState) => SignState) => void;
}

/** Longest side of the picture on the stage. Sharp at the largest zoom of most screens. */
const PICTURE_PIXELS = 900;
/** Longest side of a signature that is saved as a file: sharp on paper as well. */
const FILE_PIXELS = 1800;
const DATE_SIZE = 12;

interface SigningSetup extends StageSetup, Pick<Props, 'state' | 'onChange'> {}

/** What a signature is made with, in the parts that the tool shows apart from each other. */
interface SigningView extends StageView {
  /** Where one is drawn, typed or chosen, and its colour. */
  readonly making: ComponentChildren;
  readonly dating: ComponentChildren;
  /** What was made, to be placed again. */
  readonly again: ComponentChildren;
}

/** Signatures and dates on the page that is open. */
export function useSigning({
  model,
  pages,
  root,
  selected,
  onSelect: setSelected,
  isOpen,
  positionOf,
  say: setSaid,
  surroundings,
  state,
  onChange,
  tool,
  onTool,
  onPlaced,
}: SigningSetup): SigningView {
  const { locale, t } = useLanguage();
  const [ink, setInk] = useState<Ink>('black');
  // Kept here, as a phone that is turned shows the pad in another place.
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [date, setDate] = useState(() => longDate(locale, new Date()));
  const [problem, setProblem] = useState<'sign.noLetters' | 'sign.noPicture'>();
  const { made, placed, page, hasMoved } = state;
  const file = model.state.files[0]?.key;
  const shape = seenPage(pages, page);

  const focusPlaced = useFocusPlaced(root, isOpen);

  const put = ({ id: madeId, size, kind }: Made, from = document.activeElement) => {
    if (shape === undefined) return;
    const key = newKey();
    const view = seenPart(root.current, shape);
    onChange((current) => {
      const own = current.placed
        .filter((one) => one.page === page)
        .map((one) => seenBox(one, one.box, shape).box);
      const { taken = [], around } = surroundings?.() ?? {};
      const box = firstPlace(
        size,
        shape,
        { taken: [...own, ...taken], around, view },
        kind === 'date',
      );
      const one = { key, made: madeId, page, box, ...placedOn(shape) };
      return changePlaced(current, [...current.placed, one]);
    });
    setSelected(key);
    onPlaced?.(key);
    focusPlaced(key, from);
    setSaid(t('sign.placed', { page: positionOf(page) + 1 }));
  };
  const isSheet = onTool !== undefined;
  const make = async (kind: Made['kind'], content: RemoteContent) => {
    setProblem(undefined);
    const from = document.activeElement;
    const drawn = await model.drawStamp(content, PICTURE_PIXELS);
    // Another file has taken its place meanwhile. A signature is never carried over by itself.
    if (model.state.files[0]?.key !== file) return;
    if (drawn === undefined) {
      setProblem(content.type === 'picture' ? 'sign.noPicture' : 'sign.noLetters');
      return;
    }
    const one: Made = { id: newKey(), kind, content, picture: drawn, size: drawn.size };
    onChange((current) => ({ ...current, made: [...current.made, one] }));
    // The sheet closes now, and is to be empty when it is opened for another one.
    if (isSheet) setDraft(({ way }) => ({ ...emptyDraft, way }));
    put(one, from);
  };
  const write = (kind: Made['kind'], text: string, size: number) => {
    if (text.trim() === '') return;
    const direction = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text) ? 'rtl' : 'ltr';
    void make(kind, {
      type: 'text',
      text: text.trim(),
      size,
      color: INKS[ink],
      direction,
      align: 'start',
    });
  };

  /** For the next time. This page keeps nothing of it, so the browser gives it to the person at once. */
  const saved = useRef<string>(undefined);
  useEffect(
    () => () => {
      if (saved.current !== undefined) URL.revokeObjectURL(saved.current);
    },
    [],
  );
  const saveDrawing = async (content: RemoteContent, scale: number) => {
    const picture = await model.stampPicture(content, scale);
    if (picture === undefined) return;
    // The last one is let go only now: a phone asks first whether to save, and reads the file after that.
    if (saved.current !== undefined) URL.revokeObjectURL(saved.current);
    saved.current = URL.createObjectURL(picture);
    const link = document.createElement('a');
    link.href = saved.current;
    link.download = `${t('sign.fileName')}.png`;
    link.click();
  };

  const change = (key: number, seen: Box, { page: to = page }: Change) => {
    const there = seenPage(pages, to);
    if (shape === undefined || there === undefined) return;
    const moved = (one: Placement): Placement => {
      if (to === page) return { ...one, box: ownBox(one, seen, shape) };
      // Put down on another page, upright as it was seen on this one.
      const after = onPage(one, to, there, seenBox(one, one.box, shape).turn);
      return { ...after, box: ownBox(after, seen, there) };
    };
    onChange((current) => ({
      ...changePlaced(
        current,
        current.placed.map((one) => (one.key === key ? moved(one) : one)),
        `place ${String(key)}`,
      ),
      hasMoved: true,
    }));
  };
  const settle = () => {
    onChange((current) => ({ ...current, group: undefined }));
  };
  const remove = (key: number) => {
    onChange((current) =>
      changePlaced(
        current,
        current.placed.filter((one) => one.key !== key),
      ),
    );
    setSelected(undefined);
    setSaid(t('sign.removed'));
    root.current?.querySelector<HTMLElement>('.stage-scroller')?.focus();
  };
  const duplicate = (key: number) => {
    const one = placed.find((candidate) => candidate.key === key);
    if (one === undefined || shape === undefined) return;
    const copy = newKey();
    const box = ownBox(one, besideBox(seenBox(one, one.box, shape).box, shape), shape);
    onChange((before) => changePlaced(before, [...before.placed, { ...one, key: copy, box }]));
    setSelected(copy);
    focusPlaced(copy);
    setSaid(t('sign.placed', { page: positionOf(page) + 1 }));
  };
  const current = placed.find(({ key }) => key === selected);
  const chosen = made.find(({ id }) => id === current?.made);
  const isPhone = useIsPhone();
  /** Counts what was asked for, as the engine answers later and only the last answer is wanted. */
  const asked = useRef(0);
  /** For the chosen one, and for whatever is made next. */
  const recolour = async (wanted: Ink) => {
    setInk(wanted);
    if (current === undefined || chosen === undefined) return;
    asked.current += 1;
    const turn = asked.current;
    let other = kinIn(made, chosen, INKS[wanted]);
    if (other === undefined) {
      const content = recoloured(chosen.content, INKS[wanted]);
      const picture = await model.drawStamp(content, PICTURE_PIXELS);
      if (picture === undefined || asked.current !== turn) return;
      if (model.state.files[0]?.key !== file) return;
      other = { ...chosen, id: newKey(), from: originOf(chosen), content, picture };
    }
    const next = other;
    onChange((before) => {
      if (!before.placed.some(({ key }) => key === current.key)) return before;
      const all = before.made.includes(next) ? before.made : [...before.made, next];
      const after = before.placed.map((one) =>
        one.key === current.key ? { ...one, made: next.id } : one,
      );
      return changePlaced({ ...before, made: all }, after);
    });
  };
  const onEveryPage = () => {
    if (current === undefined || shape === undefined) return;
    const { box, turn } = seenBox(current, current.box, shape);
    onChange((before) => {
      const has = new Set(
        before.placed.filter((one) => one.made === current.made).map((one) => one.page),
      );
      const more = pages.items.flatMap(({ page: at }) => {
        const other = seenPage(pages, at);
        if (has.has(at) || other === undefined) return [];
        // The same place, or as near to it as a smaller page allows.
        const width = Math.min(box.width, other.width, (other.height * box.width) / box.height);
        const height = (width * box.height) / box.width;
        const x = Math.min(box.x, other.width - width);
        const y = Math.min(box.y, other.height - height);
        // As seen, it stands there as it stands here, however the two pages are turned.
        const on = placedOn(turnedFor(other, turn));
        const own = ownBox(on, { x, y, width, height }, other);
        return [{ key: newKey(), made: current.made, page: at, box: own, ...on }];
      });
      return changePlaced(before, [...before.placed, ...more]);
    });
    setSaid(t('sign.everywhere', { count: pages.items.length }));
  };

  const labelOf = (madeId: number) => {
    const one = made.find((candidate) => candidate.id === madeId);
    // In another colour it is still the same one.
    const alike = made.filter(({ kind, from }) => kind === one?.kind && from === undefined);
    const number = alike.findIndex(({ id }) => one && id === originOf(one)) + 1;
    return t(one?.kind === 'date' ? 'sign.dateNumber' : 'sign.number', { number });
  };
  const making = (
    <SignaturePanel
      model={model}
      draft={draft}
      onDraft={(change) => {
        setDraft(change);
        setProblem(undefined);
      }}
      ink={ink}
      onInk={setInk}
      onDone={(content) => void make('signature', content)}
      onName={(name) => {
        write('signature', name, 40);
      }}
      onSave={(content, scale) => void saveDrawing(content, scale)}
      onProblem={() => {
        setProblem('sign.noPicture');
      }}
      isHigh={isSheet}
    />
  );
  const dating = (
    <TextRow
      label={t('sign.date')}
      value={date}
      onInput={setDate}
      action="add-date"
      button={t('sign.addDate')}
      onAdd={() => {
        write('date', date, DATE_SIZE);
      }}
    />
  );
  const again = made.length > 0 && (
    <ul class="sign-made" aria-label={t('sign.made')}>
      {onePerKin(made).map((one) => (
        <li key={originOf(one)}>
          <button
            type="button"
            class="sign-again"
            aria-label={t('sign.putAgain', { name: labelOf(one.id) })}
            onClick={() => {
              put(one);
            }}
          >
            <FinePicture of={one.picture} />
          </button>
        </li>
      ))}
    </ul>
  );
  const itemsOn = (at: number) => {
    const seen = seenPage(pages, at);
    return placed
      .filter((one) => one.page === at)
      .flatMap((one) => {
        const own = made.find((candidate) => candidate.id === one.made);
        if (own === undefined || seen === undefined) return [];
        const { box, turn } = seenBox(one, one.box, seen);
        return [{ key: one.key, box, turn, picture: own.picture, name: labelOf(one.made) }];
      });
  };
  /** Beside the colours a phone has no room for words. */
  const isCompact = isPhone && chosen !== undefined && hasColour(chosen.content);
  const bar: ObjectBar | undefined = current &&
    chosen && {
      label: labelOf(current.made),
      lead: hasColour(chosen.content) && (
        <ColourDots
          label={t('sign.colour')}
          dots={inkNames.map((one) => ({
            ...{ value: one, label: t(`colour.${one}`), colour: cssColour(INKS[one]) },
          }))}
          value={inkNames.find((one) => kinIn([chosen], chosen, INKS[one]) !== undefined)}
          onChange={(one) => void recolour(one)}
        />
      ),
      actions: [
        {
          ...{ id: 'duplicate', label: t('thing.duplicate'), icon: 'copy', isIconOnly: isCompact },
          onPress: () => {
            duplicate(current.key);
          },
        },
        ...(chosen.kind === 'signature' && hasColour(chosen.content)
          ? [
              {
                ...({ id: 'save', label: t('sign.saveFile'), icon: 'download' } as const),
                onPress: () => {
                  const scale = Math.max(1, FILE_PIXELS / Math.max(...chosen.size));
                  void saveDrawing(chosen.content, scale);
                  setSaid(t('sign.saveNote'));
                },
              },
            ]
          : []),
        { id: 'everyPage', label: t('sign.everyPage'), icon: 'pages', onPress: onEveryPage },
        {
          ...{ id: 'delete', label: t('thing.delete'), icon: 'delete' },
          ...{ startsGroup: true, isKept: true, isIconOnly: isCompact },
          onPress: () => {
            remove(current.key);
          },
        },
      ],
    };
  const alert = problem && t(problem);
  return {
    ...{ making, dating, again, bar },
    options: (
      <>
        {making}
        {dating}
        {again}
      </>
    ),
    things: {
      items: itemsOn(page),
      onChange: change,
      onSettle: settle,
      onRemove: remove,
      onDuplicate: duplicate,
    },
    still: (at) => {
      const seen = seenPage(pages, at);
      return seen !== undefined && <StillItems items={itemsOn(at)} page={seen} />;
    },
    sheet:
      tool === 'sign'
        ? {
            ...{ name: 'signature', title: t('sign.how') },
            content: (
              <>
                {again}
                {making}
                <div role="alert">{alert !== undefined && <p class="problem">{alert}</p>}</div>
              </>
            ),
            onClose: () => {
              setProblem(undefined);
              onTool?.('select');
            },
          }
        : undefined,
    // Beside everything, a click only leaves what was chosen.
    onBlank: () => {
      setSelected(undefined);
    },
    problem: tool === 'sign' ? undefined : alert,
    first: { step: 'first.sign', isNeeded: made.length > 0 && !hasMoved },
  };
}

/** Makes signatures and dates, and puts them on pages. */
export function SignTool({ model, pages, state, onChange }: Props) {
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number>();
  const [said, setSaid] = useState('');
  const { page } = state;
  const shape = pages.shapes[page];
  const [isHeld, setIsHeld] = useState(false);
  const { making, dating, again, things, bar, problem, first, onBlank } = useSigning({
    ...{ model, pages, root, selected, state, onChange },
    onSelect: setSelected,
    positionOf: (at) => at,
    say: setSaid,
  });
  return (
    <Workspace
      root={root}
      first={making}
      side={
        <>
          {dating}
          <div role="alert">{problem !== undefined && <p class="problem">{problem}</p>}</div>
          {again}
        </>
      }
      stage={
        <>
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            help={<p>{t('stage.keys')}</p>}
            first={first}
            beside={<ObjectTools {...{ bar, root, isHeld }} />}
            onPage={(to) => {
              setSelected(undefined);
              onChange((before) => ({ ...before, page: to }));
            }}
          >
            {shape !== undefined && things !== undefined && (
              <PlacedItems
                page={shape}
                selected={selected}
                onSelect={setSelected}
                onHold={setIsHeld}
                {...things}
                {...(onBlank === undefined ? {} : { onBlank })}
              />
            )}
          </PageStage>
          <p role="status" class="visually-hidden">
            {said}
          </p>
        </>
      }
    />
  );
}

interface TextRowProps {
  readonly label: string;
  readonly value: string;
  readonly onInput: (value: string) => void;
  readonly action: string;
  readonly button: string;
  readonly onAdd: () => void;
}

/** No form element: the sandbox of the frame lets no form be sent, so its event never comes. */
function TextRow({ label, value, onInput, action, button, onAdd }: TextRowProps) {
  const id = useId();
  return (
    <div class="sign-row">
      <label for={id}>{label}</label>
      <input
        id={id}
        class="text-input"
        type="text"
        dir="auto"
        autocomplete="off"
        spellcheck={false}
        value={value}
        onInput={({ currentTarget }) => {
          onInput(currentTarget.value);
        }}
        onKeyDown={(event) => {
          // Enter also ends a word that an input method is still composing.
          if (event.key !== 'Enter' || event.isComposing) return;
          event.preventDefault();
          onAdd();
        }}
      />
      <button type="button" class="button" data-kind="plain" data-action={action} onClick={onAdd}>
        {button}
      </button>
    </div>
  );
}
