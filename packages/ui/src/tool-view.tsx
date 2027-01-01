import {
  documentLanguage,
  isLocale,
  isolate,
  locales,
  type Locale,
  type ToolLabels,
} from '@pdf-tools/i18n/words';
import type { DocumentProperties, FormValues, PicturePixels, Thing } from '@pdf-tools/pdf-core';
import type { FrameTool, PageGridSetup, ToolRunner } from '@pdf-tools/tools';
import { render, type ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ArchiveMode } from './archive-mode.ts';
import { FileList } from './file-list.tsx';
import { FilePicker } from './file-picker.tsx';
import { FileView, useLookAtFile } from './file-view.tsx';
import { cropProblem, marginsOf, noCrop, type CropProblem } from './crop.ts';
import { CompareFiles } from './compare-files.tsx';
import { CropStage } from './crop-stage.tsx';
import { batesFirsts, batesNumber } from './bates.ts';
import type { IdPhotoMode } from './id-photo-mode.ts';
import type { EditorMode } from './editor-mode.ts';
import type { ExcelMode } from './excel-mode.ts';
import type { ScanMode } from './scan-mode.ts';
import type { PhotoWork } from './id-photo-plan.ts';
import { cropTarget, startCrop, type CropTarget } from './picture-crop.ts';
import { PictureCropStage } from './picture-crop-stage.tsx';
import type { Box } from './placement.ts';
import { inspectInput, inspectProblem, mayKeep, type InspectProblem } from './inspect-report.ts';
import { InspectTool } from './inspect-tool.tsx';
import { addBoxes, noBoxes, redactMarks } from './redact-boxes.ts';
import { RedactTool } from './redact-tool.tsx';
import { PropertiesForm } from './properties-form.tsx';
import { PasswordPrompt, type PasswordPromptHandle } from './password-prompt.tsx';
import { ResizePanel } from './resize-panel.tsx';
import { SamplePage } from './sample-page.tsx';
import { HeaderSlots, HeaderStarts } from './header-slots.tsx';
import { FormFill } from './form-fill.tsx';
import { formatBytes } from './format.ts';
import { Answer, Result, Working, type NextTools } from './job.tsx';
import type {
  FileEntry,
  JobState,
  Notice,
  OptionValues,
  ToolModel,
  ToolState,
  WorkInput,
} from './model.ts';
import { useIsBeside } from './media.ts';
import { NewPassword, type NewPasswordHandle } from './new-password.tsx';
import { defaultsOf, OptionsPanel } from './options-panel.tsx';
import { PageGrid } from './page-grid.tsx';
import { keptPages, type PageChoice, type PageNotice, type PagesState } from './pages.ts';
import { emptySigning, signingInput, SignTool } from './sign-tool.tsx';
import { emptyText, textInput } from './text-items.ts';
import { TextTool } from './text-tool.tsx';
import { StampPicture, StampPreview, stampProblem, type StampProblem } from './stamp-preview.tsx';
import { FilesLine } from './split-files.tsx';
import { splitProblem, type SplitProblem } from './split-parts.ts';
import { LanguageProvider, Parts, useLanguage } from './text.tsx';
import { ViewerProvider } from './viewer.tsx';
import { suggestedFormat, unchangedProblem, type UnchangedProblem } from './unchanged.ts';
import { LettersTool } from './letters-tool.tsx';
import { willDo, type Will } from './will.ts';
import type { WordScanMode } from './word-scan-mode.ts';
import { hasNothingToEdit, WordTool, type Before } from './word-tool.tsx';
import { fillsWindow, Fold, hasStage, Workspace } from './workspace.tsx';

export interface ToolViewProps {
  readonly tool: Pick<FrameTool, 'accepts' | 'multiFile' | 'limits' | 'run' | 'fields'>;
  /** What the tool says itself, in the language of the page. */
  readonly labels: ToolLabels;
  readonly model: ToolModel;
  readonly locale: Locale;
  /** Above this, nothing is accepted. For all files together. */
  readonly maxBytes: number;
  /** Above this, the work may fail on this device, so people are told before they start. */
  readonly comfortable: { readonly bytes: number; readonly pages: number };
  /** The options an exact-need page starts with, such as a target size. */
  readonly preset?: OptionValues | undefined;
  /** Goes on with the result in another tool. */
  readonly next: NextTools;
  /** Takes the chosen file to another tool that has to come first. */
  readonly before: Before;
  /** Crops for a document or a form, on the pages for that. */
  readonly idPhoto?: IdPhotoMode | undefined;
  /** Of the tool that reads scans. */
  readonly scan?: ScanMode | undefined;
  /** Of the tool that makes Excel files. */
  readonly excel?: ExcelMode | undefined;
  /** Of the tool that does several kinds of work on one file. */
  readonly editor?: EditorMode | undefined;
  /** Of the tool that writes Word files, where it can read scans first. */
  readonly wordScan?: WordScanMode | undefined;
  /** Of the tools for ZIP files. */
  readonly archive?: ArchiveMode | undefined;
}

