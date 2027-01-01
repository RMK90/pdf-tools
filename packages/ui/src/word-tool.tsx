import { createSays, isolate, type ToolLabels } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useId, useMemo, useState } from 'preact/hooks';
import { useIsBeside } from './media.ts';
import type { MadeWord, NoWord, ToolModel, WordSight } from './model.ts';
import type { PageShape, PagesState } from './pages.ts';
import { PageStage } from './page-stage.tsx';
import { formatRanges } from './ranges.ts';
import { useLanguage } from './text.tsx';
import type { WordRow, WordScanMode } from './word-scan-mode.ts';
import { Workspace } from './workspace.tsx';

/** The sentences of this tool come with its texts. */
function useSays(labels: ToolLabels) {
  const { locale } = useLanguage();
  return useMemo(() => createSays(locale, labels.says), [locale, labels]);
}

/** Another tool that takes the file as it was chosen, to do something about it first. */
export interface Before {
  /** The name of a tool in the language of the page. Undefined if this site does not have it. */
  readonly nameOf: (tool: string) => string | undefined;
  readonly open: (tool: string) => void;
}

const FLATTENER = 'flatten';

interface Known {
  readonly model: Pick<ToolModel, 'pageImages' | 'restart'>;
  readonly labels: ToolLabels;
  readonly before: Before;
  /** Undefined in a build that reads no scans. */
  readonly scan: WordScanMode | undefined;
}

export interface PagesProps extends Known {
  readonly shapes: readonly PageShape[];
}

/** For pages without text, unless they are read anyway. */
function ScanWay({ scan, model }: Pick<Known, 'scan' | 'model'>) {
  if (scan === undefined || scan.choice.isOn) return null;
  return (
    <scan.Again
      onAgain={() => {
        model.restart();
      }}
    />
  );
}

/**
 * The page beside the words, and the rows that lead to pages. On a phone the page opens below the row
 * that was tapped, and a second tap closes it.
 */
export function usePages({ model, shapes, labels, before, scan }: PagesProps) {
  const isBeside = useIsBeside();
  const says = useSays(labels);
  const id = useId();
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState<string>();
  const view = (
    <PageStage shapes={shapes} images={model.pageImages} page={page} onPage={setPage}>
      {undefined}
    </PageStage>
  );
  const show = ({ name, pages }: WordRow) => {
    if (shown !== name) {
      setShown(name);
      setPage(pages[0] ?? 0);
    } else if (isBeside) {
      // The next page that has it, and after the last one the first again.
      setPage((now) => pages.find((one) => one > now) ?? pages[0] ?? 0);
    } else setShown(undefined);
  };
  const flattener = before.nameOf(FLATTENER);
  const rowsOf = (
    { scans, forms, unreadable }: Pick<WordSight, 'scans' | 'forms' | 'unreadable'>,
    aboutScans = says('scans'),
  ): WordRow[] => [
    {
      name: 'scans',
      text: aboutScans,
      pages: scans,
      way: <ScanWay scan={scan} model={model} />,
    },
    {
      name: 'forms',
      text: says('forms'),
      pages: forms,
      way: flattener !== undefined && (
        <Way
          says={says('flattenFirst')}
          name={flattener}
          tool={FLATTENER}
          onOpen={() => {
            before.open(FLATTENER);
          }}
        />
      ),
    },
    { name: 'unreadable', text: says('unreadable'), pages: unreadable },
  ];
  const list = (all: readonly WordRow[]) => (
    <ul class="word-rows">
      {all
        .filter(({ pages }) => pages.length > 0)
        .map((row) => (
          <li key={row.name} data-found={row.name}>
            <button
              type="button"
              aria-current={row.name === shown}
              aria-describedby={`${id}${row.name}`}
              onClick={() => {
                show(row);
              }}
            >
              <span>{row.text}</span>
              <span class="hint" id={`${id}${row.name}`}>
                {says('pages', {
                  count: row.pages.length,
                  pages: isolate(formatRanges(row.pages)),
                })}
              </span>
            </button>
            {row.way}
            {!isBeside && row.name === shown && <div class="workspace-stage">{view}</div>}
          </li>
        ))}
    </ul>
  );
  return { isBeside, says, view, list, rowsOf };
}

interface WayProps {
  readonly says: string;
  readonly name: string;
  readonly tool: string;
  readonly onOpen: () => void;
}

/** A sentence, and the tool that it leads to. */
export function Way({ says, name, tool, onOpen }: WayProps) {
  const id = useId();
  return (
    <p class="word-way">
      <span id={id}>{says}</span>
      <button
        type="button"
        class="button"
        data-kind="plain"
        data-before={tool}
        aria-describedby={id}
        onClick={onOpen}
      >
        {name}
      </button>
    </p>
  );
}

interface Props extends Omit<PagesProps, 'shapes'> {
  readonly pages: PagesState;
  /** Undefined until the first pages were looked at. */
  readonly sight: WordSight | undefined;
  /** The layout or the text alone, in builds that have both. It says itself what becomes of the pages. */
  readonly children: ComponentChildren;
}

