import type { SeenBox } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
import { CropBox } from './box-frame.tsx';
import { boxToMargins, marginBox, marginsOf } from './crop.ts';
import type { OptionValues, ToolModel } from './model.ts';
import { PageStage } from './page-stage.tsx';
import { keptPages, type PagesState } from './pages.ts';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly options: OptionValues;
  readonly onOptions: (change: OptionValues) => void;
  readonly children: ComponentChildren;
}

/** A press that moves less than this, in points, was not meant as a drawing. */
const SMALLEST = 8;

/**
 * One page with the part that stays. Drawing on it sets the margins, and the fields for the margins
 * show there: whatever the pointer can do, the keyboard does in the fields.
 */
export function CropStage({ model, pages, options, onOptions, children }: Props) {
  const { t } = useLanguage();
  const [page, setPage] = useState(0);
  const [trimmed, setTrimmed] = useState<{ readonly key: string; readonly box?: SeenBox }>();
  const hintId = useId();
  const shape = pages.shapes[page] ?? { width: 1, height: 1 };
  const isTrim = options['how'] === 'trim';
  const isChosen = keptPages(pages, 'some').some((item) => item.page === page);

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

  const whole: SeenBox = [0, 0, shape.width, shape.height];
  const trimBox = trimmed?.key === key ? trimmed.box : undefined;
  const kept = isChosen ? (isTrim ? trimBox : marginBox(shape, marginsOf(options))) : whole;
  const [x, y, width, height] = kept ?? whole;

  return (
    <Workspace
      side={children}
      stage={
        <PageStage
          shapes={pages.shapes}
          images={model.pageImages}
          page={page}
          onPage={setPage}
          help={<p id={hintId}>{t('crop.draw')}</p>}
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
                    onOptions({ ...boxToMargins(box, shape) });
                  }
            }
          />
        </PageStage>
      }
    />
  );
}
