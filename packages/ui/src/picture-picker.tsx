import type { PicturePixels } from '@pdf-tools/pdf-core';
import { useId, useState } from 'preact/hooks';
import type { ToolModel } from './model.ts';
import { CheckRow } from './parts/index.ts';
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
  const id = useId();
  const [cuts, setCuts] = useState(cutsPaper);
  return (
    <div class="sign-image">
      <CheckRow label={t('sign.cutPaper')} isChecked={cuts} onChange={setCuts} />
      <span id={`${id}-name`}>{label}</span>
      {/* A button of ours, since that of a browser speaks the language of the browser. */}
      <label class="part-button">
        <span id={`${id}-choose`} class="part-button-text">
          {t('files.chooseOne')}
        </span>
        <input
          class="visually-hidden"
          type="file"
          accept="image/*"
          aria-labelledby={`${id}-name ${id}-choose`}
          onChange={({ currentTarget }) => {
            const [file] = currentTarget.files ?? [];
            // So that the same picture can be chosen again.
            currentTarget.value = '';
            if (file !== undefined) void model.readStampPicture(file, cuts).then(onDone);
          }}
        />
      </label>
    </div>
  );
}
