import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { copiesMadeOf, type PageEdit } from '../../pages.ts';
import {
  AppBar,
  BarSpace,
  BottomBar,
  BottomBarItem,
  Button,
  DropOrSheet,
  Field,
  Hint,
  IconButton,
  Menu,
  PartIcon,
  useFold,
  type MenuItem,
} from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import { AddNotes } from '../add-pages.tsx';
import {
  allPages,
  chosenOf,
  extendTo,
  nonePages,
  onlyPage,
  rangeOf,
  togglePage,
  typePages,
  type ChosenPages,
} from '../chosen-pages.ts';
import type { OrganisePagesProps, Says } from '../contract.ts';
import { Cover } from '../crop-panel.tsx';
import {
  ACTION_ICONS,
  ACTION_LABELS,
  actionItems,
  pageActions,
  SHORT_LABELS,
  type PageAction,
} from './actions.ts';
import { CropView } from './crop-view.tsx';
import { gapBeside, pageKeyOf } from './page-keys.ts';
import { Tiles } from './tiles.tsx';

/** What is open over the pages. */
type Over =
  | { readonly type: 'choose' }
  /** "gap" says where new pages go. */
  | { readonly type: 'add'; readonly gap: number; readonly by: 'bar' | 'tail' }
  | { readonly type: 'menu'; readonly page: number; readonly x: number; readonly y: number };

interface Props extends OrganisePagesProps {
  /** On a phone the bar with the undo is out of view, so it stands in this one. */
  readonly history?: { readonly canUndo: boolean; readonly onUndo: () => void } | undefined;
}

