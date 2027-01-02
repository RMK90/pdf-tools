import type { PicturePixels } from '@pdf-tools/pdf-core';
import { useState } from 'preact/hooks';
import type { ToolModel } from './model.ts';
import { PartIcon } from './parts/index.ts';
import { useLanguage } from './text.tsx';

interface Props {
  readonly model: ToolModel;
  readonly label: string;
  /** Whether the paper around ink is taken out until a person says otherwise. */
  readonly cutsPaper: boolean;
  /** Undefined for a file that cannot be read. */
  readonly onDone: (picture: PicturePixels | undefined) => void;
}

/** A field for a picture that goes on pages. */
export function PicturePicker({ model, label, cutsPaper, onDone }: Props) {
  const { t } = useLanguage();
  const [cuts, setCuts] = useState(cutsPaper);
  return (
    <div class="sign-image">
      <label class="part-button picture-file">
        <PartIcon name="image" />
        <span class="part-button-text">{label}</span>
        <input
          type="file"
          accept="image/*"
          onChange={({ currentTarget }) => {
            const [file] = currentTarget.files ?? [];
            // So that the same picture can be chosen again.
            currentTarget.value = '';
            if (file !== undefined) void model.readStampPicture(file, cuts).then(onDone);
          }}
        />
      </label>
      <label class="choice">
        <input
          type="checkbox"
          checked={cuts}
          onChange={({ currentTarget }) => {
            setCuts(currentTarget.checked);
          }}
        />
        {t('sign.cutPaper')}
      </label>
    </div>
  );
}
