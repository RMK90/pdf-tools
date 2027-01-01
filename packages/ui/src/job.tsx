import { headingPieces, type ToolLabels } from '@pdf-tools/i18n/words';
import type { Elsewhere, Thing } from '@pdf-tools/pdf-core';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import type { FrameTool } from '@pdf-tools/tools';
import { formatBytes, formatSaving } from './format.ts';
import { ToolIcon } from './icon.tsx';
import { CompareView } from './compare-view.tsx';
import { CropReportView } from './crop-report.tsx';
import { InspectedReportView, InspectRefusal } from './inspect-tool.tsx';
import { LettersRefusal, LettersReportView } from './letters-tool.tsx';
import { BeforeAfter, MadeFile, MadeFiles } from './made.tsx';
import type { ArchiveDecision, ArchiveMode } from './archive-mode.ts';
import type { IdPhotoMode } from './id-photo-mode.ts';
import type { PhotoState } from './id-photo-plan.ts';
import type {
  AnswerReport,
  JobState,
  MadeExcel,
  MadeWord,
  RedactedReport,
  RepairReport,
  ScanReport,
  ToolModel,
} from './model.ts';
import type { PagesState } from './pages.ts';
import { PictureReportView } from './picture-report.tsx';
import { RedactRefusal, RedactReportView } from './redact-report.tsx';
import { RepairReportView } from './repair-report.tsx';
import type { EditorMode } from './editor-mode.ts';
import type { ExcelMode } from './excel-mode.ts';
import type { ScanMode } from './scan-mode.ts';
import { SizeReportView } from './size-report.tsx';
import { TextReportView } from './text-report.tsx';
import { Parts, useLanguage } from './text.tsx';
import type { WordScanMode } from './word-scan-mode.ts';
import { WordRefusal, WordResult, type Before } from './word-tool.tsx';
import { Workspace } from './workspace.tsx';

/** A heading that takes the focus when it appears, so that the change is noticed. */
function StepHeading({ id, text }: { id?: string; text: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);
  return (
    <h2 ref={heading} {...(id === undefined ? {} : { id })} tabIndex={-1} class="step">
      {headingPieces(text).map((piece) =>
        piece.isWhole ? <span class="whole">{piece.text}</span> : piece.text,
      )}
    </h2>
  );
}

interface WorkingProps {
  readonly job: Extract<JobState, { type: 'working' }>;
  readonly labels: ToolLabels;
  readonly scan: Pick<ScanMode, 'Pages' | 'stop'> | undefined;
  readonly onCancel: () => void;
  /** Ends the work and keeps the pages that are done. */
  readonly onStop: () => void;
}

export function Working({ job, labels, scan, onCancel, onStop }: WorkingProps) {
  const { t } = useLanguage();
  const id = useId();
  const { pages } = job;
  const keepsPages = scan !== undefined && pages !== undefined && pages.done > 0;
  return (
    <section class="job">
      <StepHeading id={id} text={labels.working} />
      <progress class="progress" aria-labelledby={id} value={job.share} max={1} />
      {scan !== undefined && pages !== undefined && <scan.Pages pages={pages} />}
      <button
        type="button"
        class="button"
        data-kind="plain"
        data-action={keepsPages ? 'stop' : 'cancel'}
        onClick={keepsPages ? onStop : onCancel}
      >
        {keepsPages ? scan.stop : t('progress.cancel')}
      </button>
    </section>
  );
}

type Report = Extract<JobState, { type: 'done' }>['report'];
const isRepair = (report: Report): report is RepairReport =>
  report !== undefined && 'type' in report && report.type === 'repair';

const isWord = (report: Report): report is MadeWord =>
  report !== undefined && 'type' in report && report.type === 'word';

const isExcel = (report: Report): report is MadeExcel =>
  report !== undefined && 'type' in report && report.type === 'excel';

const isRedact = (report: Report): report is RedactedReport =>
  report !== undefined && 'type' in report && report.type === 'redact';

const isScan = (report: Report): report is ScanReport =>
  report !== undefined && 'type' in report && report.type === 'scan';

interface AnswerProps {
  readonly model: ToolModel;
  readonly report: AnswerReport;
  readonly labels: ToolLabels;
  readonly scan: ScanMode | undefined;
  readonly wordScan: WordScanMode | undefined;
  readonly excel: ExcelMode | undefined;
  readonly editor: EditorMode | undefined;
  readonly before: Before;
  readonly onRows: () => void;
  /** Makes the copy that keeps some kinds. Undefined if that would remove nothing. */
  readonly onKeep: ((kinds: readonly Thing[]) => void) | undefined;
  readonly archive: ArchiveMode | undefined;
  /** How it goes on after a question. */
  readonly onDecide: (decision: ArchiveDecision) => void;
  readonly onChange: () => void;
  readonly onRestart: () => void;
}