/** All pages at once: to choose, move, turn, copy, crop, delete and add (docs/tools/edit-pdf-pages.md). */
export function OrganisePages({
  model,
  pages,
  page,
  says,
  say,
  isWide,
  crop,
  history,
  onEdit,
  onAdded,
  onSave,
  onDone,
}: Props) {
  const { t } = useLanguage();
  const id = useId();
  const [chosen, setChosen] = useState<ChosenPages>(nonePages);
  const [goal, setGoal] = useState({ page, turn: 0, takesFocus: true });
  const [over, setOver] = useState<Over>();
  const [isCropping, setIsCropping] = useState(false);
  /** Another number each time that somebody tried to delete all pages. */
  const [refusals, setRefusals] = useState(0);
  const counter = useRef<HTMLButtonElement>(null);
  const adder = useRef<HTMLButtonElement>(null);
  const tail = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const { items } = pages;
  const { adding } = model.state;
  const some = chosenOf(chosen, items);
  const count = some.length;
  const isBusy = adding !== undefined && (adding.isOpening || adding.locked !== undefined);

  const show = (to: number, takesFocus = false) => {
    setGoal(({ turn }) => ({ page: to, turn: turn + 1, takesFocus }));
  };
  const positionsOf = (which: readonly number[]) => {
    const wanted = new Set(which);
    return items.flatMap((item, at) => (wanted.has(item.page) ? [at] : []));
  };
  const act = (action: PageAction | 'rotate-left', which: readonly number[], byKey = false) => {
    const positions = positionsOf(which);
    const [first = 0] = positions;
    if (positions.length === 0) return;
    switch (action) {
      case 'rotate':
      case 'rotate-left':
        onEdit({
          ...{ type: 'rotate', pages: positions, byPlace: true },
          turn: action === 'rotate' ? 90 : -90,
        });
        // All rows can be higher now.
        show(items[first]?.page ?? 0, byKey);
        break;
      case 'duplicate': {
        const copies = [...copiesMadeOf(pages, positions).values()];
        onEdit({ type: 'duplicate', positions });
        setChosen({ pages: new Set(copies), anchor: copies[0] });
        if (copies[0] !== undefined) show(copies[0], byKey);
        say(says('organiseCopied', { count: copies.length }));
        break;
      }
      case 'extract':
        onSave(which);
        break;
      case 'crop':
        setChosen({ pages: new Set(which), anchor: which[0] });
        setIsCropping(true);
        break;
      case 'delete': {
        if (positions.length === items.length) {
          setRefusals((before) => before + 1);
          break;
        }
        onEdit({ type: 'remove', positions, leaves: true });
        setChosen(nonePages);
        // The page that takes the place of the first one.
        const gone = new Set(which);
        const left = items.filter((item) => !gone.has(item.page));
        const next = items.slice(first).find((item) => !gone.has(item.page)) ?? left.at(-1);
        if (next !== undefined) show(next.page, byKey);
      }
    }
  };
  const place = (which: readonly number[], gap: number, byKey: boolean) => {
    onEdit({ type: 'place', pages: which, gap } satisfies PageEdit);
    const [first] = which;
    if (first !== undefined) show(first, byKey);
  };

  // Pages from elsewhere are chosen when they are there.
  const added = useRef(onAdded);
  added.current = onAdded;
  const add = async (what: readonly File[] | 'blank', gap: number) => {
    const before = items[gap - 1]?.page;
    const numbers = await model.addPages(
      what,
      before === undefined
        ? { page: items[0]?.page ?? 0, side: 'before' }
        : { page: before, side: 'after' },
    );
    const [first] = numbers;
    if (first === undefined) return;
    added.current(numbers);
    setChosen({ pages: new Set(numbers), anchor: first });
    show(first);
  };
  /** After the last chosen page, or after all of them. */
  const gapAfterChosen = () => (positionsOf(some).at(-1) ?? items.length - 1) + 1;
  const wishedGap = useRef(0);
  const addItems: MenuItem[] = [
    {
      ...{ id: 'files', label: says('addFiles'), icon: 'addPages' },
      onSelect: () => {
        picker.current?.click();
      },
    },
    {
      ...{ id: 'blank', label: says('addBlank'), icon: 'blankPage' },
      onSelect: () => void add('blank', wishedGap.current),
    },
  ];
  const openAdd = (by: 'bar' | 'tail') => {
    wishedGap.current = by === 'bar' ? gapAfterChosen() : items.length;
    setOver(over?.type === 'add' ? undefined : { type: 'add', gap: wishedGap.current, by });
  };

  if (isCropping && count > 0) {
    return (
      <CropView
        {...{ pages, images: model.pageImages, chosen: some, says, say, isWide, crop }}
        onClose={() => {
          setIsCropping(false);
          show(some[0] ?? page, true);
        }}
      />
    );
  }

  const isNone = count === 0;
  const counted = isNone ? says('organiseNone') : says('organiseCount', { count });
  const leave = () => {
    onDone(count === 1 ? some[0] : undefined);
  };
  const chooser = (
    <Button
      kind="plain"
      place={counter}
      data-action="choose"
      aria-haspopup="dialog"
      aria-expanded={over?.type === 'choose'}
      onPress={() => {
        setOver(over?.type === 'choose' ? undefined : { type: 'choose' });
      }}
    >
      <span aria-live="polite">{counted}</span>
      <PartIcon name="open" />
    </Button>
  );
  return (
    <div
      class="organise"
      data-organise=""
      role="group"
      aria-label={says('organisePages')}
      onKeyDown={(event) => {
        // Also from the bar, where the focus is after one of its actions.
        if (over !== undefined || (event.target as Element).closest('input') !== null) return;
        const key = pageKeyOf(event, { columns: 1, isRtl: false });
        if (key?.act !== 'all' && (key?.act !== 'none' || isNone)) return;
        event.preventDefault();
        event.stopPropagation();
        setChosen(key.act === 'all' ? allPages(items) : nonePages);
      }}
    >
      {isWide ? (
        <WideBar
          {...{ says, chooser, isNone }}
          onAct={(action) => {
            act(action, some);
          }}
        >
          <Button
            kind="plain"
            icon="addPages"
            place={adder}
            data-action="add"
            aria-haspopup="menu"
            aria-expanded={over?.type === 'add' && over.by === 'bar'}
            isOff={isBusy}
            onPress={() => {
              openAdd('bar');
            }}
          >
            {says('addPages')}
          </Button>
          <Button kind="primary" data-action="done" onPress={leave}>
            {says('organiseDone')}
          </Button>
        </WideBar>
      ) : (
        <AppBar label={says('organisePages')}>
          <IconButton
            icon="earlier"
            label={says('organiseBack')}
            data-action="back"
            onPress={() => {
              onDone();
            }}
          />
          {chooser}
          <BarSpace />
          {history !== undefined && (
            <IconButton
              icon="undo"
              label={t('pages.undo')}
              data-action="undo"
              isOff={!history.canUndo}
              onPress={history.onUndo}
            />
          )}
          <Button kind="primary" isSlim data-action="done" onPress={leave}>
            {says('organiseDone')}
          </Button>
        </AppBar>
      )}
      <AddNotes
        {...{ says, adding }}
        onUnlock={(password) => {
          model.unlockAdded(password);
        }}
      />
      <div class="organise-room">
        <Tiles
          kind={isWide ? 'wide' : 'phone'}
          pages={pages}
          images={model.pageImages}
          label={says('pages')}
          describedBy={`${id}-keys`}
          chosen={chosen.pages}
          goal={goal}
          cover={(one) => {
            const kept = crop.state.crops.get(one);
            return kept && <Cover kept={kept} />;
          }}
          onPress={(one, { isShift, isMore, isTouch: byFinger }) => {
            setChosen((before) => {
              if (isShift) return extendTo(before, items, one, isMore);
              return isMore || byFinger || !isWide ? togglePage(before, one) : onlyPage(one);
            });
          }}
          onExtend={(from, to) => {
            setChosen((before) =>
              // It begins where the keyboard was, unless a page was chosen before.
              extendTo(before.anchor === undefined ? onlyPage(from) : before, items, to),
            );
          }}
          onOpen={onDone}
          onKey={(event, one, grid) => {
            const key = pageKeyOf(event, grid);
            if (key === undefined) return false;
            const which = isNone ? [one] : some;
            switch (key.act) {
              case 'move':
                place(which, gapBeside(items, which, key.by), true);
                return true;
              case 'all':
                setChosen(allPages(items));
                return true;
              case 'none':
                // What lies further out may close with it.
                if (isNone) return false;
                setChosen(nonePages);
                return true;
              default:
                act(key.act, which, true);
                return true;
            }
          }}
          withPage={(one) => (chosen.pages.has(one) ? some : [one])}
          onPlace={(which, gap) => {
            place(which, gap, false);
          }}
          onCancel={() => {
            say(t('pages.dropCancelled'));
          }}
          onFiles={(files, gap) => {
            if (!isBusy) void add(files, gap);
          }}
          onMenu={(one, at) => {
            if (!chosen.pages.has(one)) setChosen(onlyPage(one));
            setOver({ type: 'menu', page: one, ...at });
          }}
          tail={
            <button
              ref={tail}
              type="button"
              class="tile-add"
              data-action="add-at-end"
              aria-haspopup="menu"
              aria-expanded={over?.type === 'add' && over.by === 'tail'}
              aria-disabled={isBusy || undefined}
              onClick={() => {
                if (!isBusy) openAdd('tail');
              }}
            >
              <PartIcon name="plus" />
              {says('addPages')}
            </button>
          }
        />
        <Hint of={items.length > 1 ? 'organise' : undefined} text={t('first.reorder')} />
        <Hint
          of={refusals === 0 ? undefined : `keep-one-${String(refusals)}`}
          text={t('pages.keepOne')}
          isEachTime
        />
      </div>
      <p id={`${id}-keys`} hidden>
        {says('organiseKeys')}
      </p>
      {!isWide && (
        <BottomBar label={says('organiseActions')}>
          {pageActions.map((action) => (
            <BottomBarItem
              key={action}
              icon={ACTION_ICONS[action]}
              label={says(SHORT_LABELS[action])}
              data-action={action}
              isOff={isNone}
              onPress={() => {
                act(action, some);
              }}
            />
          ))}
        </BottomBar>
      )}
      <input
        ref={picker}
        class="visually-hidden"
        type="file"
        accept="application/pdf,image/*"
        multiple
        tabIndex={-1}
        aria-label={says('addFiles')}
        onChange={({ currentTarget }) => {
          const files = [...(currentTarget.files ?? [])];
          // Otherwise, choosing the same file again would not count as a change.
          currentTarget.value = '';
          if (files.length > 0) void add(files, wishedGap.current);
        }}
      />
      {over?.type === 'add' && (
        <Menu
          label={says('addPages')}
          by={over.by === 'bar' ? adder : tail}
          align={over.by === 'bar' ? 'end' : 'start'}
          items={addItems}
          onClose={() => {
            setOver(undefined);
          }}
        />
      )}
      {over?.type === 'menu' && (
        <Menu
          label={t('pages.actionsForMany', { count: Math.max(count, 1) })}
          at={over}
          items={actionItems(says, (action) => {
            act(action, isNone ? [over.page] : some);
          })}
          onClose={() => {
            setOver(undefined);
          }}
        />
      )}
      {over?.type === 'choose' && (
        <Choose
          {...{ says, chosen, items }}
          by={counter}
          onChange={setChosen}
          onClose={() => {
            setOver(undefined);
          }}
        />
      )}
    </div>
  );
}

