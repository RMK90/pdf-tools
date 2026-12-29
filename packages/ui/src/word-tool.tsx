import { createSays, isolate, type ToolLabels } from '@pdf-tools/i18n/words';
import { useId, useMemo, useState } from 'preact/hooks';
import { useIsBeside } from './media.ts';
import type { MadeWord, ToolModel, WordSight } from './model.ts';
import type { PageShape, PagesState } from './pages.ts';
import { PageStage } from './page-stage.tsx';
import { formatRanges } from './ranges.ts';
import { useLanguage } from './text.tsx';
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

/** Of the tool that reads text from images. A site without it shows no way to it. */
const READER = 'ocr';
const FLATTENER = 'flatten';

/** One kind of thing, and the pages that have it. */
interface Row {
  readonly name: 'scans' | 'forms' | 'unreadable' | 'differs' | 'tables';
  readonly pages: readonly number[];
  /** What can be done about it, and with which tool. */
  readonly way?: { readonly says: 'readFirst' | 'flattenFirst'; readonly tool: string };
}

const waysOf = { scans: READER, forms: FLATTENER } as const;
const rowsOf = (found: Pick<WordSight, 'scans' | 'forms' | 'unreadable'>): Row[] => [
  { name: 'scans', pages: found.scans, way: { says: 'readFirst', tool: waysOf.scans } },
  { name: 'forms', pages: found.forms, way: { says: 'flattenFirst', tool: waysOf.forms } },
  { name: 'unreadable', pages: found.unreadable },
];

interface PagesProps {
  readonly model: Pick<ToolModel, 'pageImages'>;
  readonly shapes: readonly PageShape[];
  readonly labels: ToolLabels;
  readonly before: Before;
}

/**
 * The page beside the words, and the rows that lead to pages. On a phone the page opens below the row
 * that was tapped, and a second tap closes it.
 */
function usePages({ model, shapes, labels, before }: PagesProps) {
  const isBeside = useIsBeside();
  const says = useSays(labels);
  const id = useId();
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState<Row['name']>();
  const view = (
    <PageStage shapes={shapes} images={model.pageImages} page={page} onPage={setPage}>
      {undefined}
    </PageStage>
  );
  const show = ({ name, pages }: Row) => {
    if (shown !== name) {
      setShown(name);
      setPage(pages[0] ?? 0);
    } else if (isBeside) {
      // The next page that has it, and after the last one the first again.
      setPage((now) => pages.find((one) => one > now) ?? pages[0] ?? 0);
    } else setShown(undefined);
  };
  const way = ({ way: found }: Row) => {
    const name = found && before.nameOf(found.tool);
    return (
      found !== undefined &&
      name !== undefined && (
        <Way
          says={says(found.says)}
          name={name}
          tool={found.tool}
          onOpen={() => {
            before.open(found.tool);
          }}
        />
      )
    );
  };
  const list = (all: readonly Row[]) => (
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
              <span>{says(row.name)}</span>
              <span class="hint" id={`${id}${row.name}`}>
                {says('pages', {
                  count: row.pages.length,
                  pages: isolate(formatRanges(row.pages)),
                })}
              </span>
            </button>
            {way(row)}
            {!isBeside && row.name === shown && <div class="workspace-stage">{view}</div>}
          </li>
        ))}
    </ul>
  );
  return { isBeside, says, view, list, way };
}

interface WayProps {
  readonly says: string;
  readonly name: string;
  readonly tool: string;
  readonly onOpen: () => void;
}

function Way({ says, name, tool, onOpen }: WayProps) {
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
}

/** What the Word file will not have, beside the page. See docs/tools/pdf-to-word.md. */
export function WordTool({ pages, sight, ...props }: Props) {
  const { isBeside, says, view, list, way } = usePages({ ...props, shapes: pages.shapes });
  const isDone = sight?.isDone === true;
  const rows = sight === undefined ? [] : rowsOf(sight);
  const [scans] = rows;
  const hasRows = rows.some((row) => row.pages.length > 0);
  const nothingToEdit = hasNothingToEdit(sight);
  const side = (
    <div class="inspect word" data-looked={isDone}>
      <p>{says('text')}</p>
      {/* Said once, when it is known. */}
      <p class="word-says" role="status">
        {isDone &&
          (nothingToEdit
            ? says(sight.scans.length > 0 ? 'onlyScans' : 'empty')
            : !hasRows && says('nothing'))}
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
      {nothingToEdit
        ? scans !== undefined && scans.pages.length > 0 && way(scans)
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
export const hasNothingToEdit = (sight: WordSight | undefined): boolean =>
  sight?.isDone === true && sight.readable === 0;

/** What the check found, beside the pages of the PDF to compare. */
export function WordResult({
  report,
  ...props
}: Omit<PagesProps, 'shapes'> & { readonly report: MadeWord; readonly pages: PagesState }) {
  const { isBeside, says, view, list } = usePages({ ...props, shapes: props.pages.shapes });
  const checked: Row[] = [
    { name: 'differs', pages: report.differs },
    { name: 'tables', pages: report.tables },
  ];
  const missing = rowsOf(report);
  const side = (
    <div class="inspect word" data-checked="">
      <p>
        {`${says('compared')} `}
        {report.differs.length === 0 && says('same')}
      </p>
      {list(checked)}
      {missing.some(({ pages }) => pages.length > 0) && (
        <section class="inspect-group">
          <h3>{says('found')}</h3>
          {list(missing)}
        </section>
      )}
      <p class="hint">{says('text')}</p>
      {isBeside && <p class="hint">{says('shown')}</p>}
    </div>
  );
  if (isBeside) return <Workspace stage={view} side={side} />;
  return <div class="workspace-side">{side}</div>;
}

/** Why there is no Word file, and what to do first. */
export function WordRefusal(props: {
  readonly why: 'pictures' | 'empty';
  readonly labels: ToolLabels;
  readonly before: Before;
}) {
  const { why, labels, before } = props;
  const says = useSays(labels);
  const name = why === 'pictures' ? before.nameOf(READER) : undefined;
  return (
    <>
      <p>{says(why === 'pictures' ? 'onlyScans' : 'empty')}</p>
      {name !== undefined && (
        <Way
          says={says('readFirst')}
          name={name}
          tool={READER}
          onOpen={() => {
            before.open(READER);
          }}
        />
      )}
    </>
  );
}
