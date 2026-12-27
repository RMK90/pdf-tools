import { isolate, type ToolLabels } from '@pdf-tools/i18n/words';
import type { SeenBox } from '@pdf-tools/pdf-core';
import type { OptionField } from '@pdf-tools/tools';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
import { CropBox } from './box-frame.tsx';
import {
  boxOf,
  boxToMargins,
  cropPlan,
  marginBox,
  marginsOf,
  setCropBox,
  setCropScope,
  shareOf,
  shownShare,
  useCropOnAll,
  type CropState,
  noCrop,
} from './crop.ts';
import type { OptionValues, ToolModel } from './model.ts';
import { OptionsPanel } from './options-panel.tsx';
import { PageStage } from './page-stage.tsx';
import { keptPages, type PagesState } from './pages.ts';
import { formatRanges } from './ranges.ts';
import { useLanguage } from './text.tsx';
import { Fold, Workspace } from './workspace.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly state: CropState;
  readonly onChange: (change: (before: CropState) => CropState) => void;
  readonly fields: readonly OptionField[];
  readonly labels: ToolLabels['options'];
  readonly options: OptionValues;
  readonly onOptions: (change: OptionValues) => void;
  readonly children: ComponentChildren;
}

/** A press that moves less than this, in points, was not meant as a drawing. */
const SMALLEST = 8;

/**
 * One page with the part that stays: a box, exact margins, or what has content. The fields for the
 * margins say where the box is, and a number in them counts from then on.
 */
export function CropStage(props: Props) {
  const { model, pages, state, onChange, fields, labels, options, onOptions, children } = props;
  const { t } = useLanguage();
  const hintId = useId();
  const scopeId = useId();
  const [page, setPage] = useState(0);
  const [trimmed, setTrimmed] = useState<{ readonly key: string; readonly box?: SeenBox }>();
  const shape = pages.shapes[page] ?? { width: 1, height: 1 };
  const isTrim = state.how === 'trim';
  const chosen = keptPages(pages, 'some').map((item) => item.page);
  const isChosen = chosen.includes(page);

  const key = `${String(page)} ${String(options['space'])}`;
  useEffect(() => {
    if (!isTrim) return;
    let isCurrent = true;
    void model.trimBox(page, Number(options['space'])).then((box) => {
      if (isCurrent) setTrimmed(box === undefined ? { key } : { key, box });
    });
    return () => {
      isCurrent = false;
    };
  }, [model, isTrim, page, key]);

  const drawn = boxOf(shownShare(state, page), shape);
  const seen = (): SeenBox | undefined => {
    if (!isChosen) return undefined;
    if (isTrim) return trimmed?.key === key ? trimmed.box : undefined;
    if (state.how === 'margins') return marginBox(shape, marginsOf(options));
    return [drawn.x, drawn.y, drawn.width, drawn.height];
  };
  const [x, y, width, height] = seen() ?? [0, 0, shape.width, shape.height];
  const margins = state.how === 'margins' ? marginsOf(options) : boxToMargins(drawn, shape);
  const isOwn = state.own.has(page);
  const { nothingLeft } = cropPlan(state, margins, pages.shapes, isTrim ? [] : chosen);
  const [space, sides] = [
    fields.filter(({ name }) => name === 'space'),
    fields.filter(({ name }) => name in margins),
  ];
  return (
    <Workspace
      side={
        <>
          {!isChosen && <p class="hint">{t('crop.notChosen')}</p>}
          <button
            type="button"
            class="button"
            data-kind="plain"
            aria-pressed={isTrim}
            onClick={() => {
              onChange((before) => ({ ...before, how: isTrim ? 'box' : 'trim' }));
            }}
          >
            {t('crop.trim')}
          </button>
          {isTrim && (
            <OptionsPanel
              fields={space}
              labels={labels}
              values={options}
              onChange={(name, value) => {
                onOptions({ [name]: value });
              }}
            />
          )}
          {state.how === 'box' && isChosen && (
            <div class="options">
              <fieldset>
                <legend>{t('crop.scope')}</legend>
                {(['all', 'one'] as const).map((scope) => (
                  <label key={scope} class="choice">
                    <input
                      type="radio"
                      name={scopeId}
                      checked={(scope === 'one') === isOwn}
                      onChange={() => {
                        onChange((before) => setCropScope(before, page, scope));
                      }}
                    />
                    {t(
                      scope === 'one'
                        ? 'crop.onlyThis'
                        : pages.selected.size === 0
                          ? 'crop.allPages'
                          : 'crop.selectedPages',
                    )}
                  </label>
                ))}
              </fieldset>
              {isOwn && (
                <button
                  type="button"
                  class="button"
                  data-kind="plain"
                  onClick={() => {
                    onChange((before) => useCropOnAll(before, page));
                  }}
                >
                  {t('crop.useOnAll')}
                </button>
              )}
            </div>
          )}
          <Fold name="margins" title={t('crop.margins')}>
            <OptionsPanel
              fields={sides}
              labels={labels}
              values={{ ...margins }}
              onChange={(name, value) => {
                onOptions({ ...margins, [name]: value });
                onChange((before) => ({ ...before, how: 'margins' }));
              }}
            />
          </Fold>
          {nothingLeft.length > 0 && nothingLeft.length < chosen.length && (
            <p class="notice" role="status">
              {t('crop.skipped', {
                count: nothingLeft.length,
                pages: isolate(formatRanges(nothingLeft)),
              })}
            </p>
          )}
          {children}
        </>
      }
      stage={
        <PageStage
          shapes={pages.shapes}
          images={model.pageImages}
          page={page}
          onPage={setPage}
          help={<p id={hintId}>{t('crop.draw')}</p>}
          first={{ step: 'first.crop', isNeeded: state === noCrop }}
        >
          <CropBox
            area={shape}
            least={SMALLEST}
            box={{ x, y, width, height }}
            label={t('cropImage.box')}
            describedBy={hintId}
            onBox={
              isTrim || !isChosen
                ? undefined
                : (box) => {
                    onChange((before) => setCropBox(before, page, shareOf(box, shape)));
                  }
            }
          />
        </PageStage>
      }
    />
  );
}
