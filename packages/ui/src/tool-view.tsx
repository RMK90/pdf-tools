import type { Locale } from '@pdf-tools/i18n';
import type { FrameTool } from '@pdf-tools/tools';
import { render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FileList } from './file-list.tsx';
import { FilePicker } from './file-picker.tsx';
import { formatBytes } from './format.ts';
import { Result, Working } from './job.tsx';
import type { JobState, Notice, ToolModel, ToolState } from './model.ts';
import { defaultsOf, OptionsPanel } from './options-panel.tsx';
import { LanguageProvider, Parts, useLanguage } from './text.tsx';

export interface ToolViewProps {
  readonly tool: Pick<FrameTool, 'accepts' | 'multiFile' | 'run' | 'fields' | 'text'>;
  readonly model: ToolModel;
  readonly locale: Locale;
  /** Above this, nothing is accepted. For all files together. */
  readonly maxBytes: number;
  /** Above this, the work may fail on this device, so people are told before they start. */
  readonly comfortable: { readonly bytes: number; readonly pages: number };
}

/** Shows any tool that takes files and makes one, from its registry entry (SPECS.md 5.2). */
export function mountTool(root: Element, props: ToolViewProps): void {
  render(
    <LanguageProvider locale={props.locale}>
      <ToolView {...props} />
    </LanguageProvider>,
    root,
  );
}

function ToolView({ tool, model, locale, maxBytes, comfortable }: ToolViewProps) {
  const [state, setState] = useState(model.state);
  useEffect(() => model.subscribe(setState), [model]);
  // Kept here, so that the choices survive a look at the result.
  const [options, setOptions] = useState(() => defaultsOf(tool.fields));
  // Always the same function, so that listeners on the page are set up once.
  const [addFiles] = useState(() => (files: readonly File[]) => {
    model.add(files);
  });
  const root = useRef<HTMLDivElement>(null);
  useFocusAfterJob(root, state);

  const { files, job, notice } = state;
  const labels = tool.text[locale]?.labels;
  if (labels === undefined) throw new Error(`The tool has no text for "${locale}"`);

  return (
    <div class="tool" ref={root}>
      {job.type === 'working' && (
        <Working
          job={job}
          labels={labels}
          onCancel={() => {
            model.cancel();
          }}
        />
      )}
      {job.type === 'done' && (
        <Result
          job={job}
          labels={labels}
          onChange={() => {
            model.edit();
          }}
          onRestart={() => {
            model.restart();
          }}
        />
      )}
      {(job.type === 'idle' || job.type === 'failed') && (
        <FilePicker
          accepts={tool.accepts}
          multiple={tool.multiFile}
          isCompact={files.length > 0}
          onFiles={addFiles}
        />
      )}
      {(job.type === 'idle' || job.type === 'failed') && files.length > 0 && (
        <>
          <FileList
            files={files}
            canReorder={tool.multiFile && files.length > 1}
            onMove={(from, to) => {
              model.move(from, to);
            }}
            onRemove={(key) => {
              model.remove(key);
            }}
            onUnlock={(key, password) => void model.unlock(key, password)}
          />
          <OptionsPanel
            fields={tool.fields}
            labels={labels.options}
            values={options}
            onChange={setOptions}
          />
          <Start
            state={state}
            minFiles={tool.run.minFiles}
            comfortable={comfortable}
            text={labels.start}
            onStart={() => void model.start(options)}
          />
        </>
      )}
      <Problem job={job} />
      <Announcement notice={notice} maxBytes={maxBytes} />
    </div>
  );
}

interface StartProps {
  readonly state: ToolState;
  readonly minFiles: number;
  readonly comfortable: ToolViewProps['comfortable'];
  readonly text: string;
  readonly onStart: () => void;
}

function Start({ state: { files }, minFiles, comfortable, text, onStart }: StartProps) {
  const { t, parts } = useLanguage();
  const missing = minFiles - files.length;
  const hasProblem = files.some(({ state }) => state.type === 'failed' || state.type === 'locked');
  const isReady = files.every(({ state }) => state.type === 'ready');

  const bytes = files.reduce((sum, { file }) => sum + file.size, 0);
  const pages = files.reduce(
    (sum, { state }) => sum + (state.type === 'ready' ? state.pages : 0),
    0,
  );
  const isHeavy = bytes > comfortable.bytes || pages > comfortable.pages;
  return (
    <div class="start">
      {isHeavy && <p class="warning">{t('files.heavy')}</p>}
      <button
        type="button"
        class="button"
        data-kind="main"
        data-action="start"
        disabled={missing > 0 || !isReady}
        onClick={onStart}
      >
        {text}
      </button>
      {missing > 0 && (
        <p class="hint">
          <Parts of={parts('files.needMore', { count: missing })} />
        </p>
      )}
      {missing <= 0 && hasProblem && <p class="hint">{t('files.fixFirst')}</p>}
    </div>
  );
}

function Problem({ job }: { job: JobState }) {
  const { t } = useLanguage();
  return (
    <div role="alert">
      {job.type === 'failed' && <p class="problem">{t(`error.${job.code}`)}</p>}
    </div>
  );
}

/** Always present, because screen readers only follow a region that was there before its text. */
function Announcement({ notice, maxBytes }: { notice: Notice | undefined; maxBytes: number }) {
  // Everyone can see that a file moved. Why something did not happen has to be said.
  const isVisible =
    notice?.type === 'too-large' ||
    notice?.type === 'cancelled' ||
    (notice?.type === 'added' && notice.wrongType !== undefined);
  return (
    <p role="status" class={isVisible ? 'notice' : 'visually-hidden'}>
      {notice !== undefined && <NoticeText notice={notice} maxBytes={maxBytes} />}
    </p>
  );
}

function NoticeText({ notice, maxBytes }: { notice: Notice; maxBytes: number }) {
  const { locale, t, parts } = useLanguage();
  switch (notice.type) {
    case 'added': {
      const { count, wrongType } = notice;
      return (
        <>
          {count > 0 && <Parts of={parts('files.added', { count })} />}
          {count > 0 && wrongType !== undefined && ' '}
          {wrongType !== undefined && <Parts of={parts('files.wrongType', { count: wrongType })} />}
        </>
      );
    }
    case 'too-large':
      return <Parts of={parts('files.tooLarge', { limit: formatBytes(locale, maxBytes) })} />;
    case 'moved': {
      const { name, position, total } = notice;
      return <Parts of={parts('files.moved', { name, position, total })} />;
    }
    case 'removed':
      return <Parts of={parts('files.removed', { name: notice.name })} />;
    case 'unlocked':
      return <Parts of={parts('files.unlocked', { name: notice.name })} />;
    case 'cancelled':
      return <>{t('progress.cancelled')}</>;
  }
}

/** Puts the focus where people can go on, when what they had focused is gone. */
function useFocusAfterJob(root: { current: HTMLElement | null }, { files, job }: ToolState): void {
  const isBusy = job.type === 'working' || job.type === 'done';
  const before = useRef({ isBusy, count: files.length });
  useLayoutEffect(() => {
    const { isBusy: wasBusy, count } = before.current;
    before.current = { isBusy, count: files.length };
    const wasEmptied = files.length === 0 && count > 0;
    if (isBusy || !(wasBusy || wasEmptied)) return;
    const target = files.length === 0 ? 'input[type=file]' : '[data-action=start]';
    root.current?.querySelector<HTMLElement>(target)?.focus();
  });
}
