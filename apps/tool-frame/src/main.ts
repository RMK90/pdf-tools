import {
  listen,
  parseShellMessage,
  send,
  stepHeight,
  type ChooseMessage,
  type FrameMessage,
  type InitMessage,
} from '@pdf-tools/frame-protocol';
import { isLocale, locales, useCatalogue, type Locale } from '@pdf-tools/i18n/words';
import type { EngineSession } from '@pdf-tools/pdf-core';
import {
  boldTextFonts,
  startEngine,
  textFonts,
  type EngineKind,
} from '@pdf-tools/pdf-core/browser';
import type { FrameText, FrameTool } from '@pdf-tools/tools';
import { fillsWindow, mountTool, unmountTool, type IdPhotoMode } from '@pdf-tools/ui';
import type { Outside } from '@pdf-tools/ui/editor.tsx';
import { loadWords } from 'virtual:words';
import { askedSize } from './asked-size.ts';
import { needsStages } from './needs-stages.ts';
import { nextTools } from './next.ts';
import { readStampPicture } from './pictures/decode.ts';
import { look, prepareLook } from './pictures/look.ts';
import { pageFonts } from './page-fonts.ts';
import { operations } from './operations.ts';
import { statusOf } from './status.ts';
import { stampPlanners, type StampPlanner } from './stamping.ts';
import { scheduleWarmUp, warmUpPage } from './warm-up.ts';
import { Workspace } from './workspace.ts';
import '@pdf-tools/ui/tokens.css';
import '@pdf-tools/ui/fonts.css';
import '@pdf-tools/ui/parts.css';
import '@pdf-tools/ui/components.css';
import '@pdf-tools/ui/workspace.css';
import './page.css';

const html = document.documentElement;
/** The build writes the list wherever this name stands, so it stands here only. */
const tools: readonly FrameTool[] = __TOOLS__;

const takesPictures = ({ accepts }: FrameTool) =>
  accepts.every((type) => type.startsWith('image/'));

function placeOfTool(): Element {
  const root = document.querySelector('#tool');
  if (root === null) throw new Error('The page has no place for the tool');
  return root;
}

type Scan = ReturnType<typeof import('./scan/index.ts').startScan>;
type WordScan = ReturnType<typeof import('./scan/word.ts').startWordScan>;

type Excel = ReturnType<typeof import('./excel/index.ts').startExcel>;
type Editor = ReturnType<typeof import('./editor/index.ts').startEditor>;
type Archives = import('./archives/index.ts').Archives;
type Stages = typeof import('@pdf-tools/ui/stages.tsx');

/** Which page of the tool it is, as the shell says. */
type Page = Pick<InitMessage, 'variant' | 'perf' | 'size'> & {
  readonly idPhoto?: IdPhotoMode | undefined;
  readonly scan?: Scan | undefined;
  readonly excel?: Excel | undefined;
  readonly editor?: Editor | undefined;
  readonly wordScan?: WordScan | undefined;
  readonly archives?: Archives | undefined;
  readonly stages?: Stages | undefined;
};

/** The one language of the page, and what every tool says in it. */
interface Language {
  readonly locale: Locale;
  readonly texts: Readonly<Record<string, FrameText>>;
}

function textOf({ texts, locale }: Language, tool: string): FrameText {
  const text = texts[tool];
  if (text === undefined) throw new Error(`The tool "${tool}" has no text for "${locale}"`);
  return text;
}

/** What was clicked last in a table of the page around the frame, and who wants to know. */
let asked: ChooseMessage | undefined;
const askedListeners = new Set<(message: ChooseMessage) => void>();
const onAsked = (listener: (message: ChooseMessage) => void) => {
  askedListeners.add(listener);
  if (asked !== undefined) listener(asked);
  return () => askedListeners.delete(listener);
};
/** What is made can be printed as a sheet. There is one tool in the frame at a time. */
let shown: Workspace | undefined;

/** For the pages that crop for a document or a form. Nothing of it is in a build without them. */
async function idPhotoOf(
  tool: FrameTool,
  { locale }: Language,
  variant: string | undefined,
): Promise<IdPhotoMode | undefined> {
  if (!__ID_PHOTO__ || variant === undefined) return undefined;
  const { idPhotos = {} } = tool;
  const start = Object.hasOwn(idPhotos, variant) ? idPhotos[variant] : undefined;
  if (start === undefined) return undefined;
  const { loadIdPhoto } = await import('./id-photo.ts');
  return loadIdPhoto(locale, start, () => shown?.results() ?? [], onAsked);
}

