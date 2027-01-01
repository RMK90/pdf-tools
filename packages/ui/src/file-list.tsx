import { isolate } from '@pdf-tools/i18n/words';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { formatBytes, formatPixels } from './format.ts';
import { Icon } from './icon.tsx';
import type { FileEntry, ToolErrorCode } from './model.ts';
import { PasswordPrompt } from './password-prompt.tsx';
import { Picture } from './picture.tsx';
import { Parts, useLanguage } from './text.tsx';
import { useReorder } from './use-reorder.ts';

interface Props {
  readonly files: readonly FileEntry[];
  readonly canReorder: boolean;
  readonly onMove: (from: number, to: number) => void;
  readonly onRemove: (key: string) => void;
  /** Without it, the password is asked for elsewhere. */
  readonly onUnlock?: ((key: string, password: string) => void) | undefined;
  /** Opens the closer look at a file. */
  readonly onLook: (index: number) => void;
  /** The first and last number of each file, for the tool that numbers them. */
  readonly numbers?: readonly (readonly [first: string, last: string] | undefined)[];
  /** How many pages the only file has now, in a tool that adds and deletes some. */
  readonly pagesNow?: number | undefined;
  /** In place of the usual sentence about a code, for a tool that has a better one. */
  readonly errorOf?: ErrorOf | undefined;
}

type ErrorOf = (code: ToolErrorCode) => string | undefined;

export function FileList({
  files,
  canReorder,
  onMove,
  onRemove,
  onUnlock,
  onLook,
  numbers,
  pagesNow,
  errorOf,
}: Props) {
  const { t } = useLanguage();
  const { list, rowProps } = useReorder(onMove);
  /** What to focus after the next change, since rows that move or go lose the focus. */
  const nextFocus = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (nextFocus.current !== undefined) {
      list.current?.querySelector<HTMLElement>(nextFocus.current)?.focus();
    }
    nextFocus.current = undefined;
  });

  const step = (index: number, by: 1 | -1) => {
    const key = files[index]?.key;
    if (key === undefined || files[index + by] === undefined) return;
    nextFocus.current = `[data-key="${key}"] [data-by="${String(by)}"]`;
    onMove(index, index + by);
  };
  const remove = (index: number) => {
    const neighbour = files[index + 1] ?? files[index - 1];
    if (neighbour !== undefined) nextFocus.current = `[data-key="${neighbour.key}"] [data-remove]`;
    const key = files[index]?.key;
    if (key !== undefined) onRemove(key);
  };

  return (
    <ol class="files" ref={list} aria-label={t('files.list')}>
      {files.map((entry, index) => {
        const { key, file, state } = entry;
        const name = isolate(file.name);
        const mover = (by: 1 | -1, isAtEnd: boolean) => (
          <button
            type="button"
            class="icon-button"
            data-by={by}
            aria-label={t(by < 0 ? 'files.moveUp' : 'files.moveDown', { name })}
            aria-disabled={isAtEnd}
            onClick={() => {
              step(index, by);
            }}
          >
            <Icon name={by < 0 ? 'up' : 'down'} />
          </button>
        );
        return (
          <li
            key={key}
            class="file"
            data-key={key}
            data-file={state.type}
            {...(canReorder ? rowProps(index) : {})}
          >
            {canReorder && (
              <span class="handle" data-handle="" aria-hidden="true">
                <Icon name="handle" />
              </span>
            )}
            {state.type === 'ready' && state.thumbnail ? (
              <button
                type="button"
                class="preview"
                aria-label={t('files.look', { name })}
                onClick={() => {
                  onLook(index);
                }}
              >
                <Picture of={state.thumbnail} />
              </button>
            ) : (
              <span class="preview" aria-hidden="true" />
            )}
            <div class="file-text">
              <p class="file-name">
                <bdi data-name="">{file.name}</bdi>
              </p>
              <Details entry={entry} pagesNow={pagesNow} errorOf={errorOf} />
              {numbers?.[index] !== undefined && <Numbers of={numbers[index]} />}
            </div>
            <div class="file-actions">
              {canReorder && mover(-1, index === 0)}
              {canReorder && mover(1, index === files.length - 1)}
              <button
                type="button"
                class="icon-button"
                data-remove=""
                aria-label={t('files.remove', { name })}
                onClick={() => {
                  remove(index);
                }}
              >
                <Icon name="remove" />
              </button>
            </div>
            {state.type === 'locked' && onUnlock !== undefined && (
              <PasswordPrompt
                name={file.name}
                state={state}
                onSubmit={(password) => {
                  onUnlock(key, password);
                }}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Numbers({ of: [first, last] }: { of: readonly [string, string] }) {
  const { t } = useLanguage();
  return (
    <p class="file-numbers" data-numbers="">
      {first === last ? (
        <bdi>{first}</bdi>
      ) : (
        t('bates.range', { first: isolate(first), last: isolate(last) })
      )}
    </p>
  );
}

/** Its size and its pages, or why it cannot be used. */
export function Details({
  entry: { file, state },
  pagesNow,
  errorOf,
}: {
  entry: FileEntry;
  pagesNow?: number | undefined;
  errorOf?: ErrorOf | undefined;
}) {
  const { locale, t, parts } = useLanguage();
  // What the tool itself did not get is said once, for all files (see "Problem").
  if (state.type === 'failed' && state.code !== 'not-loaded')
    return <p class="problem">{errorOf?.(state.code) ?? t(`error.${state.code}`)}</p>;
  return (
    <p class="hint">
      <bdi>{formatBytes(locale, file.size)}</bdi>
      {state.type === 'opening' && <span>{t('files.opening')}</span>}
      {/* A damaged file may have no page that can be found. */}
      {state.type === 'ready' && state.pages > 0 && (
        <span>
          <Parts
            of={
              state.pixels === undefined
                ? parts('files.pages', { count: pagesNow ?? state.pages })
                : parts('picture.pixels', { size: formatPixels(state.pixels) })
            }
          />
        </span>
      )}
    </p>
  );
}
