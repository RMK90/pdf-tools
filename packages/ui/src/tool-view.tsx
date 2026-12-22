import { isolate, type Locale } from '@pdf-tools/i18n';
import type { FrameTool, ToolRunner } from '@pdf-tools/tools';
import { render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FileList } from './file-list.tsx';
import { FilePicker } from './file-picker.tsx';
import { formatBytes } from './format.ts';
import { Result, Working } from './job.tsx';
import type { JobState, Notice, OptionValues, ToolModel, ToolState } from './model.ts';
import { defaultsOf, OptionsPanel } from './options-panel.tsx';
import { PageGrid } from './page-grid.tsx';
import { partStarts } from './split.ts';
import type { PageChoice, PageNotice, PagesState } from './pages.ts';
import { LanguageProvider, Parts, useLanguage } from './text.tsx';

export interface ToolViewProps {
  readonly tool: Pick<FrameTool, 'accepts' | 'multiFile' | 'run' | 'fields' | 'text'>;
  readonly model: ToolModel;
  readonly locale: Locale;
  /** Above this, nothing is accepted. For all files together. */
  readonly maxBytes: number;
  /** Above this, the work may fail on this device, so people are told before they start. */
  readonly comfortable: { readonly bytes: number; readonly pages: number };
  /** The options an exact-need page starts with, such as a target size. */
  readonly preset?: OptionValues | undefined;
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

function ToolView({ tool, model, locale, maxBytes, comfortable, preset }: ToolViewProps) {
  const [state, setState] = useState(model.state);
  useEffect(() => model.subscribe(setState), [model]);
  // Kept here, so that the choices survive a look at the result.
  const [options, setOptions] = useState(() => ({ ...defaultsOf(tool.fields), ...preset }));
  // Always the same function, so that listeners on the page are set up once.
  const [addFiles] = useState(() => (files: readonly File[]) => {
    model.add(files);
  });
  const root = useRef<HTMLDivElement>(null);
  useFocusAfterJob(root, state);

  const { files, job, notice, pages } = state;
  const grid = tool.run.pages;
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
          onAsPictures={() => {
            void model.start({ ...options, rasterise: true });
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
          {grid !== undefined && pages !== undefined && files[0] !== undefined && (
            <PageGrid
              pages={pages}
              setup={grid}
              images={model.pageImages}
              name={isolate(files[0].file.name)}
              canChoose={canChoose(tool.run, options)}
              partStarts={splitStarts(tool.run, options, pages)}
              onEdit={(edit) => {
                model.editPages(edit);
              }}
            />
          )}
          <OptionsPanel
            fields={tool.fields}
            labels={labels.options}
            values={options}
            onChange={setOptions}
          />
          <Start
            state={state}
            minFiles={tool.run.minFiles}
            pageProblem={pageProblem(tool.run, pages, options)}
            comfortable={comfortable}
            text={labels.start}
            onStart={() => void model.start(options)}
          />
        </>
      )}
      <Problem job={job} />
      <Announcement
        notice={notice}
        maxBytes={maxBytes}
        multiple={tool.multiFile}
        choice={grid?.choice}
      />
    </div>
  );
}

interface StartProps {
  readonly state: ToolState;
  readonly minFiles: number;
  /** Why the pages as they are cannot be worked on yet. */
  readonly pageProblem: PageProblem | undefined;
  readonly comfortable: ToolViewProps['comfortable'];
  readonly text: string;
  readonly onStart: () => void;
}

