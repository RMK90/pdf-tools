import { formatMessage, type Locale, type OpenWords } from '@pdf-tools/i18n/words';
import type { ToolIcon as Drawing } from '@pdf-tools/tools';
import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { formatBytes } from '../format.ts';
import { Icon, ToolIcon } from '../icon.tsx';
import { LanguageProvider, useLanguage } from '../text.tsx';
import { useLentDrop } from './lent-drop.ts';

/** A tool as the card shows it. */
export interface OpenTool {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly icon: Drawing;
  readonly group: string;
}

/** Why a file goes nowhere. */
export type OpenProblem = 'empty' | 'folder' | 'tooLarge' | 'notLoaded';

export type OpenFound =
  | {
      readonly type: 'choices';
      readonly says: readonly SaidOfFiles[];
      readonly tools: readonly string[];
      /** Those of them that load a language first, and so open without the file. */
      readonly again: readonly string[];
    }
  | { readonly type: 'problem'; readonly problem: OpenProblem }
  /** It goes on by itself, in a tool. */
  | { readonly type: 'gone' };

/** One line above the choices. */
export type SaidOfFiles = 'scan' | 'image' | 'archive' | 'unknown' | 'mixed' | 'damaged';

export interface OpenFileProps {
  readonly locale: Locale;
  readonly title: string;
  readonly text: string;
  readonly words: OpenWords;
  readonly tools: readonly OpenTool[];
  readonly maxBytes: number;
  /** Somebody is about to use the card: what it needs can load. */
  readonly onIntent: () => void;
  readonly look: (files: readonly File[]) => Promise<OpenFound>;
  readonly open: (tool: string, files: readonly File[]) => void;
  /** Gives the window or the focus back to the page around the frame. */
  readonly release: () => void;
}

export function mountOpenFile(root: Element, props: OpenFileProps): void {
  render(
    <LanguageProvider locale={props.locale}>
      <OpenFile {...props} />
    </LanguageProvider>,
    root,
  );
}

export function unmountOpenFile(root: Element): void {
  render(null, root);
}

type State =
  | { readonly type: 'empty'; readonly problem?: OpenProblem }
  | { readonly type: 'looking' }
  | (Extract<OpenFound, { type: 'choices' }> & { readonly files: readonly File[] });

/**
 * The card "Open a file" of the home page. Its box has one height for every file and for none, since the page
 * around it may not learn what somebody opened (docs/tools/open-file.md).
 */
function OpenFile({ onIntent, look, open, release, words, maxBytes, ...card }: OpenFileProps) {
  const { t, locale } = useLanguage();
  const [state, setState] = useState<State>({ type: 'empty' });
  /** Only the files that came last count. */
  const turn = useRef(0);
  const last = useRef<readonly File[]>([]);

  const take = useMemo(
    () => (files: readonly File[], hasFolder: boolean) => {
      const own = ++turn.current;
      if (hasFolder) {
        setState({ type: 'empty', problem: 'folder' });
        return;
      }
      if (files.length === 0) return;
      last.current = files;
      setState({ type: 'looking' });
      void look(files).then((found) => {
        if (own !== turn.current || found.type === 'gone') return;
        setState(
          found.type === 'problem'
            ? { type: 'empty', problem: found.problem }
            : { ...found, files },
        );
      });
    },
    [look],
  );
  const isOver = useLentDrop(take, release);

  useEffect(() => {
    const intents = ['pointerover', 'pointerdown', 'keydown', 'dragenter', 'focusin'] as const;
    for (const type of intents) document.addEventListener(type, onIntent, { once: true });
    return () => {
      for (const type of intents) document.removeEventListener(type, onIntent);
    };
  }, [onIntent]);

  const say = (message: OpenWords[keyof OpenWords], values = {}) =>
    formatMessage(locale, message, values);
  const problem = state.type === 'empty' ? state.problem : undefined;
  const toolsOf = (ids: readonly string[]) =>
    ids.flatMap((id) => card.tools.find((tool) => tool.id === id) ?? []);

  if (isOver)
    return (
      <div class="open-zone" data-over>
        <span class="open-mark">
          <Icon name="down" />
        </span>
        <p class="open-drop">{say(words.drop)}</p>
      </div>
    );
  if (state.type === 'choices')
    return (
      <Choices
        says={state.says}
        files={state.files}
        words={words}
        offered={toolsOf(state.tools)}
        again={toolsOf(state.again).map(({ name }) => name)}
        onOpen={(id) => {
          open(id, state.files);
        }}
        onAnother={(files) => {
          take(files, false);
        }}
      />
    );
  return (
    <div class="open-zone" aria-busy={state.type === 'looking'}>
      <span class="open-mark">
        <EditorMark tools={card.tools} />
      </span>
      <h1>{card.title}</h1>
      {/* Read out when it changes. In the place of the text, so that nothing moves. */}
      <p role="status" class={problem === undefined ? 'open-text' : 'open-problem'}>
        {problem === undefined
          ? card.text
          : say(
              words[problem],
              problem === 'tooLarge' ? { limit: formatBytes(locale, maxBytes) } : {},
            )}
      </p>
      {state.type === 'looking' ? (
        <p class="open-looking" role="status">
          {t('files.opening')}
        </p>
      ) : (
        <div class="open-buttons">
          {problem === 'notLoaded' && (
            <button
              type="button"
              class="button"
              onClick={() => {
                take(last.current, false);
              }}
            >
              {t('tool.retry')}
            </button>
          )}
          <Chooser
            label={t('files.chooseOne')}
            isMain
            onFiles={(files) => {
              take(files, false);
            }}
          />
        </div>
      )}
      <p class="open-hint">{t('files.hintOne')}</p>
    </div>
  );
}