/** What the work found out, when there is no file to hand over. */
export function Answer(props: AnswerProps) {
  const { model, report, labels, scan, wordScan, excel, archive, before, editor } = props;
  const { onRows, onDecide, onKeep, onChange, onRestart } = props;
  const { t } = useLanguage();
  const title = () => {
    if (report.type === 'repair') return t(`repair.title.${report.outcome}`);
    if (report.type === 'text') return t('text.title.none');
    if (report.type === 'redact') return t('redact.refused');
    if (report.type === 'inspect' || report.type === 'finish') return t('inspect.refused');
    // Without a file, whatever the reason. The sentence below says which.
    if (report.type === 'letters' || report.type === 'lines') return t('inspect.refused');
    if (report.type === 'word') return t('text.title.none');
    if (report.type === 'excel') return excel?.titleOf(report) ?? '';
    if (report.type === 'scan') return scan?.titleOf(report) ?? '';
    if (report.type === 'archive' || report.type === 'unpacked')
      return archive?.titleOf(report) ?? '';
    return report.total === 0
      ? t('compare.title.same')
      : t('compare.title.different', { count: report.total });
  };
  return (
    <section class="job" data-answer={report.type}>
      <StepHeading text={title()} />
      {report.type === 'repair' && <RepairReportView report={report} />}
      {report.type === 'text' && <TextReportView report={report} />}
      {report.type === 'redact' && <RedactRefusal reason={report.reason} />}
      {report.type === 'inspect' && (
        <InspectRefusal {...report} labels={labels.options} onKeep={onKeep} />
      )}
      {report.type === 'letters' && <LettersRefusal report={report} labels={labels} />}
      {report.type === 'word' && <WordRefusal {...{ report, labels, model }} scan={wordScan} />}
      {report.type === 'excel' && excel !== undefined && (
        <excel.Answer {...{ report, model, before, onRows }} />
      )}
      {(report.type === 'lines' || report.type === 'finish') && editor !== undefined && (
        <editor.Report report={report} onKeep={onKeep} />
      )}
      {report.type === 'compare' && <CompareView report={report} model={model} />}
      {report.type === 'scan' && scan !== undefined && <scan.Answer {...{ report, onRestart }} />}
      {(report.type === 'archive' || report.type === 'unpacked') && archive !== undefined && (
        <archive.Answer report={report} onDecide={onDecide} />
      )}
      <GoOn onChange={scan === undefined ? onChange : undefined} onRestart={onRestart} />
    </section>
  );
}

interface GoOnProps {
  /** Undefined for a tool that has nothing to change. */
  readonly onChange: (() => void) | undefined;
  readonly onRestart: () => void;
}

function GoOn({ onChange, onRestart }: GoOnProps) {
  const { t } = useLanguage();
  return (
    <div class="job-actions">
      {onChange && (
        <button type="button" class="button" data-kind="plain" onClick={onChange}>
          {t('result.change')}
        </button>
      )}
      <button type="button" class="button" data-kind="plain" onClick={onRestart}>
        {t('result.restart')}
      </button>
    </div>
  );
}

interface OfferedTool extends Pick<FrameTool, 'id' | 'icon'> {
  readonly name: string;
}

export interface NextTools {
  /** The tools that take what was made. */
  readonly offered: () => readonly OfferedTool[];
  readonly open: (id: string) => void;
}

