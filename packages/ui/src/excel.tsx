import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { ExcelLook, ExcelPages } from '@pdf-tools/pdf-core';
import type { ComponentProps } from 'preact';
import { useId } from 'preact/hooks';
import type { ExcelMode } from './excel-mode.ts';
import type { OptionValues, ReadForWord } from './model.ts';
import type { WordRow, WordScanMode } from './word-scan-mode.ts';
import { hasNothingToEdit, usePages, Way, type Before, type PagesProps } from './word-tool.tsx';
import { Workspace } from './workspace.tsx';

type Says = ReturnType<typeof createSays>;

/** The parts of the tool that makes Excel files, see "excel-mode.ts". With "scan", it reads scans first. */
export function excelMode(locale: Locale, labels: ToolLabels, scan?: WordScanMode): ExcelMode {
  const known = {
    labels,
    says: createSays(locale, labels.says),
    saysOfScans: labels.scans && createSays(locale, labels.scans),
    scan,
  };
  const { says, saysOfScans } = known;
  return {
    Tool: (props) => <ExcelTool {...known} {...props} />,
    Result: (props) => <ExcelResult {...known} {...props} />,
    Answer: ({ report: { why, reading }, model, before, onRows }) =>
      why === 'tables' ? (
        <>
          <AsRows says={says} name="noTables" onRows={onRows} />
          <Better {...{ scan, reading, model }} />
        </>
      ) : scan !== undefined && reading !== undefined ? (
        <>
          <p>{scan.noWords}</p>
          <Better {...{ scan, reading, model }} />
        </>
      ) : (
        <>
          <p>{says(why === 'pictures' ? 'onlyScans' : 'empty')}</p>
          {why === 'pictures' && <ReadFirst says={saysOfScans} before={before} />}
        </>
      ),
    titleOf: ({ why }) => says(why === 'tables' ? 'noTablesTitle' : 'noTextTitle'),
    willSay: (options) =>
      says(wantsRows(options) ? 'willRows' : wantsOneSheet(options) ? 'willOne' : 'willTables'),
    isBlocked: (sight, options) =>
      !hasScansToRead(scan, sight) &&
      (hasNothingToEdit(sight) || (!wantsRows(options) && hasNoTable(sight))),
  };
}

interface Known {
  readonly labels: ToolLabels;
  readonly says: Says;
  /** Only on a site with the tool that reads text from images. */
  readonly saysOfScans: Says | undefined;
  /** Only on the page for scans, which reads them itself. */
  readonly scan: WordScanMode | undefined;
}

const wantsRows = ({ what }: OptionValues) => what === 'rows';
const wantsOneSheet = ({ sheets }: OptionValues) => sheets === 'one';
const hasNoTable = (sight: ExcelLook | undefined) =>
  sight?.isDone === true && sight.tables.length === 0;

/** What is on these pages is not known before they are read. */
const hasScansToRead = (scan: WordScanMode | undefined, sight: ExcelLook | undefined) =>
  scan !== undefined && sight !== undefined && sight.scans.length > 0;

/** The tool that reads text from images. A site without it shows no way to it, and has no sentence about it. */
const READER = 'ocr';

function ReadFirst({ says, before }: { readonly says: Says | undefined; readonly before: Before }) {
  const reader = before.nameOf(READER);
  return reader === undefined || says === undefined ? null : (
    <Way
      says={says('readFirst')}
      name={reader}
      tool={READER}
      onOpen={() => {
        before.open(READER);
      }}
    />
  );
}

/** The page beside the words, as for Word files. Only the way for scans is another one. */
function useExcelPages(
  { says, saysOfScans, scan }: Omit<Known, 'labels'>,
  props: Omit<PagesProps, 'scan'>,
) {
  const { rowsOf, ...pages } = usePages({ ...props, scan: undefined });
  const way =
    scan === undefined ? <ReadFirst says={saysOfScans} before={props.before} /> : undefined;
  /** What the file will not have. A page as rows has the words of whatever looked like a table. */
  const missingRows = (found: ExcelPages, isRows: boolean): WordRow[] => [
    ...(isRows ? [] : [{ name: 'unsure', text: says('unsure'), pages: found.unsure }]),
    ...rowsOf(found).map((row) => (row.name === 'scans' ? { ...row, way } : row)),
  ];
  return { ...pages, missingRows };
}

const areThere = (rows: readonly WordRow[]) => rows.some(({ pages }) => pages.length > 0);

/** The other way to a file, with the sentence that says when to take it. */
function AsRows(props: {
  readonly says: Says;
  readonly name: 'noTables' | 'rowsToo';
  readonly onRows: () => void;
}) {
  const { says, name, onRows } = props;
  const id = useId();
  return (
    <p class="word-way">
      <span id={id}>{says(name)}</span>
      <button
        type="button"
        class="button"
        data-kind="plain"
        data-action="rows"
        aria-describedby={id}
        onClick={onRows}
      >
        {says('asRows')}
      </button>
    </p>
  );
}