/** Shows any tool that takes files and makes one, from its registry entry (SPECS.md 5.2). */
export function mountTool(root: Element, props: ToolViewProps): void {
  render(
    <LanguageProvider locale={props.locale}>
      <ViewerProvider>
        <ToolView {...props} />
      </ViewerProvider>
    </LanguageProvider>,
    root,
  );
}

/** The language of a header and its direction follow each other, whichever of them is chosen. */
function inStep(
  { direction, language }: OptionValues,
  own: Locale,
  fields: FrameTool['fields'],
): OptionValues {
  if (typeof language === 'string' && isLocale(language)) {
    return { direction: locales[language].dir };
  }
  if (direction !== 'ltr' && direction !== 'rtl') return {};
  const field = fields.find(({ name }) => name === 'language');
  const offered = field?.type === 'choice' ? field.choices.filter(isLocale) : [];
  return { language: documentLanguage(direction, own, offered) };
}

/** Takes the tool away, so that another one can be shown in its place. */
export function unmountTool(root: Element): void {
  render(null, root);
}

function ToolView({
  tool,
  labels,
  model,
  locale,
  maxBytes,
  comfortable,
  preset,
  next,
  before,
  idPhoto,
  scan,
  excel,
  editor,
  wordScan,
  archive,
}: ToolViewProps) {
  const [state, setState] = useState(model.state);
  useEffect(() => model.subscribe(setState), [model]);
  // Kept here, so that the choices survive a look at the result.
  const [chosen, setOptions] = useState<OptionValues>(() => ({
    ...defaultsOf(tool.fields),
    // A header in an Arabic page is most likely for an Arabic document.
    ...(tool.run.stage === 'header' ? { direction: locales[locale].dir, language: locale } : {}),
    ...preset,
  }));
  // Until someone chooses a format, it follows from the files.
  const [hasFormat, setHasFormat] = useState(preset?.['format'] !== undefined);
  const suggested =
    tool.run.operation === 'convert-image' && !hasFormat ? suggestedFormat(state.files) : undefined;
  const options = useMemo(
    () => (suggested === undefined ? chosen : { ...chosen, format: suggested }),
    [chosen, suggested],
  );
  const [readsScans, setReadsScans] = useState(wordScan?.choice.isOn === true);
  // Before anybody can click it: what is clicked while nobody listens would be lost.
  useLayoutEffect(() => wordScan?.choice.subscribe(setReadsScans), [wordScan]);
  // Always the same function, so that listeners on the page are set up once.
  const [addFiles] = useState(() => (files: readonly File[]) => {
    model.add(files);
  });
  /** Of a comparison: the only file there is, is the newer version. */
  const [isOnlyNewer, setIsOnlyNewer] = useState(false);
  const newPassword = useRef<NewPasswordHandle>(null);
  const prompt = useRef<PasswordPromptHandle>(null);
  const [signing, setSigning] = useState(emptySigning);
  const [texts, setTexts] = useState(emptyText);
  const [edited, setEdited] = useState(editor?.begin);
  const [redacted, setRedacted] = useState(noBoxes);
  const [cropping, setCropping] = useState(noCrop);
  const [formValues, setFormValues] = useState<FormValues>({});
  // Places on pages and values of fields belong to one file. Signatures stay for the next one.
  const fileKey = state.files[0]?.key;
  useEffect(() => {
    setSigning(({ made }) => ({ ...emptySigning, made }));
    setTexts(emptyText);
    setEdited(editor?.begin);
    setRedacted(noBoxes);
    setCropping(noCrop);
    setFormValues({});
    setProperties(undefined);
  }, [fileKey]);
  /** The part of a picture that was drawn, for the file and the shape it was drawn for. */
  const [drawnCrop, setDrawnCrop] = useState<{ readonly key: string; readonly box: Box }>();
  const [photo, setPhoto] = useState(idPhoto?.begin);
  useEffect(
    () =>
      idPhoto?.onAsked((asked) => {
        const { type } = model.state.job;
        if (type === 'working') return;
        // Back from a result, which was made for something else.
        if (type === 'done') model.edit();
        setPhoto((now) => now && idPhoto.choose(now, asked));
      }),
    [idPhoto, model],
  );
  const photoWork = photo && idPhoto?.work(photo);
  const crop =
    tool.run.cropsPicture === true
      ? cropOf(
          state,
          photoWork === undefined ? cropTarget(options) : photoTarget(photoWork),
          drawnCrop,
        )
      : undefined;
  const [picture, setPicture] = useState<PicturePixels>();
  const { asksPicture } = tool.run;
  const needsPicture =
    asksPicture !== undefined &&
    [asksPicture.is].flat().includes(String(options[asksPicture.option]));
  /** Undefined until something is changed. */
  const [properties, setProperties] = useState<DocumentProperties>();
  const shownProperties = properties ?? state.properties;
  /** Of the editor: the pages that were to be a file of their own, for another try. */
  const only = useRef<readonly number[]>(undefined);
  const start = (pagesOnly?: readonly number[]) => {
    const input = inputOf();
    only.current = pagesOnly;
    if (input === undefined) return;
    void model.start(options, pagesOnly === undefined ? input : { ...input, only: pagesOnly });
  };
  /** Of tables that were not found, their lines are left. */
  const startRows = () => {
    const rows = { ...options, what: 'rows' };
    setOptions(rows);
    void model.start(rows, {});
  };
  /** A copy without some kinds did not pass. The next one keeps them. */
  const startKeeping = (kinds: readonly Thing[]) => {
    const { inspection } = state;
    if (inspection === undefined) return;
    const kept = { ...options, ...Object.fromEntries(kinds.map((kind) => [kind, false])) };
    setOptions(kept);
    void model.start(kept, inspectInput(inspection, kept));
  };
  /** The same in the editor, whose pages and choices are still there. */
  const keepInEditor = (kinds: readonly Thing[]) => {
    const kept = edited && editor?.keeping(edited, kinds);
    if (kept === undefined || editor === undefined) return;
    setEdited(kept);
    const input = editor.input(kept);
    // A password has to be typed again.
    if (input === undefined) model.edit();
    else
      void model.start(
        options,
        only.current === undefined ? input : { ...input, only: only.current },
      );
  };
  /** Undefined when something is still missing, which the interface then says. */
  const inputOf = (): WorkInput | undefined => {
    if (archive !== undefined) {
      const entered = archive.input(options);
      return entered && { archive: entered };
    }
    if (tool.run.stage === 'sign') return { stamps: signingInput(signing) };
    if (tool.run.stage === 'text') return { stamps: textInput(texts) };
    if (editor !== undefined) return edited && editor.input(edited);
    if (tool.run.stage === 'form') return { formValues };
    if (tool.run.stage === 'crop') return { cropping };
    if (tool.run.stage === 'redact') {
      return { marks: redactMarks(redacted, state.pages?.shapes ?? []) };
    }
    if (tool.run.stage === 'inspect') {
      const { inspection } = state;
      return inspection === undefined ? undefined : inspectInput(inspection, options);
    }
    if (tool.run.editsProperties === true) {
      return shownProperties === undefined ? undefined : { properties: shownProperties };
    }
    if (tool.run.cropsPicture === true) {
      return crop && { crop: crop.box, ...(photoWork === undefined ? {} : { photo: photoWork }) };
    }
    if (tool.run.stage === 'header') return {};
    if (tool.run.stage === 'preview') return picture === undefined ? {} : { picture };
    if (tool.run.asksNewPassword !== true) return {};
    const password = newPassword.current?.take();
    return password === undefined ? undefined : { newPassword: password };
  };
  const problem = (): PageProblem | undefined => {
    switch (tool.run.stage) {
      case 'editor': {
        if (state.adding?.isOpening === true) return 'files.opening';
        const says = edited && editor?.problem(edited, state.pages, state.adding);
        return says === undefined ? undefined : { says };
      }
      case 'sign':
        return signing.placed.length === 0 ? 'sign.needsOne' : undefined;
      case 'text':
        return texts.items.length === 0 ? 'text.needsOne' : undefined;
      case 'redact':
        return redacted.boxes.length === 0 ? 'redact.needsOne' : undefined;
      case 'inspect':
        return inspectProblem(state.inspection, options);
      case 'header':
      case 'preview': {
        // A number is enough. The text around it is up to people.
        if (tool.run.numbersFiles === true) return undefined;
        const texts = tool.fields.filter(({ type }) => type === 'text').map(({ name }) => name);
        const count = state.pages?.items.length ?? 1;
        return stampProblem(options, texts, needsPicture, picture, count);
      }
      case 'crop': {
        if (state.pages === undefined) return undefined;
        const chosen = keptPages(state.pages, 'some').map(({ page }) => page);
        return cropProblem(cropping, marginsOf(options), state.pages.shapes, chosen);
      }
      case 'form':
      case 'letters':
      case 'word':
      case 'tables':
      case undefined:
        return (
          pageProblem(tool.run, state.pages) ??
          // A photo for a document is always made anew, in its size and as a JPG.
          (photoWork === undefined
            ? unchangedProblem(tool.run, state, options, crop?.box)
            : undefined)
        );
    }
  };
  const root = useRef<HTMLDivElement>(null);
  useFocusAfterJob(root, state);

  const { files, job, notice, pages } = state;
  const grid = tool.run.pages;

  const known = willDo(tool.run, state, options);
  const will = known && excel !== undefined ? { says: excel.willSay(options) } : known;

  const { t } = useLanguage();
  const isBeside = useIsBeside();
  /** For a language, before the file can be opened. */
  const waits = scan ?? wordScan;
  const isIdle = job.type === 'idle' || job.type === 'failed';
  const fills = fillsWindow(state);
  const onLook = useLookAtFile(model, files);
  const change = (some: OptionValues) => {
    if (some['format'] !== undefined) setHasFormat(true);
    setOptions((current) => ({ ...current, ...some, ...inStep(some, locale, tool.fields) }));
  };
  const list = (
    <FileList
      files={files}
      canReorder={tool.multiFile && files.length > 1 && archive === undefined}
      onMove={(from, to) => {
        model.move(from, to);
      }}
      onRemove={(key) => {
        model.remove(key);
      }}
      onUnlock={tool.multiFile ? (key, password) => void model.unlock(key, password) : undefined}
      onLook={onLook}
      pagesNow={tool.run.stage === 'editor' ? state.pages?.items.length : undefined}
      errorOf={archive?.errorOf}
      {...(tool.run.numbersFiles === true ? { numbers: numbersOf(state, options) } : {})}
    />
  );
  const firstPixels = files[0]?.state.type === 'ready' ? files[0].state.pixels : undefined;
  const panelWith = (between?: ComponentChildren) => (
    <OptionsPanel
      fields={tool.fields.filter(({ isHidden }) => isHidden !== true)}
      labels={labels.options}
      values={options}
      onChange={(name, value) => {
        change({ [name]: value });
      }}
    >
      {between}
    </OptionsPanel>
  );
  const panel =
    tool.run.operation === 'resize-image' ? (
      <ResizePanel
        fields={tool.fields}
        labels={labels.options}
        options={options}
        pixels={firstPixels}
        onOptions={change}
      />
    ) : (
      panelWith()
    );
  const gridOf = (
    { file }: FileEntry,
    of: PagesState,
    setup: PageGridSetup,
    beside?: ComponentChildren,
  ) => (
    <PageGrid
      pages={of}
      setup={setup}
      images={model.pageImages}
      name={isolate(file.name)}
      isAside={beside === undefined}
      onPartsBySize={(maxBytes, onProgress) => model.partsBySize(maxBytes, onProgress)}
      onEdit={(edit) => {
        model.editPages(edit);
      }}
    >
      {beside}
    </PageGrid>
  );
  /** The one file there is, for as long as it needs a password. There is nothing else to do then. */
  const locked = !tool.multiFile && files[0]?.state.type === 'locked' ? files[0] : undefined;
  const lockedState = locked?.state.type === 'locked' ? locked.state : undefined;
  const isCompare = tool.run.operation === 'compare';
  const onlyUnlocks = tool.run.operation === 'unlock';
  const unlock = async (key: string, password: string) => {
    await model.unlock(key, password);
    // One step: a file that opens is given back without its password at once.
    if (onlyUnlocks && model.state.files[0]?.state.type === 'ready') await model.start(options, {});
  };
  /** For work on all pages unless someone says otherwise, which few do. */
  const foldedGrid = (entry: FileEntry, of: PagesState, setup: PageGridSetup) => (
    <Fold
      name="pages"
      title={
        of.selected.size === 0 ? t('pages.onAll') : t('pages.onSome', { count: of.selected.size })
      }
    >
      {gridOf(entry, of, setup)}
    </Fold>
  );
  /** The tool with its page, and beside it whatever else can be chosen. */
  const stageTool = () => {
    const [first] = files;
    if (crop !== undefined && idPhoto !== undefined && photo !== undefined) {
      return (
        <idPhoto.Stage
          file={crop.file}
          pixels={crop.pixels}
          box={crop.box}
          isMoved={drawnCrop?.key === crop.key}
          onBox={(box) => {
            setDrawnCrop({ key: crop.key, box });
          }}
          state={photo}
          onState={setPhoto}
        />
      );
    }
    if (crop !== undefined) {
      return (
        <PictureCropStage
          {...crop}
          isMoved={drawnCrop?.key === crop.key}
          onBox={(box) => {
            setDrawnCrop({ key: crop.key, box });
          }}
          fields={tool.fields}
          labels={labels.options}
          options={options}
          onOption={(name, value) => {
            change({ [name]: value });
          }}
        />
      );
    }
    // Not open yet, or locked. The list of several files says which.
    if (pages === undefined || first === undefined) return tool.multiFile ? list : null;
    const which = grid !== undefined && foldedGrid(first, pages, grid);
    const common = { key: fileKey, model, pages };
    switch (tool.run.stage) {
      case 'sign':
        return <SignTool model={model} pages={pages} state={signing} onChange={setSigning} />;
      case 'text':
        return <TextTool {...common} form={state.form} state={texts} onChange={setTexts} />;
      case 'editor':
        return (
          editor !== undefined &&
          edited !== undefined && (
            <editor.Tool
              {...common}
              form={state.form}
              state={edited}
              onState={(by) => {
                setEdited((now) => now && by(now));
              }}
              onSave={start}
            />
          )
        );
      case 'redact':
        return (
          <RedactTool
            {...common}
            colour={String(options['colour'])}
            state={redacted}
            onChange={setRedacted}
          >
            {panel}
          </RedactTool>
        );
      case 'inspect':
        return (
          <InspectTool
            {...common}
            inspection={state.inspection}
            labels={labels.options}
            options={options}
            onOption={(thing, isWanted) => {
              change({ [thing]: isWanted });
            }}
          />
        );
      case 'letters':
        return (
          <LettersTool
            {...common}
            labels={labels}
            report={state.letters}
            share={state.lettersShare ?? 0}
          />
        );
      case 'word':
        return (
          <WordTool {...common} {...{ labels, before }} sight={state.word} scan={wordScan}>
            {tool.fields.length > 0 ? panel : undefined}
          </WordTool>
        );
      case 'tables':
        return (
          excel !== undefined && (
            <excel.Tool
              {...common}
              sight={state.tables}
              options={options}
              before={before}
              onRows={startRows}
            >
              {panel}
            </excel.Tool>
          )
        );
      case 'form':
        return (
          state.form !== undefined && (
            <FormFill
              {...common}
              form={state.form}
              values={formValues}
              onChange={(key, value) => {
                setFormValues((current) => ({ ...current, [key]: value }));
              }}
            >
              {panel}
            </FormFill>
          )
        );
      case 'crop':
        return (
          <CropStage
            {...common}
            state={cropping}
            onChange={setCropping}
            fields={tool.fields}
            labels={labels.options}
            options={options}
            onOptions={change}
          >
            {which}
          </CropStage>
        );
      case 'preview':
        return (
          <StampPreview
            {...common}
            options={options}
            picture={needsPicture ? picture : undefined}
            firstFile={files.length > 1 ? first.file.name : undefined}
          >
            {isBeside && tool.multiFile && list}
            {needsPicture && <StampPicture model={model} onPicture={setPicture} />}
            {panel}
            {which}
            {!isBeside && tool.multiFile && list}
          </StampPreview>
        );
      case 'header':
        return (
          <StampPreview
            {...common}
            options={options}
            picture={undefined}
            firstFile={undefined}
            over={(shape, texts) => (
              <HeaderSlots shape={shape} options={options} texts={texts} onOptions={change} />
            )}
          >
            <HeaderStarts options={options} onOptions={change} />
            <OptionsPanel
              // The texts are written on the page.
              fields={tool.fields.filter(({ type }) => type !== 'text')}
              labels={labels.options}
              values={options}
              onChange={(name, value) => {
                change({ [name]: value });
              }}
            />
          </StampPreview>
        );
      case undefined:
        return null;
    }
  };

  /** The other tools: the pages or the file, and beside it what can be chosen. */
  const plainTool = () => {
    const [first] = files;
    const sample = tool.run.operation === 'pdf-to-images' && pages !== undefined && (
      <SamplePage model={model} pages={pages} dpi={Number(options['dpi'])} />
    );
    // On a phone, what has to be decided comes first, and most people take all of the pages.
    if (!isBeside && sample !== false && grid !== undefined && first !== undefined) {
      return (
        <div class="workspace">
          <div class="workspace-side">
            {panel}
            {foldedGrid(first, pages, grid)}
            {sample}
          </div>
        </div>
      );
    }
    // On a phone, what has to be decided comes before the list, unless that is all there is.
    const isListFirst = tool.multiFile && (isBeside || tool.fields.length === 0);
    const side = (
      <>
        {isListFirst && list}
        {tool.run.asksNewPassword === true && <NewPassword handle={newPassword} />}
        {sample}
        {panel}
        {tool.run.editsProperties === true &&
          options['what'] !== 'remove' &&
          shownProperties !== undefined && (
            <PropertiesForm values={shownProperties} onChange={setProperties} />
          )}
        {tool.multiFile && !isListFirst && list}
      </>
    );
    if (grid !== undefined && pages !== undefined && first !== undefined) {
      return gridOf(first, pages, grid, side);
    }
    return (
      <Workspace
        stage={<FileView run={tool.run} model={model} files={files} options={options} />}
        side={side}
      />
    );
  };

  return (
    <div
      class="tool"
      data-fills={fills ? '' : undefined}
      data-empty={isIdle && files.length === 0 ? '' : undefined}
      data-compare={isCompare && isIdle ? '' : undefined}
      data-locked={locked !== undefined && isIdle ? '' : undefined}
      data-many={tool.multiFile && !hasStage(tool.run) ? '' : undefined}
      ref={root}
    >
      {/* Always there, so that screen readers hear its text when it comes. */}
      <div aria-live="polite" class="loading" data-on={state.isLoading === true}>
        {state.isLoading === true && <p>{t('files.loading')}</p>}
      </div>
      {job.type === 'working' && (
        <Working
          job={job}
          labels={labels}
          scan={scan ?? wordScan}
          onCancel={() => {
            model.cancel();
          }}
          onStop={() => {
            model.stop();
          }}
        />
      )}
      {job.type === 'done' && (
        <Result
          job={job}
          labels={labels}
          next={next}
          before={before}
          pages={pages}
          scan={scan}
          excel={excel}
          editor={editor}
          onRows={startRows}
          wordScan={wordScan}
          archive={archive}
          onChange={() => {
            model.edit();
          }}
          onRestart={() => {
            model.restart();
          }}
          model={model}
          onMark={(places) => {
            const shapes = pages?.shapes ?? [];
            const more = places.flatMap(({ page, boxes }) =>
              boxes.map((box) => ({ page, box: onPage(box, shapes[page]) })),
            );
            setRedacted((before) => addBoxes(before, more));
            model.edit();
          }}
          {...(idPhoto === undefined || photo === undefined ? {} : { idPhoto, photo })}
          onAsPictures={() => {
            void model.start({ ...options, rasterise: true });
          }}
        />
      )}
      {job.type === 'answered' && (
        <Answer
          model={model}
          report={job.report}
          labels={labels}
          scan={scan}
          before={before}
          excel={excel}
          editor={editor}
          onRows={startRows}
          wordScan={wordScan}
          archive={archive}
          onDecide={(decision) => {
            void model.start(options, { archive: decision });
          }}
          onKeep={
            job.report.type === 'finish' && (job.report.kinds ?? []).length > 0
              ? keepInEditor
              : job.report.type === 'inspect' &&
                  mayKeep(state.inspection, options, job.report.kinds ?? [])
                ? startKeeping
                : undefined
          }
          onChange={() => {
            model.edit();
          }}
          onRestart={() => {
            model.restart();
          }}
        />
      )}
      {isIdle && isCompare && (
        <CompareFiles
          model={model}
          files={files}
          accepts={tool.accepts}
          isOnlyNewer={isOnlyNewer}
          onOnlyNewer={setIsOnlyNewer}
          onLook={onLook}
        />
      )}
      {isIdle && scan !== undefined && files.length === 0 && (
        <scan.Languages isToolLost={state.notLoaded === true} />
      )}
      {isIdle && wordScan !== undefined && files.length === 0 && (
        <wordScan.Above isToolLost={state.notLoaded === true} />
      )}
      {isIdle && !isCompare && (
        <div class="source">
          <FilePicker
            accepts={tool.accepts}
            multiple={tool.multiFile}
            takesSeveral={tool.multiFile || scan !== undefined}
            isCompact={files.length > 0}
            onFiles={addFiles}
          />
          {/* Several files stand beside the page, and one in a line with the way to change it. */}
          {files.length > 0 && !(fills && tool.multiFile) && list}
        </div>
      )}
      {isIdle && files.length > 0 && (
        <>
          {isCompare ? null : locked !== undefined && lockedState !== undefined ? (
            <PasswordPrompt
              name={locked.file.name}
              state={lockedState}
              handle={onlyUnlocks ? prompt : undefined}
              onSubmit={(password) => void unlock(locked.key, password)}
            />
          ) : waits !== undefined && files[0]?.state.type === 'opening' ? (
            <waits.Waiting />
          ) : archive !== undefined ? (
            <archive.Work state={state} options={options} list={list} panel={panelWith} />
          ) : hasStage(tool.run) ? (
            stageTool()
          ) : (
            plainTool()
          )}
          <Start
            state={state}
            minFiles={tool.run.minFiles}
            maxFiles={tool.limits.maxFiles}
            pageProblem={problem()}
            // The tool says why itself, in a place that is there anyway.
            isBlocked={
              (tool.run.stage === 'form' && state.form?.kind !== 'fields') ||
              (tool.run.stage === 'letters' && (state.letters?.repairs ?? 0) === 0) ||
              (!readsScans && hasNothingToEdit(state.word)) ||
              excel?.isBlocked(state.tables, options) === true
            }
            comfortable={comfortable}
            text={labels.start}
            will={will}
            missing={
              isCompare ? (isOnlyNewer ? 'compare.needsOlder' : 'compare.needsNewer') : undefined
            }
            canUnlock={onlyUnlocks && lockedState?.isChecking === false}
            choice={
              editor !== undefined &&
              edited !== undefined && (
                <editor.AtSave
                  form={state.form}
                  state={edited}
                  onState={(by) => {
                    setEdited((now) => now && by(now));
                  }}
                />
              )
            }
            more={
              editor !== undefined &&
              edited !== undefined && (
                <editor.Finish
                  state={edited}
                  onState={(by) => {
                    setEdited((now) => now && by(now));
                  }}
                />
              )
            }
            onStart={
              locked === undefined
                ? () => {
                    start();
                  }
                : () => {
                    prompt.current?.submit();
                  }
            }
            files={
              !isBeside && grid?.choice === 'parts' && pages !== undefined ? (
                <FilesLine
                  pages={pages}
                  onEdit={(edit) => {
                    model.editPages(edit);
                  }}
                />
              ) : undefined
            }
          />
        </>
      )}
      <div class="says">
        <Problem
          job={job}
          isLost={state.notLoaded === true}
          errorOf={archive?.errorOf}
          onRetry={() => {
            // The button goes away with this.
            root.current?.querySelector<HTMLElement>('input[type=file]')?.focus();
            if (job.type === 'failed') start(only.current);
            else model.retry();
          }}
        />
        <Announcement
          notice={notice}
          maxBytes={maxBytes}
          multiple={tool.multiFile}
          choice={grid?.choice}
          firstOnly={scan?.firstOnly}
        />
      </div>
    </div>
  );
}

