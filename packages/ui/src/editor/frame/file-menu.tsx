import { isolate } from '@pdf-tools/i18n/words';
import { useRef, useState } from 'preact/hooks';
import type { FileEntry } from '../../model.ts';
import { Button, DropOrSheet, Field, IconButton, Menu } from '../../parts/index.ts';
import { PartIcon } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import type { Says } from '../contract.ts';

interface Props {
  readonly says: Says;
  /** Without its ending. */
  readonly name: string;
  readonly state: FileEntry['state']['type'];
  /** Undefined while there is nothing to save, such as for a file that asks for its password. */
  readonly onRename: ((name: string) => void) | undefined;
  readonly onOther: () => void;
  readonly onClose: () => void;
}

/** The name of the file, and behind it what can be done with the file itself. */
export function FileMenu({ says, name, state, onRename, onOther, onClose }: Props) {
  const { t } = useLanguage();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState<'menu' | 'name'>();
  const [typed, setTyped] = useState(name);
  const close = () => {
    setOpen(undefined);
  };
  const rename = () => {
    onRename?.(typed);
    close();
  };
  return (
    <>
      <button
        ref={button}
        type="button"
        class="part-text-button file-name"
        data-file={state}
        aria-label={says('fileMenu', { name: isolate(name) })}
        aria-haspopup="menu"
        aria-expanded={open === 'menu'}
        onClick={() => {
          setOpen(open === undefined ? 'menu' : undefined);
        }}
      >
        <bdi>{name}</bdi>
        <PartIcon name="open" />
      </button>
      {open === 'menu' && (
        <Menu
          label={says('fileMenu', { name: isolate(name) })}
          by={button}
          onClose={close}
          items={[
            ...(onRename === undefined
              ? []
              : [
                  {
                    ...{ id: 'rename', label: says('fileRename'), icon: 'edit' as const },
                    onSelect: () => {
                      setTyped(name);
                      setOpen('name');
                    },
                  },
                ]),
            { id: 'other', label: says('fileOther'), icon: 'folder', onSelect: onOther },
            {
              ...{ id: 'close', label: says('fileClose'), icon: 'close' as const },
              ...{ startsGroup: true, onSelect: onClose },
            },
          ]}
        />
      )}
      {open === 'name' && (
        <DropOrSheet
          title={says('fileRename')}
          by={button}
          closeLabel={t('viewer.close')}
          onClose={close}
          foot={
            <Button kind="primary" isWide isLarge data-action="rename" onPress={rename}>
              {says('lineDone')}
            </Button>
          }
        >
          <Field
            label={says('fileNewName')}
            value={typed}
            maxLength={150}
            data-option="name"
            onInput={setTyped}
            onEnter={rename}
          />
        </DropOrSheet>
      )}
    </>
  );
}

/** What a file can be called everywhere, and never nothing. */
export const usableName = (typed: string, before: string): string => {
  const name = typed
    .replace(/\.pdf$/i, '')
    // Windows allows none of these.
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+|[. ]+$/g, '');
  return name === '' ? before : name;
};

/** The four squares of `apps/web/src/lib/mark.ts`, where each begins. */
const MARK = [
  [0, 0],
  [15, 0],
  [0, 15],
  [15, 15],
] as const;

/** The mark of the site, which leads home. */
export function HomeButton({
  says,
  onPress,
}: {
  readonly says: Says;
  readonly onPress: () => void;
}) {
  return (
    <button
      type="button"
      class="part-icon-button editor-home"
      data-action="home"
      aria-label={says('home')}
      title={says('home')}
      onClick={onPress}
    >
      <svg aria-hidden="true" viewBox="0 0 27 27" class="editor-mark">
        {MARK.map(([x, y], at) => (
          <rect
            key={at}
            {...{ x, y }}
            width={12}
            height={12}
            rx={3}
            fill={`var(--mark-${String(at)})`}
          />
        ))}
      </svg>
    </button>
  );
}

/** At the start of the top bar of a phone. */
export function BackButton({
  says,
  onPress,
}: {
  readonly says: Says;
  readonly onPress: () => void;
}) {
  return (
    <IconButton icon="earlier" label={says('fileClose')} data-action="close" onPress={onPress} />
  );
}
