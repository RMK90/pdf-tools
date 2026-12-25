import { isolate } from '@pdf-tools/i18n';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
import { CropBox } from './box-frame.tsx';
import { formatPixels } from './format.ts';
import type { PixelSize } from './model.ts';
import { Stage } from './page-stage.tsx';
import { pictureRules, type CropTarget } from './picture-crop.ts';
import type { Box } from './placement.ts';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly file: File;
  readonly pixels: PixelSize;
  readonly target: CropTarget;
  readonly box: Box;
  readonly onBox: (box: Box) => void;
  readonly children: ComponentChildren;
}

/** A picture with the part that stays. */
export function PictureCropStage({ file, pixels, target, box, onBox, children }: Props) {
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

  const isEnlarged = target.size !== undefined && box.width < target.size.width - 1;
  return (
    <Workspace
      side={children}
      stage={
        <>
          <Stage
            shape={pixels}
            name={t('cropImage.stage')}
            isDrawn={url !== undefined}
            help={<p id={hintId}>{t('cropImage.how')}</p>}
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
          <p class="hint stage-note" role="status">
            {isEnlarged && t('cropImage.enlarged')}
          </p>
        </>
      }
    />
  );
}
