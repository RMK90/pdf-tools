import { isolate, type PhotoToolWords } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
import { CropBox } from './box-frame.tsx';
import { Chips } from './chips.tsx';
import { formatBytes, formatPixels } from './format.ts';
import type {
  IdPhotoMode,
  MadeSheet,
  MakeSheet,
  PhotoResultProps,
  PhotoStageProps,
  SheetType,
} from './id-photo-mode.ts';
import {
  chooseDocument,
  chooseSize,
  chosenDocument,
  headLines,
  measuresOf,
  photoSizes,
  photoWork,
  startPhoto,
  type PhotoChoices,
  type PhotoStart,
  type PhotoState,
} from './id-photo-plan.ts';
import { NumberInput } from './number-input.tsx';
import { Stage } from './page-stage.tsx';
import { filled, fromTheLeft, measureText } from './photo-size-text.ts';
import { pictureRules } from './picture-crop.ts';
import { firstPaper, sheetLayout, type SheetPaper } from './print-sheet-plan.ts';
import { useLanguage } from './text.tsx';
import { Fold, Workspace } from './workspace.tsx';

export type { PhotoChoice, PhotoChoices, PhotoStart } from './id-photo-plan.ts';
export type { IdPhotoMode, MadeSheet, MakeSheet, SheetType } from './id-photo-mode.ts';
export { sheetLayout, type SheetLayout, type SheetPaper } from './print-sheet-plan.ts';

interface Setup {
  readonly choices: PhotoChoices;
  readonly words: PhotoToolWords;
  readonly start: PhotoStart;
  readonly makeSheet: MakeSheet;
  readonly onAsked: IdPhotoMode['onAsked'];
}

/** Offices round 2 inches to 51 mm, and so does this. Only a size typed in tenths has tenths. */
const onPaper = (
  locale: string,
  words: PhotoToolWords,
  { width, height }: { readonly width: number; readonly height: number },
) =>
  measureText(locale, words, { unit: 'mm', width: Math.round(width), height: Math.round(height) });

export function idPhotoMode({ choices, words, start, makeSheet, onAsked }: Setup): IdPhotoMode {
  return {
    begin: startPhoto(choices, start),
    work: (state) => photoWork(choices, state),
    choose: (state, { country, document }) =>
      country === undefined ? state : chooseDocument(choices, state, country, document),
    onAsked,
    Stage: (props) => (
      <PhotoStage {...props} choices={choices} words={words} isForm={start.isForm === true} />
    ),
    Result: (props) => (
      <PhotoResult {...props} choices={choices} words={words} makeSheet={makeSheet} />
    ),
  };
}

interface Known {
  readonly choices: PhotoChoices;
  readonly words: PhotoToolWords;
}

interface SelectProps {
  readonly label: string;
  readonly value: string;
  readonly name: string;
  readonly onChange: (value: string) => void;
  readonly children: ComponentChildren;
}

function Select({ label, value, name, onChange, children }: SelectProps) {
  const id = useId();
  return (
    <div class="select">
      <label for={id}>{label}</label>
      <select
        id={id}
        class="text-input"
        data-select={name}
        value={value}
        onChange={({ currentTarget }) => {
          onChange(currentTarget.value);
        }}
      >
        {children}
      </select>
    </div>
  );
}

