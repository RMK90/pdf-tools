import { useEffect, useState } from 'preact/hooks';
import { useLanguage } from './text.tsx';

interface Props {
  readonly accepts: readonly string[];
  readonly multiple: boolean;
  /** Smaller, once there are files. */
  readonly isCompact: boolean;
  /** In one line with the name of the file. */
  readonly isInLine: boolean;
  readonly onFiles: (files: readonly File[]) => void;
}

function label(multiple: boolean, isCompact: boolean, isInLine: boolean) {
  if (multiple) return isCompact ? 'files.addMore' : 'files.choose';
  if (isInLine) return 'files.change';
  // A tool for one file replaces the file it has.
  return isCompact ? 'files.chooseOther' : 'files.chooseOne';
}

/** Takes files that are chosen, or dropped or pasted anywhere in the tool. */
export function FilePicker({ accepts, multiple, isCompact, isInLine, onFiles }: Props) {
  const { t } = useLanguage();
  const [isOver, setIsOver] = useState(false);

  useEffect(() => {
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
    const onDragOver = (event: DragEvent) => {
      // Without this, the browser would open the dropped file in place of the tool.
      event.preventDefault();
      setIsOver(hasFiles(event));
    };
    const onDragLeave = (event: DragEvent) => {
      if (event.relatedTarget === null) setIsOver(false);
    };
    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      setIsOver(false);
      onFiles([...(event.dataTransfer?.files ?? [])]);
    };
    const onPaste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      if (files.length === 0) return;
      event.preventDefault();
      onFiles(files);
    };
    document.addEventListener('dragover', onDragOver);
    document.addEventListener('dragleave', onDragLeave);
    document.addEventListener('drop', onDrop);
    document.addEventListener('paste', onPaste);
    return () => {
      document.removeEventListener('dragover', onDragOver);
      document.removeEventListener('dragleave', onDragLeave);
      document.removeEventListener('drop', onDrop);
      document.removeEventListener('paste', onPaste);
    };
  }, [onFiles]);

  return (
    <div class="picker" data-over={isOver} data-compact={isCompact}>
      <label class="button" data-kind={isCompact ? 'plain' : 'main'}>
        {t(label(multiple, isCompact, isInLine))}
        <input
          class="visually-hidden"
          type="file"
          accept={accepts.join()}
          multiple={multiple}
          onChange={({ currentTarget }) => {
            onFiles([...(currentTarget.files ?? [])]);
            // Otherwise, choosing the same file again would not count as a change.
            currentTarget.value = '';
          }}
        />
      </label>
      <p class="hint">{t(multiple ? 'files.hint' : 'files.hintOne')}</p>
    </div>
  );
}
