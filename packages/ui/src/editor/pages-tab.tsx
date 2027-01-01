import { isolate } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { useIsBeside } from '../media.ts';
import type { ToolModel } from '../model.ts';
import { moveEdit, PageGrid, RangeField, TileActions } from '../page-grid.tsx';
import type { PageEdit, PagePlace, PagesState } from '../pages.ts';
import type { StageView } from '../stage-view.ts';
import { useLanguage } from '../text.tsx';
import { AddPages, type Says } from './add-pages.tsx';
import { useCropPanel, type CropProps } from './crop-panel.tsx';
import { chosenOf, nonePages, rangeOf, togglePage, typePages } from './chosen-pages.ts';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly setup: PageGridSetup;
  /** The page that is open, by its number in the file from 0. */
  readonly page: number;
  readonly says: Says;
  /** What stays of the pages. "isOpen" says whether this tab is open. */
  readonly crop: CropProps & {
    readonly isOpen: boolean;
    /** The box is on the page now, or gone again. */
    readonly onShow: (isShown: boolean) => void;
  };
  /** Tells people who cannot see it. */
  readonly say: (text: string) => void;
  readonly onOpen: (page: number) => void;
  readonly onEdit: (edit: PageEdit) => void;
  /** Pages from elsewhere are there, by their numbers. */
  readonly onAdded: (pages: readonly number[]) => void;
  /** Makes a file of these pages alone, by their numbers. */
  readonly onSave: (pages: readonly number[]) => void;
}

/** What the buttons open below themselves, one at a time. */
type Panel = 'add' | 'crop' | 'save';

/** The pages: small ones to drag, and buttons for the one that is open. */
export function usePagesTab({
  model,
  pages,
  setup,
  page,
  says,
  crop: { isOpen, onShow, ...crop },
  say,
  onOpen,
  onEdit,
  onAdded,
  onSave,
}: Props): StageView & {
  /** The small pages, where there is room for them beside the page. */
  readonly column: ComponentChildren;
} {
  const { t } = useLanguage();
  const id = useId();
  const isBeside = useIsBeside();
  const [moves, setMoves] = useState(0);
  /** Somebody tried to delete the only page that is left. */
  const [isRefused, setIsRefused] = useState(false);
  const [panel, setPanel] = useState<Panel>();
  const [chosen, setChosen] = useState(nonePages);
  const { adding } = model.state;
  const isLast = pages.items.length === 1;
  const edit = (wanted: PageEdit) => {
    const deletes = wanted.type === 'remove';
    setIsRefused(deletes && isLast);
    if (deletes && isLast) return;
    // A deleted page leaves the small pages, and undo brings it back.
    onEdit(deletes ? { ...wanted, leaves: true } : wanted);
  };
  const added = useRef(onAdded);
  added.current = onAdded;
  const add = async (what: readonly File[] | 'blank', place: PagePlace) => {
    const numbers = await model.addPages(what, place);
    if (numbers.length > 0) added.current(numbers);
  };
  const open = pages.items.findIndex((item) => item.page === page);
  const nameOf = (at: number) => {
    const isOwn = (pages.items[at]?.page ?? 0) < pages.own;
    return isOwn ? undefined : says('addName', { position: at + 1 });
  };
  const saved = chosenOf(chosen, pages.items);
  const range = rangeOf(chosen, pages.items);
  // A question that is open is always shown.
  const shown = adding?.locked === undefined ? panel : 'add';
  const type = (text: string) => {
    setChosen((before) => typePages(before, pages.items, text));
  };
  const isCropping = isOpen && shown === 'crop';
  const wasCropping = useRef(false);
  useEffect(() => {
    if (isCropping !== wasCropping.current) onShow(isCropping);
    wasCropping.current = isCropping;
  }, [isCropping]);
  const cropping = useCropPanel({
    ...{ ...crop, pages, page, says, say, chosen },
    isOpen: isCropping,
    onChosen: type,
  });
  const list = (
    <PageGrid
      pages={pages}
      setup={setup}
      images={model.pageImages}
      name={isolate(model.state.files[0]?.file.name ?? '')}
      isAside
      strip={{
        ...{ page, keys: says('keys'), moves, onOpen, nameOf, cover: cropping.cover },
        ...(shown === 'save' || shown === 'crop'
          ? {
              choice: {
                has: (one: number) => chosen.pages.has(one),
                toggle: (one: number) => {
                  setChosen((before) => togglePage(before, one));
                },
                labelOf: (at: number) => says('addPick', { page: at + 1 }),
              },
            }
          : {}),
      }}
      onPartsBySize={(maxBytes, onProgress) => model.partsBySize(maxBytes, onProgress)}
      onEdit={edit}
    />
  );
  const toggle = (name: Panel, text: string) => (
    <button
      type="button"
      class="button"
      data-kind="plain"
      data-panel={name}
      aria-expanded={shown === name}
      aria-controls={shown === name ? `${id}-panel` : undefined}
      onClick={() => {
        setPanel(panel === name ? undefined : name);
      }}
    >
      {says(text)}
    </button>
  );
  return {
    column: isBeside && list,
    // The strip says what to do. What the text tab asks for would be wrong here.
    first: { step: 'first.reorder', isNeeded: false },
    over: cropping.over,
    still: cropping.still,
    pulls: isCropping,
    problem: isRefused && isLast ? t('pages.keepOne') : undefined,
    options: (
      <>
        <TileActions
          pages={pages}
          targets={[open]}
          focused={open}
          canRotate={setup.canRotate}
          canDelete={setup.canDelete === true}
          isInLine={false}
          name={nameOf(open)}
          onMove={(positions, step) => {
            edit(moveEdit(positions, step));
            setMoves((count) => count + 1);
          }}
          onEdit={(wanted) => {
            edit(wanted);
            // A turned page can change the height of all, and is to stay in view.
            setMoves((count) => count + 1);
          }}
        />
        <div class="page-tools">
          {toggle('add', 'addPages')}
          {toggle('crop', 'cropPages')}
          {toggle('save', 'addSave')}
        </div>
        <div id={`${id}-panel`} class="page-panel-box" hidden={shown === undefined}>
          {shown === 'add' && (
            <AddPages
              says={says}
              page={page}
              place={open + 1}
              adding={adding}
              onAdd={(what, place) => void add(what, place)}
              onUnlock={(password) => {
                model.unlockAdded(password);
              }}
            />
          )}
          {cropping.panel}
          {shown === 'save' && (
            <div class="page-panel">
              <RangeField range={range} count={pages.items.length} onText={type} />
              <button
                type="button"
                class="button"
                data-kind="plain"
                data-action="save-pages"
                aria-disabled={saved.length === 0 || range.rangeError !== undefined}
                aria-describedby={`${id}-how`}
                onClick={() => {
                  if (saved.length > 0 && range.rangeError === undefined) onSave(saved);
                }}
              >
                {says('addSaveNow')}
              </button>
              <p id={`${id}-how`} class="hint page-panel-line">
                {says('addSaveHow')}
              </p>
            </div>
          )}
        </div>
        {shown === undefined && <p class="hint">{t('first.reorder')}</p>}
        {!isBeside && list}
      </>
    ),
  };
}