/** The first and last number of each file, as far as its pages and those before it are known. */
function numbersOf({ files }: ToolState, options: OptionValues) {
  const counts = files.map(({ state }) => (state.type === 'ready' ? state.pages : undefined));
  return batesFirsts(Number(options['start']), counts).map((first, index) => {
    const count = counts[index];
    if (first === undefined || count === undefined) return undefined;
    return [batesNumber(options, first), batesNumber(options, first + count - 1)] as const;
  });
}

const photoTarget = ({ size, dpi }: PhotoWork): CropTarget => ({
  ratio: size && size.width / size.height,
  isRound: false,
  ...(size === undefined ? {} : { size }),
  ...(dpi === undefined ? {} : { dpi }),
});

/** What to crop, and the box that stays: the one that was drawn, or as large as it can be. */
function cropOf(
  { files: [entry] }: ToolState,
  target: CropTarget,
  drawn: { readonly key: string; readonly box: Box } | undefined,
) {
  if (entry?.state.type !== 'ready' || entry.state.pixels === undefined) return undefined;
  const { file, state } = entry;
  const { pixels } = state;
  if (pixels === undefined || Number.isNaN(target.ratio)) return undefined;
  const key = `${entry.key} ${String(target.ratio)}`;
  const box = drawn?.key === key ? drawn.box : startCrop(pixels, target.ratio);
  return { key, file, pixels, target, box };
}