/** The tools that usually follow. The result goes there by itself. */
function GoOnWith({ next }: { next: NextTools }) {
  const { t } = useLanguage();
  const id = useId();
  const offered = next.offered();
  if (offered.length === 0) return null;
  return (
    <div class="job-next" role="group" aria-labelledby={id}>
      <h3 id={id} class="hint">
        {t('result.next')}
      </h3>
      <div class="job-actions">
        {offered.map((tool) => (
          <button
            key={tool.id}
            type="button"
            class="button"
            data-kind="plain"
            data-next={tool.id}
            onClick={() => {
              next.open(tool.id);
            }}
          >
            {tool.icon !== undefined && <ToolIcon of={tool.icon} />}
            {tool.name}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ResultProps {
  readonly job: Extract<JobState, { type: 'done' }>;
  readonly labels: ToolLabels;
  readonly next: NextTools;
  readonly before: Before;
  /** Of the file that was chosen, to look at beside what came of it. */
  readonly pages: PagesState | undefined;
  readonly scan: ScanMode | undefined;
  readonly excel: ExcelMode | undefined;
  readonly editor: EditorMode | undefined;
  readonly wordScan: WordScanMode | undefined;
  readonly archive: ArchiveMode | undefined;
  readonly onChange: () => void;
  readonly onRestart: () => void;
  readonly onAsPictures: () => void;
  /** Makes a file of all lines, where tables were not found. */
  readonly onRows: () => void;
  readonly model: ToolModel;
  /** For a photo that was made for a document: what it became, and the sheet to print. */
  readonly idPhoto?: IdPhotoMode;
  readonly photo?: PhotoState;
  /** Marks more places of the same words, and goes back. */
  readonly onMark: (places: readonly Elsewhere[]) => void;
}

export function Result(props: ResultProps) {
  const { job, labels, next, before, pages, scan, wordScan, excel, archive, model } = props;
  const { onChange, onRestart, onMark, onRows } = props;
  const { t, parts } = useLanguage();
  const { url, name, parts: files, report } = job;
  const listId = useId();
  const title = isRepair(report)
    ? t(`repair.title.${report.outcome}`)
    : (archive?.doneOf?.(job) ?? labels.done);
  return (
    <section class="job" data-result="">
      <StepHeading text={title} />
      {archive !== undefined ? (
        <archive.Result job={job} />
      ) : isRedact(report) ? (
        <RedactReportView report={report} model={model} onMark={onMark} />
      ) : isWord(report) && pages !== undefined ? (
        <WordResult {...{ report, model, pages, labels, before }} scan={wordScan} />
      ) : isExcel(report) && pages !== undefined && excel !== undefined ? (
        <excel.Result {...{ report, model, pages, before, onRows }} />
      ) : (
        <Workspace
          stage={
            files !== undefined ? (
              <>
                <h3 id={listId} class="hint">
                  {t('result.files')}
                </h3>
                <MadeFiles files={files} model={model} titleId={listId} />
              </>
            ) : report !== undefined && 'type' in report && report.type === 'text' ? (
              <TextReportView report={report} />
            ) : isScan(report) && scan !== undefined ? (
              <scan.Text report={report} />
            ) : report !== undefined && 'type' in report && report.type === 'picture' ? (
              <BeforeAfter
                job={job}
                model={model}
                before={report.before.picture}
                after={report.after.picture}
              />
            ) : report !== undefined && !('type' in report) ? (
              <BeforeAfter job={job} model={model} before={report.original} after={report.result} />
            ) : (
              <MadeFile job={job} model={model} />
            )
          }
          side={<ResultWords {...props} />}
        />
      )}
      <div class="job-end">
        {archive?.Save !== undefined && files !== undefined ? (
          <archive.Save job={job} />
        ) : (
          <a class="button" data-kind="main" href={url} download={name}>
            <span>
              <Parts
                of={parts(files === undefined ? 'result.download' : 'result.downloadAll', {
                  name,
                })}
              />
            </span>
          </a>
        )}
        <GoOnWith next={next} />
        <GoOn onChange={scan === undefined ? onChange : undefined} onRestart={onRestart} />
      </div>
    </section>
  );
}

/** What came of the work, in words. */
function ResultWords({
  job: { bytes, report },
  labels,
  onAsPictures,
  idPhoto,
  photo,
  scan,
  editor,
}: ResultProps) {
  const { locale, t, parts } = useLanguage();
  const size = <bdi>{formatBytes(locale, bytes)}</bdi>;
  if (report === undefined) return <p class="hint">{size}</p>;
  if (!('type' in report)) {
    return <SizeReportView report={report} after={bytes} onAsPictures={onAsPictures} />;
  }
  switch (report.type) {
    case 'repair':
      return <RepairReportView report={report} />;
    case 'crop':
      return <CropReportView report={report} />;
    case 'picture':
      return idPhoto !== undefined && photo !== undefined ? (
        <idPhoto.Result state={photo} report={report} bytes={bytes} />
      ) : (
        <PictureReportView report={report} after={bytes} />
      );
    case 'unlock':
      return (
        <p class="hint">
          {`${t(`unlock.${report.had}`)} `}
          {size}
        </p>
      );
    case 'pictures':
      return (
        <p>
          <Parts
            of={parts(report.after < report.before ? 'size.saved' : 'pictures.notSmaller', {
              before: formatBytes(locale, report.before),
              after: formatBytes(locale, report.after),
              saving: formatSaving(locale, report.before, report.after),
            })}
          />
        </p>
      );
    case 'inspect':
      return <InspectedReportView report={report} labels={labels.options} />;
    case 'lines':
    case 'finish':
      return (
        <>
          <p class="hint">{size}</p>
          {editor !== undefined && <editor.Report report={report} />}
        </>
      );
    case 'letters':
      return <LettersReportView report={report} labels={labels} />;
    case 'scan':
      return scan === undefined ? null : <scan.Words report={report} />;
    case 'redact':
    case 'word':
    case 'excel':
    case 'text':
    case 'packed':
    case 'unpacked':
      return null;
  }
}