function Start({
  state: { files },
  minFiles,
  pageProblem: problem,
  comfortable,
  text,
  onStart,
}: StartProps) {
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
        disabled={missing > 0 || !isReady || problem !== undefined}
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
      {missing <= 0 && !hasProblem && problem !== undefined && <p class="hint">{t(problem)}</p>}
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
interface AnnouncementProps {
  readonly notice: Notice | undefined;
  readonly maxBytes: number;
  readonly multiple: boolean;
  readonly choice: PageChoice | undefined;
}

function Announcement({ notice, maxBytes, multiple, choice }: AnnouncementProps) {
  // Everyone can see that a file moved. Why something did not happen has to be said.
  const isVisible =
    notice?.type === 'too-large' ||
    notice?.type === 'cancelled' ||
    (notice?.type === 'added' && notice.wrongType !== undefined);
  return (
    <p role="status" class={isVisible ? 'notice' : 'visually-hidden'}>
      {notice !== undefined && (
        <NoticeText notice={notice} maxBytes={maxBytes} multiple={multiple} choice={choice} />
      )}
    </p>
  );
}

function NoticeText({
  notice,
  maxBytes,
  multiple,
  choice,
}: AnnouncementProps & { notice: Notice }) {
  const { locale, t, parts } = useLanguage();
  switch (notice.type) {
    case 'pages':
      return <PageNoticeText change={notice.change} isRemoval={choice === 'remove'} />;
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
      return (
        <Parts
          of={parts(multiple ? 'files.tooLarge' : 'files.tooLargeOne', {
            limit: formatBytes(locale, maxBytes),
          })}
        />
      );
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

function PageNoticeText({ change, isRemoval }: { change: PageNotice; isRemoval: boolean }) {
  const { t } = useLanguage();
  switch (change.type) {
    case 'chosen': {
      const { page, isChosen } = change;
      if (isRemoval) return <>{t(isChosen ? 'pages.marked' : 'pages.unmarked', { page })}</>;
      const count = t('pages.chosenCount', { count: change.count });
      return <>{`${t(isChosen ? 'pages.chosen' : 'pages.unchosen', { page })} ${count}`}</>;
    }
    case 'chosen-many':
      return (
        <>{t(isRemoval ? 'pages.markedCount' : 'pages.chosenCount', { count: change.count })}</>
      );
    case 'rotated':
      return <>{t('pages.rotated', { page: change.page, degrees: change.rotation })}</>;
    case 'rotated-many':
      return <>{t('pages.rotatedMany', { count: change.count })}</>;
    case 'moved': {
      const { page, position, total } = change;
      return <>{t('pages.moved', { page, position, total })}</>;
    }
    case 'moved-many':
      return <>{t('pages.movedMany', { count: change.count, position: change.position })}</>;
  }
}

type PageProblem =
  | 'pages.noBookmarks'
  | 'pages.typeRanges'
  | 'pages.chooseSome'
  | 'pages.markSome'
  | 'pages.keepOne';

/** Splitting every few pages, at bookmarks or into single pages takes no choice of pages. */
function canChoose(run: ToolRunner, options: OptionValues): boolean {
  return run.operation !== 'split' || options['mode'] === 'ranges';
}

function splitStarts(run: ToolRunner, options: OptionValues, pages: PagesState) {
  if (run.operation !== 'split') return undefined;
  const { mode, every } = options;
  if (mode !== 'every' && mode !== 'bookmarks') return undefined;
  return partStarts({ mode, every: Number(every) }, pages.items.length, pages.chapters);
}

function pageProblem(
  run: ToolRunner,
  pages: PagesState | undefined,
  options: OptionValues,
): PageProblem | undefined {
  if (run.pages === undefined || pages === undefined) return undefined;
  const chosen = pages.selected.size;
  if (run.operation === 'split') {
    if (options['mode'] === 'bookmarks' && pages.chapters.every((page) => page === 0)) {
      return 'pages.noBookmarks';
    }
    const isUnread = pages.rangeError !== undefined || pages.rangeText.trim() === '';
    return options['mode'] === 'ranges' && isUnread ? 'pages.typeRanges' : undefined;
  }
  switch (run.pages.choice) {
    case 'keep':
      return chosen === 0 ? 'pages.chooseSome' : undefined;
    case 'remove':
      if (chosen === 0) return 'pages.markSome';
      return chosen === pages.items.length ? 'pages.keepOne' : undefined;
    case 'act':
      return undefined;
  }
}