/** From shares of a page to its points. */
const onPage = (
  { x, y, width, height }: Box,
  shape: { readonly width: number; readonly height: number } = { width: 1, height: 1 },
): Box => ({
  x: x * shape.width,
  y: y * shape.height,
  width: width * shape.width,
  height: height * shape.height,
});

interface StartProps {
  readonly state: ToolState;
  readonly minFiles: number;
  readonly maxFiles: number | undefined;
  /** Why the pages as they are cannot be worked on yet. */
  readonly pageProblem: PageProblem | undefined;
  readonly isBlocked: boolean;
  readonly comfortable: ToolViewProps['comfortable'];
  readonly text: string;
  /** What it will do, in a few words. */
  readonly will: Will | undefined;
  /** Says which file is missing, where that matters. */
  readonly missing: 'compare.needsOlder' | 'compare.needsNewer' | undefined;
  /** It takes the password that is asked for, and goes on with it. */
  readonly canUnlock: boolean;
  /** Something to choose directly before it starts. */
  readonly choice: ComponentChildren;
  /** What most people leave alone, folded away after the button. */
  readonly more: ComponentChildren;
  readonly onStart: () => void;
  /** On a phone: what will be made, in one line above the button. */
  readonly files: ComponentChildren;
}

function Start({
  state: { files, adding },
  minFiles,
  maxFiles = Infinity,
  pageProblem: problem,
  isBlocked,
  comfortable,
  text,
  will,
  missing: missingSays,
  canUnlock,
  choice,
  more,
  onStart,
  files: filesLine,
}: StartProps) {
  const { t, parts } = useLanguage();
  const missing = minFiles - files.length;
  const extra = files.length - maxFiles;
  const hasProblem = files.some(({ state }) => state.type === 'failed' || state.type === 'locked');
  const isReady = files.every(({ state }) => state.type === 'ready');

  const bytes = files.reduce((sum, { file }) => sum + file.size, adding?.bytes ?? 0);
  const pages = files.reduce(
    (sum, { state }) => sum + (state.type === 'ready' ? state.pages : 0),
    0,
  );
  const isHeavy = bytes > comfortable.bytes || pages > comfortable.pages;
  const says = () => {
    if (files.some(({ state }) => state.type === 'failed' && state.code === 'not-loaded'))
      return null;
    if (missing > 0 && missingSays !== undefined) return t(missingSays);
    if (missing > 0) return <Parts of={parts('files.needMore', { count: missing })} />;
    if (extra > 0) return <Parts of={parts('files.tooMany', { count: extra })} />;
    if (hasProblem && files.length === 1) {
      return t(files[0]?.state.type === 'locked' ? 'password.enter' : 'files.chooseOther');
    }
    if (hasProblem) return t('files.fixFirst');
    if (problem !== undefined) return typeof problem === 'object' ? problem.says : t(problem);
    if (will === undefined || isBlocked) return null;
    if ('says' in will) return will.says;
    return 'count' in will ? <Parts of={parts(will.key, { count: will.count })} /> : t(will.key);
  };
  return (
    <div class="start" data-lists-files={filesLine !== undefined}>
      {isHeavy && <p class="warning">{t('files.heavy')}</p>}
      {filesLine}
      {choice}
      <button
        type="button"
        class="button"
        data-kind="main"
        data-action="start"
        disabled={
          !canUnlock && (missing > 0 || extra > 0 || !isReady || isBlocked || problem !== undefined)
        }
        onClick={onStart}
      >
        {text}
      </button>
      {more}
      {/* Always one line, so that the button does not move when it changes. */}
      <p class="hint start-says">{says()}</p>
    </div>
  );
}