/** What the Word file will not have, beside the page. See docs/tools/pdf-to-word.md. */
export function WordTool({ pages, sight, children, ...props }: Props) {
  const { model, scan } = props;
  const { isBeside, says, view, list, rowsOf } = usePages({ ...props, shapes: pages.shapes });
  const isDone = sight?.isDone === true;
  const readsScans = scan?.choice.isOn === true;
  const all = sight === undefined ? [] : rowsOf(sight, readsScans ? scan.willRead : undefined);
  // What is read comes into the Word file, so it is not among what is missing there.
  const willBeRead = readsScans ? all.filter(({ name }) => name === 'scans') : [];
  const rows = all.filter((row) => !willBeRead.includes(row));
  const hasRows = rows.some((row) => row.pages.length > 0);
  const nothingToEdit = !readsScans && hasNothingToEdit(sight);
  const side = (
    <div class="inspect word" data-looked={isDone}>
      {/* An image says too little of how its page was made, so of a scan there is only the text. */}
      {(readsScans ? undefined : children) ?? <p>{says('text')}</p>}
      {readsScans && sight !== undefined && sight.scans.length > 0 && <p>{scan.aboutImages}</p>}
      {/* Said once, when it is known. */}
      <p class="word-says" role="status">
        {isDone &&
          (nothingToEdit
            ? says(sight.scans.length > 0 ? 'onlyScans' : 'empty')
            : !all.some((row) => row.pages.length > 0) && says('nothing'))}
      </p>
      {!isDone && (
        <div class="inspect-looking">
          <progress
            class="progress"
            aria-label={says('looking')}
            value={sight?.looked ?? 0}
            max={pages.shapes.length}
          />
          <p class="hint">{says('looking')}</p>
        </div>
      )}
      {list(willBeRead)}
      {nothingToEdit
        ? sight !== undefined && sight.scans.length > 0 && <ScanWay scan={scan} model={model} />
        : hasRows && (
            <section class="inspect-group">
              <h2>{says('found')}</h2>
              {list(rows)}
            </section>
          )}
    </div>
  );
  if (isBeside) return <Workspace stage={view} side={side} />;
  return <div class="workspace-side">{side}</div>;
}

/** Every page was looked at, and none has text that a Word file could take. */
export const hasNothingToEdit = (
  sight: Pick<WordSight, 'isDone' | 'readable'> | undefined,
): boolean => sight?.isDone === true && sight.readable === 0;

/** What the check found, beside the pages of the PDF to compare. */
export function WordResult({
  report,
  ...props
}: Omit<PagesProps, 'shapes'> & { readonly report: MadeWord; readonly pages: PagesState }) {
  const { isBeside, says, view, list, rowsOf } = usePages({
    ...props,
    shapes: props.pages.shapes,
  });
  const { scan } = props;
  const { reading } = report;
  const isRead = scan !== undefined && reading !== undefined;
  const checked: WordRow[] = [
    ...(isRead ? scan.rowsOf(reading) : []),
    { name: 'differs', text: says('differs'), pages: report.differs },
    { name: 'tables', text: says('tables'), pages: report.tables },
  ];
  // What became of those that had to be read is said above.
  const said = new Set(
    reading && [
      ...reading.unread,
      ...reading.notReached,
      ...reading.givenUp,
      ...reading.withoutWords,
    ],
  );
  const leftOut: WordRow[] = [
    { name: 'headers', text: says('headers'), pages: report.headers },
    { name: 'margins', text: says('margins'), pages: report.margins },
  ];
  const missing = [
    ...rowsOf({ ...report, scans: report.scans.filter((page) => !said.has(page)) }),
    ...leftOut,
  ];
  const isAll = leftOut.every(({ pages }) => pages.length === 0);
  const side = (
    <div class="inspect word" data-checked="">
      <p>
        {`${isRead ? scan.compared : says('compared')} `}
        {report.differs.length === 0 && says(isAll ? 'same' : 'sameBut')}
      </p>
      {list(checked)}
      {isRead && <scan.Digits reading={reading} />}
      {missing.some(({ pages }) => pages.length > 0) && (
        <section class="inspect-group">
          <h3>{says('found')}</h3>
          {list(missing)}
        </section>
      )}
      <p class="hint">{says(report.keepsLayout === true ? 'layout' : 'text')}</p>
      {isRead && <p class="hint">{scan.aboutImages}</p>}
      {isBeside && <p class="hint">{says('shown')}</p>}
    </div>
  );
  if (isBeside) return <Workspace stage={view} side={side} />;
  return <div class="workspace-side">{side}</div>;
}

/** Why there is no Word file, and what to do first. */
export function WordRefusal({
  report: { why, reading },
  labels,
  ...props
}: Omit<Known, 'before'> & { readonly report: NoWord }) {
  const says = useSays(labels);
  const { scan } = props;
  if (scan !== undefined && reading !== undefined) return <p>{scan.noWords}</p>;
  return (
    <>
      <p>{says(why === 'pictures' ? 'onlyScans' : 'empty')}</p>
      {why === 'pictures' && <ScanWay {...props} />}
    </>
  );
}
