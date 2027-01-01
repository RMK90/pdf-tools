import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import { useEffect, useId, useState } from 'preact/hooks';
import type { ScanLanguageChoice } from './scan-mode.ts';
import { scanMode } from './scan.tsx';
import type { ScanChoice, WordScanMode } from './word-scan-mode.ts';

interface Setup {
  readonly locale: Locale;
  /** Those of the tool, and of the one that reads scans, which speaks of the languages. */
  readonly labels: ToolLabels;
  readonly reader: ToolLabels;
  readonly choice: ScanChoice;
  readonly languages: ScanLanguageChoice;
  /** What can be chosen as a second language, without that of the page. */
  readonly others: readonly Locale[];
}

type Says = ReturnType<typeof createSays>;

/** The parts of the tool that writes Word files where it can read scans, see "word-scan-mode.ts". */
export function wordScanMode(setup: Setup): WordScanMode {
  const { locale, labels, reader, choice, languages, others } = setup;
  const says = createSays(locale, labels.scans);
  const saysOfReader = createSays(locale, reader.says);
  const reading = scanMode({ locale, labels: reader, languages, others });
  return {
    choice,
    Above: ({ isToolLost }) => {
      const isOn = useChoice(choice);
      return (
        <>
          {!choice.isFixed && <Choice says={says} choice={choice} isOn={isOn} />}
          {isOn && <reading.Languages isToolLost={isToolLost} />}
        </>
      );
    },
    Waiting: reading.Waiting,
    Pages: ({ pages }) => (
      <>
        <reading.Pages pages={pages} />
        {pages.done > 0 && <p class="hint">{says('ifStopped')}</p>}
      </>
    ),
    stop: reading.stop,
    willRead: says('willRead'),
    aboutImages: says('text'),
    Again: ({ onAgain }) => (
      <Again
        says={says}
        onAgain={() => {
          choice.turn(true);
          onAgain();
        }}
      />
    ),
    noWords: says('noWords'),
    compared: says('compared'),
    rowsOf: (report) =>
      (['read', 'unread', 'notReached', 'givenUp', 'withoutWords'] as const).map((name) => ({
        name,
        text: says(name),
        pages: report[name],
      })),
    Better: ({ reading: { better, isPart }, onAgain }) => (
      <Better
        language={others.find((one) => one === better)}
        {...{ says, isOther: better === 'other', isPart, nameOf: reading.nameOf }}
        choose={saysOfReader('addLanguage')}
        onChoose={() => {
          reading.askForLanguage();
          onAgain();
        }}
      />
    ),
    Digits: ({ reading: { languages: read } }) =>
      read.includes('ar') ? <p data-digits>{saysOfReader('digits')}</p> : null,
  };
}

function useChoice(choice: ScanChoice): boolean {
  const [isOn, setIsOn] = useState(choice.isOn);
  useEffect(() => {
    // It may have changed before anybody listened.
    setIsOn(choice.isOn);
    return choice.subscribe(setIsOn);
  }, [choice]);
  return isOn;
}

interface ChoiceProps {
  readonly says: Says;
  readonly choice: ScanChoice;
  readonly isOn: boolean;
}

function Choice({ says, choice, isOn }: ChoiceProps) {
  const id = useId();
  return (
    <div class="scan-choice">
      <label class="choice">
        <input
          type="checkbox"
          data-choice="scan"
          checked={isOn}
          aria-describedby={id}
          onChange={({ currentTarget }) => {
            choice.turn(currentTarget.checked);
          }}
        />
        <span>{says('choice')}</span>
      </label>
      <p id={id} class="hint">
        {says('choiceHint')}
      </p>
    </div>
  );
}

function Better(props: {
  readonly says: Says;
  /** One that can be chosen. */
  readonly language: Locale | undefined;
  readonly isOther: boolean;
  readonly isPart: true | undefined;
  readonly nameOf: (language: Locale) => string;
  readonly choose: string;
  readonly onChoose: () => void;
}) {
  const { says, language, isOther, isPart, nameOf, choose, onChoose } = props;
  const id = useId();
  if (language === undefined && !isOther) return null;
  return (
    <p class="word-way" data-better={language ?? 'other'}>
      <span id={id}>
        {language === undefined
          ? says('otherLanguage')
          : says(isPart ? 'partLanguage' : 'betterLanguage', { language: nameOf(language) })}
      </span>
      <button
        type="button"
        class="button"
        data-kind="plain"
        data-action="language"
        aria-describedby={id}
        onClick={onChoose}
      >
        {choose}
      </button>
    </p>
  );
}

function Again({ says, onAgain }: { readonly says: Says; readonly onAgain: () => void }) {
  const id = useId();
  return (
    <p class="word-way">
      <span id={id}>{says('tickFirst')}</span>
      <button
        type="button"
        class="button"
        data-kind="plain"
        data-action="read-scan"
        aria-describedby={id}
        onClick={onAgain}
      >
        {says('again')}
      </button>
    </p>
  );
}
