import {
  listen,
  parseShellMessage,
  send,
  stepHeight,
  type FrameMessage,
} from '@pdf-tools/frame-protocol';
import { createTranslator, isLocale, locales, type Locale } from '@pdf-tools/i18n';
import { startEngine } from '@pdf-tools/pdf-core/browser';
import type { FrameTool } from '@pdf-tools/tools';
import { mountTool } from '@pdf-tools/ui';
import { operations } from './operations.ts';
import { statusOf } from './status.ts';
import { Workspace } from './workspace.ts';
import '@pdf-tools/ui/tokens.css';
import '@pdf-tools/ui/fonts.css';
import '@pdf-tools/ui/components.css';
import './page.css';

const page = document.documentElement;

/** Shows a tool. The same for a frame and for a page of its own. */
function show(tool: FrameTool, locale: Locale): Workspace {
  const root = document.querySelector('#tool');
  if (root === null) throw new Error('The page has no place for the tool');
  const maxBytes = Math.min(tool.limits.maxBytes, __LIMITS__.refuseAboveBytes);
  const workspace = new Workspace({
    accepts: tool.accepts,
    multiFile: tool.multiFile,
    maxBytes,
    outputName: tool.run.outputName,
    startEngine,
    operate: operations[tool.run.operation],
  });
  // Phones have less memory for a page than computers. They are told by how they are operated.
  const isPhone = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const { desktop, mobile } = __LIMITS__;
  mountTool(root, {
    tool,
    model: workspace,
    locale,
    maxBytes,
    comfortable: { bytes: (isPhone ? mobile : desktop).bytes, pages: desktop.pages },
  });
  return workspace;
}

const findTool = (id: string) => __TOOLS__.find((tool) => tool.id === id);

if (page.dataset.tool === undefined) waitForShell();
else {
  const tool = findTool(page.dataset.tool);
  if (tool !== undefined && isLocale(page.lang)) show(tool, page.lang);
}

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
      if (isShown || !isLocale(locale) || tool === undefined) return;
      isShown = true;

      page.lang = locale;
      page.dir = locales[locale].dir;
      document.title = tool.text[locale]?.h1 ?? '';
      const workspace = show(tool, locale);
      document.body.append(noticesLink(createTranslator(locale)('footer.notices')));
      reportStatus(workspace);
      reportHeight(workspace);
    },
  });
}

const tellShell = (message: FrameMessage) => {
  send(window.parent, __SHELL_ORIGIN__, message);
};

/** Sends a status only when it changes, so that the shell cannot count what people do. */
function reportStatus(workspace: Workspace): void {
  let last = '';
  const report = () => {
    const status = statusOf(workspace.state);
    if (JSON.stringify(status) === last) return;
    last = JSON.stringify(status);
    tellShell(status);
  };
  workspace.subscribe(report);
  report();
}

/**
 * The frame grows with the list and shrinks only when the list is empty. Otherwise the page around
 * it would jump under the pointer whenever a file goes or the work begins.
 */
function reportHeight(workspace: Workspace): void {
  let last = 0;
  const report = () => {
    const height = stepHeight(page.getBoundingClientRect().height);
    if (height === last || (height < last && workspace.state.files.length > 0)) return;
    last = height;
    tellShell({ type: 'height', height });
  };
  new ResizeObserver(report).observe(page);
}

/** A download, because following a link would replace the tool and lose the chosen files. */
function noticesLink(text: string): HTMLElement {
  const link = document.createElement('a');
  link.href = '/THIRD_PARTY_NOTICES.txt';
  link.download = '';
  link.textContent = text;
  const footer = document.createElement('p');
  footer.className = 'frame-footer';
  footer.append(link);
  return footer;
}
