import { createSays, isolate, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { formatBytes } from './format.ts';
import type { ScanAnswer, ScanPages, ScanReport, ScanText } from './model.ts';
import { formatRanges } from './ranges.ts';
import type { ScanLanguageChoice, ScanMode } from './scan-mode.ts';
import { TextPreview } from './text-report.tsx';
import { useLanguage } from './text.tsx';

interface Setup {
  readonly locale: Locale;
  readonly labels: ToolLabels;
  readonly languages: ScanLanguageChoice;
  /** What can be chosen as a second language, without that of the page. */
  readonly others: readonly Locale[];
}

type Says = ReturnType<typeof createSays>;

/** The parts of the tool that reads scans, see "scan-mode.ts". */
export function scanMode({ locale, labels, languages, others }: Setup): ScanMode {
  const says = createSays(locale, labels.says);
  const names = new Intl.DisplayNames([locale], { type: 'language' });
  const nameOf = (language: Locale) => {
    const name = names.of(language) ?? language;
    return isolate(name.charAt(0).toLocaleUpperCase(locale) + name.slice(1));
  };
  /** Whether somebody asked for the choice of a language, which is there only without a file. */
  const wish = { isOpen: false };
  const known = { says, languages, others, nameOf, wish };
  const askForLanguage = () => {
    wish.isOpen = true;
  };
  return {
    Languages: ({ isToolLost }) => <Languages {...known} isToolLost={isToolLost} />,
    Waiting: () => <Waiting {...known} />,
    Pages: ({ pages: { done, total } }) => <p class="hint">{says('read', { done, total })}</p>,
    stop: says('stop'),
    Text: ({ report }) => <ReadText says={says} {...report} />,
    Words: ({ report }) => <Words says={says} report={report} />,
    Answer: ({ report, onRestart }) => (
      <Answer
        {...{ says, report }}
        onLanguage={() => {
          askForLanguage();
          onRestart();
        }}
      />
    ),
    titleOf: ({ outcome }) =>
      says(
        outcome === 'has-text'
          ? 'hasTextTitle'
          : outcome === 'no-words'
            ? 'noWordsTitle'
            : 'refusedTitle',
      ),
    nameOf,
    askForLanguage,
    firstOnly: says('firstOnly'),
  };
}

interface Known {
  readonly says: Says;
  readonly languages: ScanLanguageChoice;
  readonly others: readonly Locale[];
  readonly nameOf: (language: Locale) => string;
  readonly wish: { isOpen: boolean };
}

function useLanguages(languages: ScanLanguageChoice) {
  const [state, setState] = useState(languages.state);
  useEffect(() => {
    // It may have changed before anybody listened.
    setState(languages.state);
    return languages.subscribe(setState);
  }, [languages]);
  return state;
}

function Languages({
  says,
  languages,
  others,
  nameOf,
  wish,
  isToolLost,
}: Known & { readonly isToolLost: boolean }) {
  const { locale } = useLanguage();
  const { own, second, status } = useLanguages(languages);
  const id = useId();
  const hintId = useId();
  const field = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (!wish.isOpen) return;
    wish.isOpen = false;
    field.current?.focus();
  }, [wish]);
  const { helper } = languages;
  const sizeOf = (language?: Locale) => isolate(formatBytes(locale, languages.bytesOf(language)));
  return (
    <div class="scan-languages" data-language={status}>
      <p data-with={helper}>
        {helper === undefined
          ? says('language', { language: nameOf(own), size: sizeOf() })
          : says('languageWith', {
              language: nameOf(own),
              size: sizeOf(),
              helper: nameOf(helper),
              helperSize: sizeOf(helper),
            })}
      </p>
      <div class="scan-status">
        <span role="status" class="hint">
          {status === 'failed'
            ? says('failed')
            : status === 'ready'
              ? says('ready')
              : status === 'loading'
                ? says('loading')
                : null}
        </span>
        {status === 'failed' && !isToolLost && <Retry {...{ says, languages }} />}
      </div>
      <div class="scan-second">
        <label for={id}>{says('second')}</label>
        <select
          id={id}
          ref={field}
          class="text-input"
          data-select="second-language"
          aria-describedby={hintId}
          value={second ?? ''}
          onChange={({ currentTarget }) => {
            languages.choose(others.find((language) => language === currentTarget.value));
          }}
        >
          <option value="">{says('none')}</option>
          {others.map((language) => (
            <option key={language} value={language}>
              {says('choice', { language: nameOf(language), size: sizeOf(language) })}
            </option>
          ))}
        </select>
      </div>
      <p id={hintId} class="hint">
        {own === 'ar' || second === 'ar' ? <ArabicDigits says={says} /> : says('hint')}
      </p>
    </div>
  );
}

