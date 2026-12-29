import { useDroppedFiles } from './file-drop.ts';
import { useLanguage } from './text.tsx';

interface Props {
  readonly accepts: readonly string[];
  readonly multiple: boolean;
  /** Several files may be chosen at once, also where they become one. */
  readonly takesSeveral: boolean;
  /** In one line with the name of the file, once there is one. */
  readonly isCompact: boolean;
  readonly onFiles: (files: readonly File[]) => void;
}

function label(multiple: boolean, isCompact: boolean) {
  if (multiple) return isCompact ? 'files.addMore' : 'files.choose';
  // A tool for one file replaces the file it has.
  return isCompact ? 'files.change' : 'files.chooseOne';
}

/** Takes files that are chosen, or dropped or pasted anywhere in the tool. */
export function FilePicker({ accepts, multiple, takesSeveral, isCompact, onFiles }: Props) {
  const { t } = useLanguage();
  const isOver = useDroppedFiles(onFiles);

  return (
    <div class="picker" data-over={isOver} data-compact={isCompact}>
      <label class="button" data-kind={isCompact ? 'plain' : 'main'}>
        {t(label(multiple, isCompact))}
        <input
          class="visually-hidden"
          type="file"
          accept={accepts.join()}
          multiple={takesSeveral}
          onChange={({ currentTarget }) => {
            onFiles([...(currentTarget.files ?? [])]);
            // Otherwise, choosing the same file again would not count as a change.
            currentTarget.value = '';
          }}
        />
      </label>
      <p class="hint">{t(multiple ? 'files.hint' : 'files.hintOne')}</p>
      {!isCompact && <p class="picker-promise">{t('files.promise')}</p>}
    </div>
  );
}
