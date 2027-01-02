import type { ComponentChildren } from 'preact';
import { DropOrSheet, type Place } from '../../parts/index.ts';
import { useMedia } from '../../media.ts';
import { useLanguage } from '../../text.tsx';
import type { Says } from '../contract.ts';
import { TOOLS } from './tools.ts';

interface Props {
  readonly says: Says;
  readonly by: Place;
  readonly hasForm: boolean;
  readonly isWide: boolean;
  readonly onClose: () => void;
}

/** "Help": the keys, and what the editor cannot do. */
export function HelpPanel({ says, by, hasForm, isWide, onClose }: Props) {
  const { t } = useLanguage();
  const isTouch = useMedia('(pointer: coarse)');
  const letters = Object.values(TOOLS).flatMap(({ key, label }) =>
    key === undefined ? [] : [{ keys: key.toUpperCase(), text: says(label) }],
  );
  const keys = [
    ...letters,
    { keys: 'Esc', text: says('drawSelect') },
    { keys: 'Delete', text: says('keyDelete') },
    { keys: 'Ctrl+D', text: says('keyDuplicate') },
    { keys: 'Ctrl+S', text: says('saveShort') },
    { keys: 'Ctrl+Z', text: t('pages.undo') },
    { keys: 'Ctrl+F', text: says('readerSearch') },
  ];
  return (
    <DropOrSheet
      title={t('stage.help')}
      {...{ by, onClose }}
      align="end"
      closeLabel={t('viewer.close')}
    >
      <div class="editor-help" data-help-text="">
        <Part title={says('helpCant')}>
          <ul>
            {['only', 'helpHides', 'helpPrint'].map((name) => (
              <li key={name}>{says(name)}</li>
            ))}
          </ul>
        </Part>
        {isTouch && <p>{says('helpFingers')}</p>}
        {/* A phone with a keyboard is rare, and a small window on a computer is not. So they are always there. */}
        <Part title={says('helpKeys')}>
          <dl class="editor-keys">
            {keys.map(({ keys: shown, text }) => (
              <div key={shown}>
                <dt>
                  <kbd>{shown}</kbd>
                </dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <p>
            {t('stage.place')} {t('stage.keys')}
          </p>
          <p>{says('markKeys')}</p>
          <p>{says('readerHelp')}</p>
          {hasForm && <p>{says('formKeys')}</p>}
          {isWide && <p>{says('lineKeys')}</p>}
        </Part>
      </div>
    </DropOrSheet>
  );
}

function Part({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ComponentChildren;
}) {
  return (
    <section>
      <h3>{title}</h3>
      {children}
    </section>
  );
}
