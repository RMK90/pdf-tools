import type { ToolLabels } from '@pdf-tools/i18n/words';
import type { OptionField } from '@pdf-tools/tools';
import { Icon } from './icon.tsx';
import type { OptionValues, PixelSize } from './model.ts';
import { NumberInput } from './number-input.tsx';
import { OptionsPanel } from './options-panel.tsx';
import { inProportion } from './resize-plan.ts';
import { useLanguage } from './text.tsx';

interface Props {
  readonly fields: readonly OptionField[];
  readonly labels: ToolLabels['options'];
  readonly options: OptionValues;
  /** Of the picture, once it is read. */
  readonly pixels: PixelSize | undefined;
  readonly onOptions: (values: OptionValues) => void;
}

/**
 * A width, a height and a limit, all empty at first. While the proportions are locked only one of
 * the sides is kept, and the other follows from it. The options hold 0 for what is empty.
 */
export function ResizePanel({ fields, labels, options, pixels, onOptions }: Props) {
  const { t } = useLanguage();
  const [width, height] = [Number(options['width']), Number(options['height'])];
  const isLocked = !(width > 0 && height > 0);
  const shown =
    isLocked && pixels !== undefined && (width > 0 || height > 0)
      ? inProportion({ width, height }, pixels)
      : { width, height };
  const number = (
    name: 'width' | 'height' | 'kilobytes',
    value: number,
    placeholder: number | undefined,
    onChange: (typed: number) => void,
  ) => {
    const field = fields.find((one) => one.name === name);
    return (
      field?.type === 'number' && (
        <NumberInput
          label={labels[name]?.label}
          value={value}
          min={field.min}
          max={field.max}
          isInteger
          isEmptyAtZero
          placeholder={placeholder}
          whenEmpty={0}
          isLive
          onChange={onChange}
        />
      )
    );
  };
  // Of a picture that keeps its shape there is nothing to add, and nothing to cut off.
  const isOtherShape =
    !isLocked &&
    pixels !== undefined &&
    Math.abs(width / height - pixels.width / pixels.height) * height > 1;
  return (
    <>
      <div class="resize">
        {number('width', shown.width, pixels?.width, (typed) => {
          onOptions({ width: typed, ...(isLocked ? { height: 0 } : {}) });
        })}
        <button
          type="button"
          class="icon-button"
          data-lock=""
          aria-pressed={isLocked}
          aria-label={t('picture.lock')}
          title={t('picture.lock')}
          onClick={() => {
            const both = shown.width > 0 ? shown : (pixels ?? shown);
            onOptions(isLocked ? { width: both.width, height: both.height } : { height: 0 });
          }}
        >
          <Icon name={isLocked ? 'locked' : 'unlocked'} />
        </button>
        {number('height', shown.height, pixels?.height, (typed) => {
          onOptions({ height: typed, ...(isLocked ? { width: 0 } : {}) });
        })}
      </div>
      {number('kilobytes', Number(options['kilobytes']), undefined, (kilobytes) => {
        onOptions({ kilobytes });
      })}
      <OptionsPanel
        fields={fields.filter(({ name }) => name === 'format' || (name === 'fit' && isOtherShape))}
        labels={labels}
        values={options}
        onChange={(name, value) => {
          onOptions({ [name]: value });
        }}
      />
    </>
  );
}
