import type { PicturePixels } from '@pdf-tools/pdf-core';
import { useId, useState } from 'preact/hooks';
import type { ToolModel } from './model.ts';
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
      <label for={id}>{label}</label>
      <input
        id={id}
        type="file"
        accept="image/*"
        onChange={({ currentTarget }) => {
          const [file] = currentTarget.files ?? [];
          // So that the same picture can be chosen again.
          currentTarget.value = '';
          if (file !== undefined) void model.readStampPicture(file, cuts).then(onDone);
        }}
      />
    </div>
  );
}