/** For the tool that reads scans. Nothing of it is in a build without that tool. */
async function scanOf({ id, run }: FrameTool, language: Language): Promise<Scan | undefined> {
  if (!__SCANS__ || run.recognises !== true) return undefined;
  const { startScan } = await import('./scan/index.ts');
  const { locale } = language;
  const all = Object.keys(locales).filter(isLocale);
  return startScan(locale, textOf(language, id).labels, all);
}

/** For the tool that makes Excel files. Nothing of it is in a build without that tool. */
async function excelOf(
  { id, run }: FrameTool,
  language: Language,
  scan?: WordScan,
): Promise<Excel | undefined> {
  if (!__EXCEL__ || run.operation !== 'pdf-to-excel') return undefined;
  const { startExcel } = await import('./excel/index.ts');
  return startExcel(language.locale, textOf(language, id).labels, scan);
}

/** For the tool that does several kinds of work on one file. Nothing of it is in a build without it. */
async function editorOf({ id, run }: FrameTool, language: Language): Promise<Editor | undefined> {
  if (!__EDITOR__ || run.stage !== 'editor' || run.pages === undefined) return undefined;
  const { startEditor } = await import('./editor/index.ts');
  const other = (name: string) => ({
    fields: findTool(name)?.fields ?? [],
    labels: textOf(language, name).labels.options,
  });
  const others = { inspect: other('inspect'), zip: other('zip') };
  return startEditor(language.locale, textOf(language, id).labels, run.pages, others, outside);
}

/** For the tool that writes Word files, and the page of Excel files for scans, in a build that can read them. */
async function wordScanOf(
  { id, run, scans = [] }: FrameTool,
  language: Language,
  variant: string | undefined,
): Promise<WordScan | undefined> {
  if (!__SCANS__ || scans.length === 0) return undefined;
  const isFixed = variant !== undefined && scans.includes(variant);
  // Its own page says that it reads no scans, and leads to the one that does.
  if (run.operation === 'pdf-to-excel' && !isFixed) return undefined;
  const { startWordScan } = await import('./scan/word.ts');
  const reader = tools.find((tool) => tool.run.recognises === true);
  const ordinary = operations['pdf-to-word'];
  if (reader === undefined || 'local' in ordinary) throw new Error('Nothing here reads scans');
  return startWordScan({
    locale: language.locale,
    labels: textOf(language, id).labels,
    reader: textOf(language, reader.id).labels,
    all: Object.keys(locales).filter(isLocale),
    isFixed,
    ordinary,
  });
}

/** For the tools that work on a large page or picture. */
const stagesOf = async ({ run }: FrameTool): Promise<Stages | undefined> =>
  needsStages(run) ? import('@pdf-tools/ui/stages.tsx') : undefined;

/** For the tools with ZIP files. Nothing of them is in a build without them. */
async function archivesOf(tool: FrameTool, language: Language): Promise<Archives | undefined> {
  if (!__ARCHIVES__ || tool.run.archives !== true) return undefined;
  const { startArchives } = await import('./archives/index.ts');
  return startArchives(tool, {
    locale: language.locale,
    labels: textOf(language, tool.id).labels,
    inspect: findTool('inspect')?.fields ?? [],
    maxBytes: Math.min(tool.limits.maxBytes, __LIMITS__.refuseAboveBytes),
  });
}

/** The work of a tool, whose code may have come with the rest of it. */
function operationOf({ run }: FrameTool, { scan, excel, editor, archives }: Page) {
  if (editor !== undefined) return editor.setup.operate;
  // Its name is not said, so that a build without it does not hold it.
  const operation = run.operation as Exclude<typeof run.operation, 'edit-pdf'>;
  const operate =
    operation === 'ocr'
      ? scan?.setup.operate
      : operation === 'pdf-to-excel'
        ? excel?.setup.operate
        : operation === 'zip' || operation === 'unzip'
          ? archives?.setup.operate
          : operations[operation];
  if (operate === undefined) throw new Error('The code of the tool was not loaded');
  return operate;
}

