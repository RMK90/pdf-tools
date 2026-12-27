import { isolate, type ToolLabels } from '@pdf-tools/i18n/words';
import type { OptionField } from '@pdf-tools/tools';
import { useEffect, useId, useState } from 'preact/hooks';
import { CropBox } from './box-frame.tsx';
import { formatPixels } from './format.ts';
import type { OptionValues, PixelSize } from './model.ts';
import { ChoiceRow, OptionsPanel } from './options-panel.tsx';
import { Stage } from './page-stage.tsx';
import { pictureRules, type CropTarget } from './picture-crop.ts';
import type { Box } from './placement.ts';
import { useLanguage } from './text.tsx';
import { Fold, Workspace } from './workspace.tsx';

interface Props {
  readonly file: File;
  readonly pixels: PixelSize;
  readonly target: CropTarget;
  readonly box: Box;
  readonly onBox: (box: Box) => void;
  /** The box is no longer where it was put. */
  readonly isMoved: boolean;
  readonly fields: readonly OptionField[];
  readonly labels: ToolLabels['options'];
  readonly options: OptionValues;
  readonly onOption: (name: string, value: OptionValues[string]) => void;
}

/** A picture with the part that stays. */
export function PictureCropStage(props: Props) {
  const { isMoved, file, pixels, target, box, onBox, fields, labels, options, onOption } = props;
  const { t } = useLanguage();
  const hintId = useId();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    // Without a type, so that the browser goes by the content, as when it was read.
    const made = URL.createObjectURL(file.slice());
    setUrl(made);
    return () => {
      URL.revokeObjectURL(made);
    };
  }, [file]);

  const [shape, format] = ['shape', 'format'].map((name) =>
    fields.find((one) => one.name === name),
  );
  const isEnlarged = target.size !== undefined && box.width < target.size.width - 1;
  return (
    <Workspace
      side={
        <>
          <OptionsPanel
            fields={fields.filter((field) => field !== shape && field !== format)}
            labels={labels}
            values={options}
            onChange={onOption}
          />
          {/* A round picture is always a PNG, see "shownWhen" of the tool. */}
          {format !== undefined && !target.isRound && (
            <Fold
              name="format"
              title={t('options.current', {
                option: labels['format']?.label ?? '',
                choice: labels['format']?.choices?.[String(options['format'])] ?? '',
              })}
            >
              <OptionsPanel
                fields={[format]}
                labels={labels}
                values={options}
                onChange={onOption}
              />
            </Fold>
          )}
        </>
      }
      stage={
        <>
          <Stage
            shape={pixels}
            name={t('cropImage.stage')}
            isDrawn={url !== undefined}
            help={<p id={hintId}>{t('cropImage.how')}</p>}
            first={{ step: 'first.crop', isNeeded: !isMoved }}
            bar={
              <span data-crop-size role="status">
                {t('cropImage.size', { size: isolate(formatPixels(box)) })}
              </span>
            }
          >
            {url !== undefined && <img src={url} alt="" draggable={false} />}
            <CropBox
              {...pictureRules(pixels, target.ratio)}
              box={box}
              isRound={target.isRound}
              label={t('cropImage.box')}
              describedBy={hintId}
              onBox={onBox}
            />
          </Stage>
          {shape !== undefined && (
            <ChoiceRow
              field={shape}
              labels={labels['shape']}
              value={String(options['shape'])}
              onChange={(value) => {
                onOption('shape', value);
              }}
            />
          )}
          <p class="hint stage-note" role="status">
            {isEnlarged && t('cropImage.enlarged')}
          </p>
        </>
      }
    />
  );
}