const EditorMark = ({ tools }: { tools: readonly OpenTool[] }) => {
  const editor = tools.find(({ id }) => id === 'edit-pdf');
  return editor ? <ToolIcon of={editor.icon} /> : null;
};

/** Takes any file, also several. */
function Chooser(props: {
  readonly label: string;
  readonly isMain?: boolean;
  readonly onFiles: (files: readonly File[]) => void;
}) {
  return (
    <label class="button" data-kind={props.isMain === true ? 'main' : 'plain'}>
      {props.label}
      <input
        class="visually-hidden"
        type="file"
        multiple
        onChange={({ currentTarget }) => {
          props.onFiles([...(currentTarget.files ?? [])]);
          // Otherwise, choosing the same file again would not count as a change.
          currentTarget.value = '';
        }}
      />
    </label>
  );
}

function Choices(props: {
  readonly says: readonly SaidOfFiles[];
  /** The best first. */
  readonly offered: readonly OpenTool[];
  /** The names of those that open without the file. */
  readonly again: readonly string[];
  readonly words: OpenWords;
  readonly files: readonly File[];
  readonly onOpen: (id: string) => void;
  readonly onAnother: (files: readonly File[]) => void;
}) {
  const { locale } = useLanguage();
  const { words, files, says } = props;
  const [first, ...others] = props.offered;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), [files]);
  const [file] = files;
  const bytes = files.reduce((sum, { size }) => sum + size, 0);
  const named = says.filter((one) => one === 'scan' || one === 'image' || one === 'archive');
  const sentences = says.filter((one) => !named.includes(one as (typeof named)[number]));
  const kinds = named.map((one) => `${formatMessage(locale, words[one])} · `).join('');
  return (
    <section
      class="open-choices"
      aria-labelledby="open-question"
      data-again={props.again.length > 0 ? '' : undefined}
    >
      <header>
        <p class="open-file">
          <strong>
            {files.length === 1 ? (
              <bdi>{file?.name}</bdi>
            ) : (
              formatMessage(locale, words.files, { count: files.length })
            )}
          </strong>
          <span>
            {kinds}
            <bdi class="open-size">{formatBytes(locale, bytes)}</bdi>
          </span>
        </p>
        <Chooser label={formatMessage(locale, words.another)} onFiles={props.onAnother} />
      </header>
      {sentences.length > 0 && (
        <p class="open-sentence">
          {sentences.map((one) => formatMessage(locale, words[one])).join(' ')}
        </p>
      )}
      {props.again.length > 0 && (
        <p class="open-sentence">
          {formatMessage(locale, words.again, {
            tools: new Intl.ListFormat(locale).format(props.again),
          })}
        </p>
      )}
      <h1 id="open-question">{formatMessage(locale, words.question)}</h1>
      <ul>
        {first && (
          <li class="open-first">
            <button
              type="button"
              ref={button}
              onClick={() => {
                props.onOpen(first.id);
              }}
            >
              <span class="open-icon">
                <ToolIcon of={first.icon} />
              </span>
              <span>
                <strong>{first.name}</strong>
                <small>{first.summary}</small>
              </span>
            </button>
          </li>
        )}
        {others.map((tool) => (
          <li key={tool.id} data-group={tool.group}>
            <button
              type="button"
              onClick={() => {
                props.onOpen(tool.id);
              }}
            >
              <span class="open-icon">
                <ToolIcon of={tool.icon} />
              </span>
              <strong>{tool.name}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
