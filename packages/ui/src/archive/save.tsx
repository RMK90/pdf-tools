import { useState } from 'preact/hooks';
import type { ArchiveResultProps } from '../archive-mode.ts';
import type { Says } from './index.tsx';

/** Long enough for a browser to take one download before the next. */
const BETWEEN = 200;

/** Saves each file by itself, one download after another. */
export function Save({ says, job: { parts = [] } }: { readonly says: Says } & ArchiveResultProps) {
  const [isSaving, setIsSaving] = useState(false);
  const saveAll = async () => {
    setIsSaving(true);
    for (const { url, name } of parts) {
      Object.assign(document.createElement('a'), { href: url, download: name }).click();
      await new Promise((resolve) => setTimeout(resolve, BETWEEN));
    }
    setIsSaving(false);
  };
  const [first] = parts;
  const text = says('saveAll', { count: parts.length });
  if (parts.length === 1 && first !== undefined) {
    return (
      <a class="button" data-kind="main" href={first.url} download={first.name}>
        {text}
      </a>
    );
  }
  return (
    <>
      <button
        type="button"
        class="button"
        data-kind="main"
        data-save-all=""
        disabled={isSaving}
        onClick={() => void saveAll()}
      >
        {text}
      </button>
      <p class="hint">{says('mayAsk')}</p>
    </>
  );
}