/** Another language fits the scan better. It is loaded without a file, so it all begins again. */
function Better(props: {
  readonly scan: WordScanMode | undefined;
  readonly reading: ReadForWord | undefined;
  readonly model: PagesProps['model'];
}) {
  const { scan, reading, model } = props;
  if (scan === undefined || reading?.better === undefined) return null;
  return (
    <scan.Better
      reading={reading}
      onAgain={() => {
        model.restart();
      }}
    />
  );
}

function ExcelTool({
  says,
  saysOfScans,
  scan,
  sight,
  options,
  pages,
  onRows,
  children,
  ...props
}: Known & ComponentProps<ExcelMode['Tool']>) {
  const { isBeside, view, list, missingRows } = useExcelPages(
    { says, saysOfScans, scan },
    {
      ...props,
      shapes: pages.shapes,
    },
  );
  const reads = hasScansToRead(scan, sight);
  const isDone = sight?.isDone === true;
  const isRows = wantsRows(options);
  const isEmpty = !reads && hasNothingToEdit(sight);
  const hasNone = !reads && !isEmpty && hasNoTable(sight);
  // What is read comes into the file, so it is not among what is missing there.
  const willBeRead = reads
    ? [{ name: 'scans', text: scan?.willRead ?? '', pages: sight?.scans ?? [] }]
    : [];
  const missing =
    sight === undefined ? [] : missingRows(reads ? { ...sight, scans: [] } : sight, isRows);
  const found = [{ name: 'tables', text: says('tables'), pages: sight?.tables ?? [] }];
  const side = (
    <div class="inspect word" data-looked={isDone}>
      {children}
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
      {!isRows && !isEmpty && list(found)}
      {list(willBeRead)}
      {reads && <p>{scan?.aboutImages}</p>}
      {/* Said once, when it is known. */}
      <p class="word-says" role="status">
        {isDone && isEmpty && says(sight.scans.length > 0 ? 'onlyScans' : 'empty')}
        {isDone && !isEmpty && !reads && !areThere(missing) && !hasNone && says('nothing')}
      </p>
      {hasNone && !isRows && <AsRows says={says} name="noTables" onRows={onRows} />}
      {isEmpty
        ? sight !== undefined &&
          sight.scans.length > 0 && <ReadFirst says={saysOfScans} before={props.before} />
        : areThere(missing) && (
            <section class="inspect-group">
              <h2>{says('found')}</h2>
              {list(missing)}
            </section>
          )}
    </div>
  );
  if (isBeside) return <Workspace stage={view} side={side} />;
  return <div class="workspace-side">{side}</div>;
}

/** What the check found, beside the pages of the PDF to compare. */
function ExcelResult({
  says,
  saysOfScans,
  scan,
  report,
  pages,
  onRows,
  ...props
}: Known & ComponentProps<ExcelMode['Result']>) {
  const { isBeside, view, list, missingRows } = useExcelPages(
    { says, saysOfScans, scan },
    {
      ...props,
      shapes: pages.shapes,
    },
  );
  const { reading } = report;
  const isRead = scan !== undefined && reading !== undefined;
  // What became of the pages that had to be read is said by itself.
  const said = new Set(
    reading && [
      ...reading.unread,
      ...reading.notReached,
      ...reading.givenUp,
      ...reading.withoutWords,
    ],
  );
  const readRows = isRead
    ? [
        ...scan.rowsOf(reading),
        { name: 'doubtful', text: saysOfScans?.('doubtful') ?? '', pages: reading.doubtful ?? [] },
      ]
    : [];
  const isRows = report.what === 'rows';
  const isUnsure = !isRows && report.unsure.length > 0;
  const missing = missingRows(
    { ...report, scans: report.scans.filter((page) => !said.has(page)) },
    isRows,
  );
  const side = (
    <div class="inspect word" data-checked="">
      <p>{says('sheets', { count: report.sheets })}</p>
      <p>
        {`${isRead ? scan.compared : says('compared')} `}
        {report.differs.length === 0 && says('same')}
      </p>
      <Better {...{ scan, reading, model: props.model }} />
      {list(readRows)}
      {isRead && <scan.Digits reading={reading} />}
      {list([
        { name: 'differs', text: says('differs'), pages: report.differs },
        { name: 'by-file', text: says('byFile'), pages: report.byFile },
      ])}
      {areThere(missing) && (
        <section class="inspect-group">
          <h3>{says('found')}</h3>
          {isUnsure && list(missing.slice(0, 1))}
          {/* The way out stands with what it is for. */}
          {isUnsure && <AsRows says={says} name="rowsToo" onRows={onRows} />}
          {list(isUnsure ? missing.slice(1) : missing)}
        </section>
      )}
      {isBeside && <p class="hint">{says('shown')}</p>}
    </div>
  );
  if (isBeside) return <Workspace stage={view} side={side} />;
  return <div class="workspace-side">{side}</div>;
}