interface ProblemProps {
  readonly job: JobState;
  /** Something that the tool needs did not arrive. */
  readonly isLost: boolean;
  readonly errorOf: ArchiveMode['errorOf'] | undefined;
  readonly onRetry: () => void;
}

function Problem({ job, isLost, errorOf, onRetry }: ProblemProps) {
  const { t } = useLanguage();
  const code = job.type === 'failed' ? job.code : isLost ? 'not-loaded' : undefined;
  return (
    <>
      <div role="alert">
        {code !== undefined && (
          <p class="problem">
            {code === 'not-loaded' ? t('tool.notStarted') : (errorOf?.(code) ?? t(`error.${code}`))}
          </p>
        )}
      </div>
      {code === 'not-loaded' && (
        <button
          type="button"
          class="button"
          data-kind="plain"
          data-action="retry"
          onClick={onRetry}
        >
          {t('tool.retry')}
        </button>
      )}
    </>
  );
}

/** Always present, because screen readers only follow a region that was there before its text. */
interface AnnouncementProps {
  readonly notice: Notice | undefined;
  readonly maxBytes: number;
  readonly multiple: boolean;
  readonly choice: PageChoice | undefined;
  readonly firstOnly: string | undefined;
}

function Announcement(props: AnnouncementProps) {
  const { notice } = props;
  // Everyone can see that a file moved. Why something did not happen has to be said.
  const isVisible =
    notice?.type === 'too-large' ||
    notice?.type === 'cancelled' ||
    (notice?.type === 'added' && (notice.wrongType !== undefined || notice.isFirstOnly === true));
  return (
    <p role="status" class={isVisible ? 'notice' : 'visually-hidden'}>
      {notice !== undefined && <NoticeText {...props} notice={notice} />}
    </p>
  );
}