/** To be taken out, with its sentence "digits", once these digits are read well. */
const ArabicDigits = ({ says }: { readonly says: Says }) => (
  <span data-digits>{says('digits')}</span>
);

const Retry = ({ says, languages }: Pick<Known, 'says' | 'languages'>) => (
  <button
    type="button"
    class="button"
    data-kind="plain"
    data-action="retry"
    onClick={() => {
      languages.retry();
    }}
  >
    {says('retry')}
  </button>
);

function Waiting({ says, languages }: Known) {
  const { status } = useLanguages(languages);
  return (
    <div class="scan-waiting" role="status" data-language={status}>
      {status === 'failed' ? (
        <>
          <p class="problem">{says('lost')}</p>
          <Retry {...{ says, languages }} />
        </>
      ) : (
        status !== 'ready' && (
          <>
            <progress class="progress" aria-label={says('loading')} />
            <p>{says('waiting')}</p>
          </>
        )
      )}
    </div>
  );
}

/** What was read, to look at, to copy and to save by itself. */
function ReadText({ says, text, textName }: ScanText & { readonly says: Says }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const made = URL.createObjectURL(new Blob([text, '\n'], { type: 'text/plain;charset=utf-8' }));
    setUrl(made);
    return () => {
      URL.revokeObjectURL(made);
    };
  }, [text]);
  return (
    <TextPreview text={text}>
      <a
        class="button"
        data-kind="plain"
        data-action="save-text"
        {...(url && { href: url })}
        download={textName}
      >
        {says('save')}
      </a>
    </TextPreview>
  );
}

function PagesSaid({ says, report }: { readonly says: Says; readonly report: ScanPages }) {
  // What people have to act on comes first.
  return (['unread', 'notReached', 'givenUp', 'withoutWords', 'hadText'] as const).map((name) => {
    const pages = report[name];
    if (pages.length === 0) return null;
    return (
      <p key={name} data-pages={name}>
        {says(name, { count: pages.length, pages: isolate(formatRanges(pages)) })}
      </p>
    );
  });
}

function Words({ says, report }: { readonly says: Says; readonly report: ScanReport }) {
  const { t } = useLanguage();
  return (
    <div class="report">
      <p data-pages="added">{says('added', { count: report.added.length })}</p>
      <PagesSaid says={says} report={report} />
      {report.wasSigned && <p>{t('redact.signed')}</p>}
      <p class="hint">{says('check')}</p>
    </div>
  );
}

interface AnswerProps {
  readonly says: Says;
  readonly report: ScanAnswer;
  /** Back to the choice of a language. Nothing is loaded while a file is open. */
  readonly onLanguage: () => void;
}

/** Another language is spoken of only where the letters look like it. */
const NOTHING = { unknown: 'noWords', turned: 'turned', 'other-letters': 'otherLetters' } as const;

function Answer({ says, report, onLanguage }: AnswerProps) {
  if (report.outcome === 'has-text') return <p>{says('hasText')}</p>;
  return (
    <>
      <div class="report">
        <p>
          {report.outcome === 'no-words'
            ? says(NOTHING[report.reason ?? 'unknown'])
            : report.page === undefined
              ? says('refused')
              : says('refusedAt', { page: report.page + 1 })}
        </p>
        <PagesSaid says={says} report={report} />
      </div>
      {report.outcome === 'no-words' && report.reason === 'other-letters' && (
        <button type="button" class="button" data-action="language" onClick={onLanguage}>
          {says('addLanguage')}
        </button>
      )}
      {report.outcome === 'refused' && report.text !== '' && <ReadText says={says} {...report} />}
    </>
  );
}