/** Shows a tool in the frame. */
function show(page: FrameTool, language: Language, own: Page): Workspace {
  const { variant, perf, idPhoto, scan, excel, editor, wordScan, archives } = own;
  const { locale } = language;
  const next = variant === undefined ? undefined : page.idPhotos?.[variant]?.next;
  const tool = idPhoto === undefined || next === undefined ? page : { ...page, next };
  const root = placeOfTool();
  const maxBytes = Math.min(tool.limits.maxBytes, __LIMITS__.refuseAboveBytes);
  let session: EngineSession | undefined;
  const workspace = new Workspace({
    accepts: tool.accepts,
    multiFile: tool.multiFile,
    showsPages:
      tool.run.pages !== undefined ? 'grid' : tool.run.stage !== undefined ? 'stage' : 'none',
    takesDamaged: tool.run.takesDamaged === true,
    readsForm: ['form', 'text', 'editor'].includes(tool.run.stage ?? ''),
    inspects: tool.run.stage === 'inspect',
    readsLetters: tool.run.stage === 'letters',
    looksForWord: tool.run.stage === 'word',
    readsProperties: tool.run.editsProperties === true,
    ...(tool.run.writesText === true ? { textFonts: fontsFor(tool.run) } : {}),
    readStampPicture,
    planStamps:
      tool.run.stage === 'preview' || tool.run.stage === 'header'
        ? plannerOf(tool.run.operation)
        : undefined,
    maxBytes,
    operate: operationOf(tool, own),
    ...scan?.setup,
    ...wordScan?.setup,
    // For a page of Excel files that reads scans, it has the work of both.
    ...excel?.setup,
    ...archives?.setup,
    ...editor?.setup,
    // The diagnostics ask about the one that runs now.
    startEngine: () => (session = editor?.setup.startEngine() ?? startEngine(engineFor(tool.run))),
    ...(takesPictures(tool) ? { readPicture: look } : {}),
  });
  if (takesPictures(tool)) {
    void prepareLook();
  }
  // Phones have less memory for a page than computers. They are told by how they are operated.
  const isPhone = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const { desktop, mobile } = __LIMITS__;
  mountTool(root, {
    tool,
    labels: textOf(language, tool.id).labels,
    model: workspace,
    locale,
    maxBytes,
    comfortable: { bytes: (isPhone ? mobile : desktop).bytes, pages: desktop.pages },
    // The shell names the page it is. Only a variant the registry knows is used.
    preset:
      variant !== undefined && Object.hasOwn(tool.variants, variant)
        ? tool.variants[variant]
        : askedSize(own.size, tool),
    next: {
      offered: () =>
        nextTools(
          tool,
          tools,
          workspace.results().map(({ type }) => type),
        ).map(({ id, icon }) => ({ id, name: textOf(language, id).name, ...(icon && { icon }) })),
      open: (id) => {
        goOn(workspace, id, language);
      },
    },
    before: {
      nameOf: (id) =>
        tool.before?.includes(id) === true && findTool(id) !== undefined
          ? textOf(language, id).name
          : undefined,
      open: (id) => {
        goOn(workspace, id, language, workspace.chosen());
      },
    },
    idPhoto,
    scan: scan?.mode,
    excel: excel?.mode,
    editor: editor?.mode,
    wordScan: wordScan?.mode,
    archive: archives?.mode,
    stages: own.stages,
  });
  shown = workspace;
  // The condition is known while building, so that no build for production holds the panel.
  if (__DIAGNOSTICS__ && perf === true) {
    void import('./diagnostics/index.ts').then(({ showDiagnostics }) => {
      showDiagnostics(locale, workspace, () => session);
    });
  }
  scheduleWarmUp(warmUpPage(root), () => {
    void workspace.warmUp();
    // Somebody who was quick has a file already, and then this would come in its way.
    if (workspace.state.files.length === 0) warmUpLetters();
  });
  return workspace;
}

/**
 * Lets the browser find the letters of the labels while the page is at rest. An empty tool has none in this
 * weight, and looking for them in the moment in which a file is opened held a phone up (bench:mobile).
 */
function warmUpLetters(): void {
  const { fontFamily, fontSize } = getComputedStyle(document.body);
  const weight = getComputedStyle(html).getPropertyValue('--weight-strong');
  const pen = document.createElement('canvas').getContext('2d');
  if (pen === null) return;
  pen.font = `${weight} ${fontSize} ${fontFamily}`;
  // Each letter once, as the labels of this language have them.
  pen.measureText([...new Set(document.title)].join(''));
}

/** Bold is as much again to load, so only tools that offer it do. */
function fontsFor({ stage, offersBold }: FrameTool['run']) {
  // People type on the page there, in the letters of the file.
  if (stage === 'text' || stage === 'editor') return pageFonts;
  return offersBold === true ? boldTextFonts : textFonts;
}

const engineFor = ({ needsMoreEngine, needsTextEngine }: FrameTool['run']): EngineKind =>
  needsTextEngine === true ? 'text' : needsMoreEngine === true ? 'more' : 'small';