function NoticeText({
  notice,
  maxBytes,
  multiple,
  choice,
  firstOnly,
}: AnnouncementProps & { notice: Notice }) {
  const { locale, t, parts } = useLanguage();
  switch (notice.type) {
    case 'pages':
      return <PageNoticeText change={notice.change} isRemoval={choice === 'remove'} />;
    case 'added': {
      const { count, wrongType, isFirstOnly } = notice;
      return (
        <>
          {count > 0 && <Parts of={parts('files.added', { count })} />}
          {count > 0 && wrongType !== undefined && ' '}
          {wrongType !== undefined && <Parts of={parts('files.wrongType', { count: wrongType })} />}
          {isFirstOnly === true && ` ${firstOnly ?? ''}`}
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
  const isBusy = ['working', 'done', 'answered'].includes(job.type);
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
    case 'removed':
      if (change.page !== undefined) {
        const { page, isRemoved } = change;
        return <>{t(isRemoved ? 'pages.marked' : 'pages.unmarked', { page })}</>;
      }
      return (
        <>{t(change.isRemoved ? 'pages.removed' : 'pages.restored', { count: change.count })}</>
      );
    case 'last-page':
      return <>{t('pages.keepOne')}</>;
    case 'part-page': {
      const { page, part, isAdded, moved = 0 } = change;
      const said = t(isAdded ? 'parts.added' : 'parts.taken', { page, part });
      return <>{moved > 0 ? `${said} ${t('parts.fromOthers', { count: moved })}` : said}</>;
    }
    case 'part-pages': {
      const said = t('parts.run', { count: change.count, part: change.part });
      const { moved } = change;
      return <>{moved > 0 ? `${said} ${t('parts.fromOthers', { count: moved })}` : said}</>;
    }
    case 'part-new': {
      const said = t('parts.new', { part: change.part });
      const { moved } = change;
      return <>{moved > 0 ? `${said} ${t('parts.fromOthers', { count: moved })}` : said}</>;
    }
    case 'part-active':
      return <>{t('parts.activeNow', { part: change.part })}</>;
    case 'part-deleted':
      return <>{t('parts.deleted', { part: change.part })}</>;
    case 'part-placed':
      return <>{t('parts.placed', { part: change.part, position: change.position })}</>;
    case 'parts-made':
      return <>{t('parts.made', { count: change.count })}</>;
    case 'parts-cleared':
      return <>{t('parts.cleared')}</>;
    case 'cuts-removed':
      return <>{t('parts.cutsRemoved')}</>;
    case 'undone':
      return <>{t('pages.undone')}</>;
    case 'redone':
      return <>{t('pages.redone')}</>;
    case 'reset':
      return <>{t('pages.wasReset')}</>;
  }
}

type PageProblem =
  | UnchangedProblem
  | SplitProblem
  | 'pages.chooseSome'
  | 'pages.markSome'
  | 'pages.keepOne'
  | 'files.opening'
  | StampProblem
  | CropProblem
  | 'sign.needsOne'
  | 'text.needsOne'
  | 'redact.needsOne'
  | InspectProblem
  /** Of a tool that says it with its own texts. */
  | { readonly says: string };

function pageProblem(run: ToolRunner, pages: PagesState | undefined): PageProblem | undefined {
  if (run.pages === undefined || pages === undefined) return undefined;
  const chosen = pages.selected.size;
  switch (run.pages.choice) {
    case 'parts':
      return splitProblem(pages.plan, pages.items.length);
    case 'keep':
      return chosen === 0 ? 'pages.chooseSome' : undefined;
    case 'remove':
      if (chosen === 0) return 'pages.markSome';
      return chosen === pages.items.length ? 'pages.keepOne' : undefined;
    case 'act':
    case 'some':
      return undefined;
  }
}