interface WideBarProps {
  readonly says: Says;
  readonly chooser: ComponentChildren;
  readonly isNone: boolean;
  readonly onAct: (action: PageAction) => void;
  readonly children: ComponentChildren;
}

/** In px, of the button that holds what has no room. */
const MORE = 44;

/** The actions in a row. Where they have no room, the last ones are behind "More". */
function WideBar({ says, chooser, isNone, onAct, children }: WideBarProps) {
  const row = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const [isMore, setIsMore] = useState(false);
  const shown = useFold({
    row,
    keys: pageActions.map((action) => says(ACTION_LABELS[action])),
    kept: pageActions.map((_, at) => at === 0),
    roomOf: () => row.current?.clientWidth ?? 0,
    more: MORE,
  });
  const hidden = pageActions.filter((_, at) => shown[at] === false);
  return (
    <div class="part-tool-bar organise-bar" data-ground="light">
      {chooser}
      <div ref={row} class="organise-actions" role="group" aria-label={says('organiseActions')}>
        {pageActions.map((action, at) =>
          shown[at] === false ? null : (
            <div key={action} data-fold="">
              <Button
                kind="plain"
                icon={ACTION_ICONS[action]}
                data-action={action}
                isOff={isNone}
                onPress={() => {
                  onAct(action);
                }}
              >
                {says(ACTION_LABELS[action])}
              </Button>
            </div>
          ),
        )}
        {hidden.length > 0 && (
          <div data-fold-more="">
            <IconButton
              icon="more"
              label={says('organiseMore')}
              place={more}
              data-action="more"
              aria-haspopup="menu"
              aria-expanded={isMore}
              isOff={isNone}
              onPress={() => {
                setIsMore(!isMore);
              }}
            />
          </div>
        )}
      </div>
      {children}
      {isMore && (
        <Menu
          label={says('organiseMore')}
          by={more}
          items={actionItems(says, onAct, hidden)}
          onClose={() => {
            setIsMore(false);
          }}
        />
      )}
    </div>
  );
}