const plannerOf = (operation: string): StampPlanner | undefined =>
  Object.entries(stampPlanners).find(([name]) => name === operation)?.[1];

const findTool = (id: string) => tools.find((tool) => tool.id === id);

/** The Back button of the browser was pressed while a tool had the whole window. */
const backListeners = new Set<() => void>();
/** This page was loaded again while a file was open. */
let isLost = false;

/** What the editor asks the page around it. Nothing of this says anything about a file. */
const outside: Outside = {
  goHome: () => {
    tellShell({ type: 'home' });
  },
  onBack: (listener) => {
    backListeners.add(listener);
    return () => {
      backListeners.delete(listener);
    };
  },
  get isLost() {
    return isLost;
  },
};

// This origin only serves the frame. Opened as a page, it leads to the page of the same tool.
if (window.parent === window) location.replace(new URL(location.pathname, __SHELL_ORIGIN__));
else waitForShell();

/** In a frame, the page around it says which tool to show, once. */
function waitForShell(): void {
  let isShown = false;
  listen({
    target: window,
    source: () => window.parent,
    origin: __SHELL_ORIGIN__,
    parse: parseShellMessage,
    onMessage(message) {
      if (message.type === 'choose') {
        asked = message;
        for (const tell of askedListeners) tell(message);
        return;
      }
      if (message.type === 'back') {
        for (const tell of backListeners) tell();
        return;
      }
      const { locale } = message;
      const isCard = __OPEN_FILE__ && message.tool === 'open-file';
      const tool = isCard ? undefined : findTool(message.tool);
      // Once a tool is in use, a script on the shell page must not be able to reset it.
      const load = isLocale(locale) ? loadWords[locale] : undefined;
      if (isShown || !isLocale(locale) || load === undefined) return;
      if (tool === undefined && !isCard) return;
      isShown = true;
      isLost = message.lost === true;

      html.lang = locale;
      html.dir = locales[locale].dir;
      // The page asks for these words by itself, see "vite.config.ts". If they cannot be loaded, the
      // frame says nothing, and the page around it offers to try again.
      void load().then(async ({ catalogue, texts }) => {
        useCatalogue(locale, catalogue);
        const language = { locale, texts };
        if (tool === undefined) {
          await showCard(language);
          return;
        }
        const idPhoto = await idPhotoOf(tool, language, message.variant);
        const scan = await scanOf(tool, language);
        const wordScan = await wordScanOf(tool, language, message.variant);
        const excel = await excelOf(tool, language, wordScan);
        const editor = await editorOf(tool, language);
        const archives = await archivesOf(tool, language);
        const stages = await stagesOf(tool);
        const own = { idPhoto, scan, excel, editor, wordScan, archives, stages };
        start(tool, language, { ...message, ...own });
        loadStages();
      });
    },
  });
}

/** A result can go on to a tool with a large page, and nothing is asked for while a file is open. */
function loadStages(): void {
  import('@pdf-tools/ui/stages.tsx').catch(() => {
    // Whoever goes on to such a tool asks for it again.
  });
}

/** The card "Open a file" of the home page. Nothing of it is in a build without that page. */
async function showCard(language: Language): Promise<void> {
  if (!__OPEN_FILE__) return;
  const root = placeOfTool();
  const { startOpenFile } = await import('./open-file/index.ts');
  await startOpenFile(root, {
    locale: language.locale,
    tools,
    maxBytes: __LIMITS__.refuseAboveBytes,
    prepare: () =>
      Promise.all([import('./editor/index.ts'), import('@pdf-tools/ui/stages.tsx'), pageFonts()]),
    open: (id, files, own) => {
      void openTool(id, language, files, own);
    },
    release: () => {
      tellShell({ type: 'release' });
    },
  });
  // The page around the frame waits for a sign of life, and hears the same whatever is opened here.
  tellShell({ type: 'status', status: 'idle' });
}

/** Ends the messages about the tool that is shown now. */
let stopReports = () => {};

function start(tool: FrameTool, language: Language, message: Page): Workspace {
  document.title = textOf(language, tool.id).h1;
  const workspace = show(tool, language, message);
  const stops = [reportStatus(workspace), reportHeight(workspace, message)];
  stopReports = () => {
    for (const stop of stops) stop();
  };
  return workspace;
}

/**
 * Goes on in another tool, with the result or with the file that was chosen, because a person clicked its
 * name here. The files go from one tool to the other in the memory of this page and are stored nowhere. The
 * page around the frame hears only which tool it is, to show its texts. This tool ends when all that the other
 * one needs is here: if something does not arrive, the result is still there, and the button to try again.
 */