function PhotoStage(props: PhotoStageProps & Known & { readonly isForm: boolean }) {
  const { file, pixels, box, onBox, isMoved, state, onState, choices, words, isForm } = props;
  const { locale, t } = useLanguage();
  const hintId = useId();
  const sizesId = useId();
  const alternatesId = useId();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    // Without a type, so that the browser goes by the content, as when it was read.
    const made = URL.createObjectURL(file.slice());
    setUrl(made);
    return () => {
      URL.revokeObjectURL(made);
    };
  }, [file]);

  const document = chosenDocument(choices, state);
  const measures = document === undefined ? [] : measuresOf(document);
  const country = choices.countries.find(({ id }) => id === state.country);
  const countryGroups = [
    { label: words.searched, countries: choices.countries.slice(0, choices.searched) },
    {
      label: words.everyCountry,
      // All of them, so that nobody misses one in the alphabet. The two visas are no countries.
      countries: choices.countries
        .filter(({ id }, at) => at >= choices.searched || /^[A-Z]{2}$/.test(id))
        .sort((one, other) => new Intl.Collator(locale).compare(one.name, other.name)),
    },
  ];
  const work = photoWork(choices, state);
  const lines = headLines(choices, state);
  const set = (some: Partial<PhotoState>) => {
    onState({ ...state, ...some });
  };
  const ratio = work.size === undefined ? undefined : work.size.width / work.size.height;
  const isEnlarged = work.size !== undefined && box.width < work.size.width - 1;

  const formFields = (
    <>
      <p class="hint">{words.formHint}</p>
      <Chips
        label={words.unit}
        chips={[
          { value: 'cm', label: words.unitCm },
          { value: 'px', label: words.unitPixels },
        ]}
        value={state.unit}
        onChange={(unit) => {
          if (unit === state.unit) return;
          // The same size in the other unit, so that nothing jumps.
          const scale = unit === 'px' ? 300 / 2.54 : 2.54 / 300;
          const turned = (length: number) =>
            unit === 'px' ? Math.round(length * scale) : Number((length * scale).toFixed(1));
          set({ unit, width: turned(state.width), height: turned(state.height), isForm: true });
        }}
      />
      {(['width', 'height'] as const).map((side) => (
        <NumberInput
          key={side}
          label={words[side]}
          value={state[side]}
          min={state.unit === 'px' ? 1 : 0.5}
          max={state.unit === 'px' ? 10_000 : 50}
          isInteger={state.unit === 'px'}
          whenEmpty={state[side]}
          isInline={!isForm}
          onChange={(value) => {
            set({ [side]: value, isForm: true });
          }}
        />
      ))}
    </>
  );
  const limits = (['from', 'to'] as const).map((limit) => (
    <NumberInput
      key={limit}
      label={limit === 'from' ? words.least : words.most}
      value={state[limit]}
      min={1}
      max={100_000}
      isInteger
      isEmptyAtZero
      whenEmpty={0}
      isInline={!isForm}
      onChange={(value) => {
        set({ [limit]: value });
      }}
    />
  ));
  const toggle = (label: string, name: 'isForm' | 'isSignature') => (
    <label class="choice">
      <input
        type="checkbox"
        data-toggle={name}
        checked={state[name]}
        onChange={({ currentTarget }) => {
          const { checked } = currentTarget;
          // Back from the form, something else has to be chosen again.
          const isLost = !checked && name === 'isForm' && state.document === '' && !state.plain;
          onState(
            isLost ? chooseDocument(choices, state, state.country) : { ...state, [name]: checked },
          );
        }}
      />
      {label}
    </label>
  );

  const chosen = (
    <div class="photo-choice">
      <Select
        name="country"
        label={words.country}
        value={state.country}
        onChange={(id) => {
          onState(chooseDocument(choices, state, id));
        }}
      >
        {countryGroups.map(({ label, countries }) => (
          <optgroup key={label} label={label}>
            {countries.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </optgroup>
        ))}
      </Select>
      <Select
        name="document"
        label={words.document}
        value={document === undefined ? '' : state.document}
        onChange={(id) => {
          onState(chooseDocument(choices, state, state.country, id));
        }}
      >
        {document === undefined && <option value="">{words.otherSize}</option>}
        {country?.documents.map((one) => (
          <option key={one.id} value={one.id}>
            {one.name}
          </option>
        ))}
      </Select>
      {measures.length > 1 && (
        <div role="group" class="photo-sizes" data-alternates aria-labelledby={alternatesId}>
          <p id={alternatesId} class="hint">
            {words.alternates}
          </p>
          <div class="choice-row">
            {measures.map((measure, at) => (
              <label key={at}>
                <input
                  type="radio"
                  name={alternatesId}
                  value={at}
                  checked={state.alternate === at}
                  onChange={() => {
                    set({ alternate: at });
                  }}
                />
                <span>{measureText(locale, words, measure)}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      {work.size !== undefined && (
        <p class="hint" data-photo-size role="status">
          {[
            ...(work.millimetres === undefined ? [] : [onPaper(locale, words, work.millimetres)]),
            work.dpi === undefined
              ? filled(words.pixels, { pixels: fromTheLeft(formatPixels(work.size)) })
              : filled(words.atDpi, {
                  pixels: fromTheLeft(formatPixels(work.size)),
                  dpi: work.dpi,
                }),
            ...(document === undefined ? [] : [document.isRule ? words.asked : words.usual]),
          ].join(' · ')}
        </p>
      )}
    </div>
  );
  const sizes = (
    <div role="group" class="photo-sizes" aria-labelledby={sizesId}>
      <p id={sizesId}>{words.sizes}</p>
      <div class="choice-row">
        {photoSizes.map(({ id, size, isInCm }) => (
          <label key={id}>
            <input
              type="radio"
              name={sizesId}
              value={id}
              checked={!state.isForm && state.plain === id}
              onChange={() => {
                onState(chooseSize(state, id));
              }}
            />
            <span>{measureText(locale, words, size, isInCm)}</span>
          </label>
        ))}
      </div>
    </div>
  );
  const notice = document?.notice;
  return (
    <Workspace
      first={
        isForm ? (
          <div class="photo-form options">
            {formFields}
            {limits}
            {toggle(words.signature, 'isSignature')}
          </div>
        ) : (
          chosen
        )
      }
      side={
        <>
          {!isForm && sizes}
          <Fold name="more" title={t('options.more')}>
            {isForm ? (
              <>
                {chosen}
                {sizes}
              </>
            ) : (
              <>
                {limits}
                {toggle(words.form, 'isForm')}
                {state.isForm && formFields}
                {toggle(words.signature, 'isSignature')}
              </>
            )}
          </Fold>
        </>
      }
      stage={
        <>
          {/* Always there, so that screen readers hear it when it comes. */}
          <p class="warning photo-notice" role="status">
            {notice}
          </p>
          <Stage
            shape={pixels}
            name={t('cropImage.stage')}
            isDrawn={url !== undefined}
            help={<p id={hintId}>{t('cropImage.how')}</p>}
            first={{
              text: lines === undefined ? words.hintPlain : words.hintLines,
              isNeeded: !isMoved,
            }}
          >
            {url !== undefined && <img src={url} alt="" draggable={false} />}
            <CropBox
              {...pictureRules(pixels, ratio)}
              box={box}
              label={t('cropImage.box')}
              describedBy={hintId}
              onBox={onBox}
            >
              {lines !== undefined && (
                <div class="head-lines" aria-hidden="true" dir="auto">
                  <span data-line="top" style={{ insetBlockStart: share(lines.top) }}>
                    <bdi>{words.top}</bdi>
                  </span>
                  <span data-line="chin" style={{ insetBlockStart: share(lines.chin) }}>
                    <bdi>{words.chin}</bdi>
                  </span>
                </div>
              )}
            </CropBox>
          </Stage>
          <p class="hint photo-note" role="status">
            {isEnlarged && t('cropImage.enlarged')}
          </p>
        </>
      }
    />
  );
}

const share = (part: number) => `${String(part * 100)}%`;

function PhotoResult({
  state,
  report,
  bytes,
  choices,
  words,
  makeSheet,
}: PhotoResultProps & Known & { readonly makeSheet: MakeSheet }) {
  const { locale, t } = useLanguage();
  const { millimetres, isInInches, dpi, kilobytes } = photoWork(choices, state);
  const pixels = fromTheLeft(formatPixels(report.after));
  const { from = 0, to = Infinity } = kilobytes;
  const kilo = 1000;
  const says =
    bytes < from * kilo ? words.tooSmall : bytes > to * kilo ? words.tooLarge : words.within;
  const hasLimits = kilobytes.from !== undefined || kilobytes.to !== undefined;
  const isMissed = hasLimits && says !== words.within;
  return (
    <>
      <div class="size-text" role="status">
        <p data-photo-made>
          {[
            ...(millimetres === undefined ? [] : [onPaper(locale, words, millimetres)]),
            dpi === undefined
              ? filled(words.pixels, { pixels })
              : filled(words.atDpi, { pixels, dpi }),
            isolate(formatBytes(locale, bytes)),
          ].join(' · ')}
        </p>
        {report.scaled && <p>{t('picture.scaled')}</p>}
        {report.note !== undefined && <p>{t(`picture.${report.note}`)}</p>}
        {hasLimits && (
          <p data-photo-limits={isMissed ? 'missed' : 'met'} class={isMissed ? 'warning' : ''}>
            {filled(says, { size: formatBytes(locale, bytes), pixels })}
          </p>
        )}
      </div>
      {millimetres !== undefined && !state.isSignature && (
        <Fold name="sheet" title={words.sheet}>
          <PrintSheet
            photo={millimetres}
            first={firstPaper(state.country, isInInches === true)}
            words={words}
            makeSheet={makeSheet}
          />
        </Fold>
      )}
    </>
  );
}

interface SheetProps {
  readonly photo: { readonly width: number; readonly height: number };
  readonly first: SheetPaper;
  readonly words: PhotoToolWords;
  readonly makeSheet: MakeSheet;
}

/** Made as soon as it is chosen, so that a click on the link saves it without a wait. */
function PrintSheet({ photo, first, words, makeSheet }: SheetProps) {
  const { t } = useLanguage();
  const [paper, setPaper] = useState(first);
  const [type, setType] = useState<SheetType>('jpg');
  const [made, setMade] = useState<MadeSheet & { readonly url: string }>();
  const [hasFailed, setHasFailed] = useState(false);
  const { width, height } = photo;
  useEffect(() => {
    let isCurrent = true;
    let url: string | undefined;
    setMade(undefined);
    setHasFailed(false);
    makeSheet({ width, height }, paper, type).then(
      (sheet) => {
        if (!isCurrent) return;
        url = URL.createObjectURL(sheet.blob);
        setMade({ ...sheet, url });
      },
      () => {
        if (isCurrent) setHasFailed(true);
      },
    );
    return () => {
      isCurrent = false;
      if (url !== undefined) URL.revokeObjectURL(url);
    };
  }, [makeSheet, width, height, paper, type]);
  const count = sheetLayout(photo, paper).places.length;
  return (
    <>
      <Chips
        label={words.paper}
        chips={[
          { value: 'inch', label: words.paperInch },
          { value: 'photo', label: words.paperPhoto },
          { value: 'a4', label: words.paperA4 },
        ]}
        value={paper}
        onChange={setPaper}
      />
      <Chips
        label={words.fileType}
        chips={[
          { value: 'jpg', label: 'JPG' },
          { value: 'pdf', label: 'PDF' },
        ]}
        value={type}
        onChange={setType}
      />
      <p class="hint">{`${filled(words.sheetCount, { count })}. ${words.sheetHint}`}</p>
      {hasFailed ? (
        <p class="problem" role="alert">
          {t('error.engine-failure')}
        </p>
      ) : (
        <a
          class="button"
          data-kind="plain"
          data-sheet={made === undefined ? 'waiting' : 'ready'}
          aria-disabled={made === undefined}
          {...(made === undefined ? {} : { href: made.url, download: made.name })}
        >
          {words.sheetSave}
        </a>
      )}
    </>
  );
}
