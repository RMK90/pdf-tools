import { useId, useRef } from 'preact/hooks';
import { useDroppedFiles } from './file-drop.ts';
import { Details } from './file-list.tsx';
import { PageView } from './file-view.tsx';
import { Icon } from './icon.tsx';
import type { FileEntry, ToolModel } from './model.ts';
import { PasswordPrompt } from './password-prompt.tsx';
import { useLanguage } from './text.tsx';
import { isolate } from '@pdf-tools/i18n/words';

export type Version = 'older' | 'newer';
const versions = ['older', 'newer'] as const;

interface Props {
  readonly model: ToolModel;
  readonly files: readonly FileEntry[];
  readonly accepts: readonly string[];
  /** The only file there is stands in the second place. */
  readonly isOnlyNewer: boolean;
  readonly onOnlyNewer: (isOnlyNewer: boolean) => void;
  readonly onLook: (index: number) => void;
}

/** Which file has which place. The list of files is in the order of the places. */
export function placesOf(files: readonly FileEntry[], isOnlyNewer: boolean) {
  const [first, second] = files;
  if (second !== undefined) return { older: first, newer: second };
  return isOnlyNewer ? { older: undefined, newer: first } : { older: first, newer: undefined };
}

/** Two places for two versions, each with its own button, and with its first page once it has one. */
export function CompareFiles({ model, files, accepts, isOnlyNewer, onOnlyNewer, onLook }: Props) {
  const { t } = useLanguage();
  const id = useId();
  const places = placesOf(files, isOnlyNewer);

  const take = (chosen: readonly File[], wanted?: Version) => {
    if (chosen.length === 0) return;
    if (chosen.length > 1) {
      for (const { key } of files) model.remove(key);
      onOnlyNewer(false);
      model.add(chosen.slice(0, 2));
      return;
    }
    const version = wanted ?? (places.older === undefined ? 'older' : 'newer');
    const other = places[version === 'older' ? 'newer' : 'older'];
    const before = model.state.files.length;
    model.add(chosen);
    // A file that is refused takes nobody's place.
    if (model.state.files.length === before) return;
    const replaced = places[version];
    if (replaced !== undefined) model.remove(replaced.key);
    if (other === undefined) onOnlyNewer(version === 'newer');
    else if (version === 'older') model.move(1, 0);
  };
  const latest = useRef(take);
  latest.current = take;
  const drop = useRef((chosen: readonly File[], over: Element | undefined) => {
    const version = over?.closest<HTMLElement>('[data-place]')?.dataset['place'];
    latest.current(
      chosen,
      versions.find((one) => one === version),
    );
  });
  const isOver = useDroppedFiles(drop.current);

  const remove = (version: Version) => {
    const entry = places[version];
    if (entry === undefined) return;
    model.remove(entry.key);
    onOnlyNewer(version === 'older');
  };
  const swap = () => {
    if (files.length === 1) onOnlyNewer(!isOnlyNewer);
    else model.move(0, 1);
  };

  const place = (version: Version) => {
    const entry = places[version];
    const title = `${id}-${version}`;
    return (
      <section
        key={version}
        class="compare-place"
        data-place={version}
        data-file={entry?.state.type}
        aria-labelledby={title}
      >
        <div class="compare-place-top">
          <h2 id={title}>{t(`compare.${version}`)}</h2>
          {entry !== undefined && (
            <button
              type="button"
              class="icon-button"
              data-remove=""
              aria-label={t('files.remove', { name: isolate(entry.file.name) })}
              onClick={() => {
                remove(version);
              }}
            >
              <Icon name="remove" />
            </button>
          )}
        </div>
        {entry !== undefined && (
          <div class="compare-place-file">
            <p class="file-name">
              <bdi data-name="">{entry.file.name}</bdi>
            </p>
            <Details entry={entry} />
          </div>
        )}
        <label class="button" data-kind={entry === undefined ? 'main' : 'plain'}>
          {t(entry === undefined ? 'files.chooseOne' : 'files.change')}
          <input
            class="visually-hidden"
            type="file"
            accept={accepts.join()}
            // Both at once, while there is none.
            multiple={files.length === 0}
            aria-describedby={title}
            onChange={({ currentTarget }) => {
              take([...(currentTarget.files ?? [])], version);
              // Otherwise, choosing the same file again would not count as a change.
              currentTarget.value = '';
            }}
          />
        </label>
        {entry?.state.type === 'locked' && (
          <PasswordPrompt
            name={entry.file.name}
            state={entry.state}
            onSubmit={(password) => void model.unlock(entry.key, password)}
          />
        )}
        {entry?.state.type === 'ready' && (
          <PageView
            key={`${entry.key} ${String(files.indexOf(entry))}`}
            leaf={{ index: files.indexOf(entry), page: 0 }}
            model={model}
            bar={undefined}
            onLook={() => {
              onLook(files.indexOf(entry));
            }}
          />
        )}
      </section>
    );
  };
  return (
    <div class="compare-files" data-over={isOver} data-empty={files.length === 0 || undefined}>
      {versions.map(place)}
      {files.length === 0 ? (
        <p class="hint">{t('files.hint')}</p>
      ) : (
        <button type="button" class="button" data-kind="plain" data-swap="" onClick={swap}>
          <Icon name="swap" />
          {t('compare.swap')}
        </button>
      )}
      {files.length === 0 && <p class="picker-promise">{t('files.promise')}</p>}
    </div>
  );
}