function goOn(
  from: Workspace,
  id: string,
  language: Language,
  files: readonly File[] = from.results(),
): void {
  if (isGoingOn || findTool(id) === undefined || files.length === 0) return;
  isGoingOn = true;
  const leave = () => {
    stopReports();
    from.end();
    unmountTool(placeOfTool());
  };
  openTool(id, language, files, { leave })
    .catch(() => {
      // Nothing has changed on the screen.
    })
    .finally(() => {
      isGoingOn = false;
    });
}

/** Somebody has clicked the name of a tool, and what it needs is on its way. */
let isGoingOn = false;

/** Which page of the tool it is, if not the tool itself, and what the page around the frame calls it. */
interface Opened {
  readonly variant?: string | undefined;
  readonly said?: string;
  /** Ends the tool before, once this one can start. */
  readonly leave?: () => void;
}

/** Starts a tool with files in the empty frame, and tells the page around it which one. */
async function openTool(
  id: string,
  language: Language,
  files: readonly File[],
  { variant, said = id, leave }: Opened = {},
): Promise<void> {
  const tool = findTool(id);
  if (tool === undefined) return;
  const own = await followingPage(tool, language, variant);
  leave?.();
  const root = placeOfTool();
  tellShell({ type: 'open', tool: said });
  const next = start(tool, language, own);
  // Nothing is loaded while a file is open, and these load a language first.
  if (tool.run.recognises !== true && own.wordScan === undefined) next.add(files);
  // The button that was clicked is gone.
  root.querySelector<HTMLElement>('input[type=file]')?.focus();
}

/** What a tool needs beside the files that it gets. */
async function followingPage(
  tool: FrameTool,
  language: Language,
  variant: string | undefined,
): Promise<Page> {
  return {
    ...(variant === undefined ? {} : { variant }),
    idPhoto: await idPhotoOf(tool, language, variant),
    scan: await scanOf(tool, language),
    // Whether the file is a scan is asked before there is one.
    wordScan: variant === undefined ? undefined : await wordScanOf(tool, language, variant),
    excel: await excelOf(tool, language),
    editor: await editorOf(tool, language),
    archives: await archivesOf(tool, language),
    stages: await stagesOf(tool),
  };
}

const tellShell = (message: FrameMessage) => {
  send(window.parent, __SHELL_ORIGIN__, message);
};

/** Sends a status only when it changes, so that the shell cannot count what people do. */
function reportStatus(workspace: Workspace): () => void {
  let last = '';
  const report = () => {
    const status = statusOf(workspace.state);
    if (JSON.stringify(status) === last) return;
    last = JSON.stringify(status);
    tellShell(status);
  };
  const stop = workspace.subscribe(report);
  report();
  return stop;
}

/**
 * The frame grows with the list and shrinks only when the list is empty. Otherwise the page around
 * it would jump under the pointer whenever a file goes or the work begins. The empty tool has the
 * same height everywhere, which the shell knows, so it is sent as zero. A tool with a file takes the
 * window instead. Whoever ticks that a file is a scan sees the languages, before there is a file.
 */
function reportHeight(
  workspace: Workspace,
  { perf: hasPanel, wordScan, editor }: Page,
): () => void {
  let last: number | 'fill' = 0;
  const report = () => {
    // Below the empty tool, the panel of measurements needs room too.
    const hasNoFile = workspace.state.files.length === 0;
    const isChoosing = wordScan?.showsLanguages() === true && hasNoFile;
    const isEmpty =
      !(__DIAGNOSTICS__ && hasPanel === true) &&
      !isChoosing &&
      hasNoFile &&
      workspace.state.job.type === 'idle' &&
      // So does the sentence that the tool did not load, with its button.
      workspace.state.notLoaded !== true;
    if (fillsWindow(workspace.state)) {
      // The editor takes all of the window, and the others the height of it within the page.
      if (last !== 'fill') tellShell({ type: editor === undefined ? 'fill' : 'window' });
      last = 'fill';
      return;
    }
    const height = isEmpty ? 0 : stepHeight(html.getBoundingClientRect().height);
    // After a file, the languages stand in an empty tool again.
    const now = last !== 'fill' ? last : isChoosing ? 0 : window.innerHeight;
    if (height === last || (height <= now && !isEmpty)) return;
    last = height;
    tellShell({ type: 'height', height });
  };
  const observer = new ResizeObserver(report);
  observer.observe(html);
  const stop = workspace.subscribe(report);
  return () => {
    observer.disconnect();
    stop();
  };
}
