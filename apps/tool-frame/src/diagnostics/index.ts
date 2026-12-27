import type { Locale } from '@pdf-tools/i18n/words';
import type { EngineSession } from '@pdf-tools/pdf-core';
import { engineLoad } from '@pdf-tools/pdf-core/browser';
import type { ToolModel } from '@pdf-tools/ui';
import { Measurements } from './measure.ts';
import { diagnosticsText } from './text.ts';
import './panel.css';

/**
 * Shows measurements below the tool, for tests on real phones (docs/PHONE_TEST.md). Loaded only
 * for ?perf=1, and in no build for production. Everything stays in the frame.
 */
export function showDiagnostics(
  locale: Locale,
  model: ToolModel,
  currentSession: () => EngineSession | undefined,
): void {
  const text = diagnosticsText[locale];
  const measured = new Measurements();
  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    numberingSystem: 'latn',
  });
  const shown = (value: number | undefined, unit = '') =>
    value === undefined ? text.unknown : `${number.format(value)} ${unit}`.trim();
  const { deviceMemory } = navigator as { deviceMemory?: number };
  let memory: number | undefined;

  const panel = document.createElement('section');
  panel.className = 'diagnostics';
  panel.setAttribute('aria-label', text.title);
  const heading = document.createElement('h2');
  heading.textContent = text.title;
  const list = document.createElement('dl');
  const note = document.createElement('p');
  note.textContent = text.note;
  panel.append(heading, list, note);

  const draw = () => {
    const load = engineLoad();
    const rows = [
      [text.device, shown(deviceMemory, text.gigabytes)],
      [text.cores, shown(navigator.hardwareConcurrency)],
      [text.transfer, shown(load?.transfer, text.milliseconds)],
      [text.compile, shown(load?.compile, text.milliseconds)],
      [text.open, shown(measured.open, text.milliseconds)],
      [text.firstThumbnail, shown(measured.firstThumbnail, text.milliseconds)],
      [text.work, shown(measured.work, text.milliseconds)],
      [text.memory, shown(memory, text.megabytes)],
    ];
    list.replaceChildren(
      ...rows.flatMap(([name = '', value = '']) => {
        const term = document.createElement('dt');
        const detail = document.createElement('dd');
        term.textContent = name;
        detail.textContent = value;
        return [term, detail];
      }),
    );
  };
  /** The engine's memory only grows while it lives, but a new engine starts small. */
  const askMemory = async () => {
    const bytes = await currentSession()?.engine.memoryBytes();
    if (bytes !== undefined) memory = Math.max(memory ?? 0, bytes / 1_000_000);
    draw();
  };
  let settled = '';
  model.subscribe((state) => {
    measured.follow(state);
    draw();
    // Asked once per step, since every question waits its turn in the engine.
    const step = `${state.job.type} ${state.files.map(({ key, state: { type } }) => key + type).join()}`;
    if (step === settled || state.job.type === 'working') return;
    settled = step;
    askMemory().catch(() => undefined);
  });
  model.pageImages.subscribe(() => {
    measured.pictureArrived();
    draw();
  });
  draw();
  document.body.append(panel);
}