interface ChooseProps {
  readonly says: Says;
  readonly chosen: ChosenPages;
  readonly items: OrganisePagesProps['pages']['items'];
  readonly by: { readonly current: HTMLButtonElement | null };
  readonly onChange: (by: (before: ChosenPages) => ChosenPages) => void;
  readonly onClose: () => void;
}

/** To type which pages, which is quicker in a long file. */
function Choose({ says, chosen, items, by, onChange, onClose }: ChooseProps) {
  const { t } = useLanguage();
  const { rangeText, rangeError: problem } = rangeOf(chosen, items);
  const field = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    field.current?.select();
  }, []);
  return (
    <DropOrSheet
      title={says('organiseChoose')}
      by={by}
      closeLabel={t('viewer.close')}
      onClose={onClose}
    >
      <Field
        label={t('pages.ranges')}
        value={rangeText}
        place={field}
        hint={t('pages.rangesHint')}
        problem={
          problem &&
          t(`pages.rangeError.${problem.error}`, { part: problem.part, count: items.length })
        }
        data-field="range"
        onInput={(text) => {
          onChange((before) => typePages(before, items, text));
        }}
        onEnter={onClose}
      />
      <div class="organise-both">
        <Button
          data-action="all"
          onPress={() => {
            onChange(() => allPages(items));
          }}
        >
          {t('pages.all')}
        </Button>
        <Button
          data-action="none"
          isOff={chosenOf(chosen, items).length === 0}
          onPress={() => {
            onChange(() => nonePages);
          }}
        >
          {t('pages.none')}
        </Button>
      </div>
    </DropOrSheet>
  );
}
