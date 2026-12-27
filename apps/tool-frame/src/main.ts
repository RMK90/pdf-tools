import {
  listen,
  parseShellMessage,
  send,
  stepHeight,
  type FrameMessage,
  type ShellMessage,
} from '@pdf-tools/frame-protocol';
import { isLocale, locales, useCatalogue, type Locale } from '@pdf-tools/i18n/words';
import type { EngineSession } from '@pdf-tools/pdf-core';
import { boldTextFonts, startEngine, textFonts } from '@pdf-tools/pdf-core/browser';
import type { FrameText, FrameTool } from '@pdf-tools/tools';
import { fillsWindow, mountTool, unmountTool } from '@pdf-tools/ui';
import { loadWords } from 'virtual:words';
import { nextTools } from './next.ts';
import { readStampPicture } from './pictures/decode.ts';
import { pageFonts } from './page-fonts.ts';
import { operations } from './operations.ts';
import { statusOf } from './status.ts';
import { stampPlanners, type StampPlanner } from './stamping.ts';
import { scheduleWarmUp, warmUpPage } from './warm-up.ts';
import { Workspace } from './workspace.ts';
import '@pdf-tools/ui/tokens.css';
import '@pdf-tools/ui/fonts.css';
import '@pdf-tools/ui/components.css';
import '@pdf-tools/ui/workspace.css';
import './page.css';

const page = document.documentElement;
/** The build writes the list wherever this name stands, so it stands here only. */
const tools: readonly FrameTool[] = __TOOLS__;

const takesPictures = ({ accepts }: FrameTool) =>
  accepts.every((type) => type.startsWith('image/'));

function placeOfTool(): Element {
  const root = document.querySelector('#tool');
  if (root === null) throw new Error('The page has no place for the tool');
  return root;
}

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

/** Shows a tool in the frame. */
function show(
  tool: FrameTool,
  language: Language,
  { variant, perf }: Pick<ShellMessage, 'variant' | 'perf'>,
): Workspace {
  const { locale } = language;
  const root = placeOfTool();
  const maxBytes = Math.min(tool.limits.maxBytes, __LIMITS__.refuseAboveBytes);
  let session: EngineSession | undefined;
  const workspace = new Workspace({
    accepts: tool.accepts,
    multiFile: tool.multiFile,
    showsPages:
      tool.run.pages !== undefined ? 'grid' : tool.run.stage !== undefined ? 'stage' : 'none',
    takesDamaged: tool.run.takesDamaged === true,
    readsForm: tool.run.stage === 'form' || tool.run.stage === 'text',
    readsProperties: tool.run.editsProperties === true,
    ...(tool.run.writesText === true ? { textFonts: fontsFor(tool.run) } : {}),
    readStampPicture,
    planStamps:
      tool.run.stage === 'preview' || tool.run.stage === 'header'
        ? plannerOf(tool.run.operation)
        : undefined,
    maxBytes,
    startEngine: () => (session = startEngine({ withMore: tool.run.needsMoreEngine === true })),
    operate: operations[tool.run.operation],
    ...(takesPictures(tool)
      ? { readPicture: async (file: File) => (await import('./pictures/look.ts')).look(file) }
      : {}),
  });
  if (takesPictures(tool)) {
    void import('./pictures/look.ts').then(({ prepareLook }) => prepareLook());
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
        : undefined,
    next: {
      offered: () =>
        nextTools(
          tool,
          tools,
          workspace.results().map(({ type }) => type),
        ).map(({ id }) => ({ id, name: textOf(language, id).name })),
      open: (id) => {
        goOn(workspace, id, language);
      },
    },
  });
  // The condition is known while building, so that no build for production holds the panel.
  if (__DIAGNOSTICS__ && perf === true) {
    void import('./diagnostics/index.ts').then(({ showDiagnostics }) => {
      showDiagnostics(locale, workspace, () => session);
    });
  }
  scheduleWarmUp(warmUpPage(root), () => void workspace.warmUp());
  return workspace;
}

/** Bold is as much again to load, so only tools that offer it do. */
function fontsFor({ stage, offersBold }: FrameTool['run']) {
  // People type on the page there, in the letters of the file.
  if (stage === 'text') return pageFonts;
  return offersBold === true ? boldTextFonts : textFonts;
}

const plannerOf = (operation: string): StampPlanner | undefined =>
  Object.entries(stampPlanners).find(([name]) => name === operation)?.[1];

const findTool = (id: string) => tools.find((tool) => tool.id === id);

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
      const { locale } = message;
      const tool = findTool(message.tool);
      // Once a tool is in use, a script on the shell page must not be able to reset it.
      const load = isLocale(locale) ? loadWords[locale] : undefined;
      if (isShown || !isLocale(locale) || load === undefined || tool === undefined) return;
      isShown = true;

      page.lang = locale;
      page.dir = locales[locale].dir;
      // The page asks for these words by itself, see "vite.config.ts". If they cannot be loaded, the
      // frame says nothing, and the page around it offers to try again.
      void load().then(({ catalogue, texts }) => {
        useCatalogue(locale, catalogue);
        start(tool, { locale, texts }, message);
      });
    },
  });
}

/** Ends the messages about the tool that is shown now. */
let stopReports = () => {};

function start(
  tool: FrameTool,
  language: Language,
  message: Pick<ShellMessage, 'variant' | 'perf'>,
): Workspace {
  document.title = textOf(language, tool.id).h1;
  const workspace = show(tool, language, message);
  const stops = [reportStatus(workspace), reportHeight(workspace, message.perf === true)];
  stopReports = () => {
    for (const stop of stops) stop();
  };
  return workspace;
}

/**
 * Goes on with the result in another tool, because a person clicked its name here. The files go from
 * one tool to the other in the memory of this page and are stored nowhere. The page around the frame
 * hears only which tool it is, to show its texts.
 */
function goOn(from: Workspace, id: string, language: Language): void {
  const tool = findTool(id);
  const files = from.results();
  if (tool === undefined || files.length === 0) return;
  stopReports();
  from.end();
  const root = placeOfTool();
  unmountTool(root);
  tellShell({ type: 'open', tool: id });
  start(tool, language, {}).add(files);
  // The button that was clicked is gone.
  root.querySelector<HTMLElement>('input[type=file]')?.focus();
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
 * window instead.
 */
function reportHeight(workspace: Workspace, hasPanel: boolean): () => void {
  let last: number | 'fill' = 0;
  const report = () => {
    // Below the empty tool, the panel of measurements needs room too.
    const isEmpty =
      !(__DIAGNOSTICS__ && hasPanel) &&
      workspace.state.files.length === 0 &&
      workspace.state.job.type === 'idle';
    if (fillsWindow(workspace.state)) {
      if (last !== 'fill') tellShell({ type: 'fill' });
      last = 'fill';
      return;
    }
    const height = isEmpty ? 0 : stepHeight(page.getBoundingClientRect().height);
    const now = last === 'fill' ? window.innerHeight : last;
    if (height === last || (height <= now && !isEmpty)) return;
    last = height;
    tellShell({ type: 'height', height });
  };
  const observer = new ResizeObserver(report);
  observer.observe(page);
  const stop = workspace.subscribe(report);
  return () => {
    observer.disconnect();
    stop();
  };
}
