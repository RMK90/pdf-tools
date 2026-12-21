import type { ErrorCode, FrameStatus } from '@pdf-tools/frame-protocol';
import type { Translate } from '@pdf-tools/i18n';
import { EngineError, startEngine, type EngineSession } from '@pdf-tools/pdf-core';

/** A bare merge tool that proves the frame, the engine and the isolation. Not the final interface. */
export function mountMerge(
  root: HTMLElement,
  t: Translate,
  report: (status: FrameStatus) => void,
): void {
  const input = element('input', { type: 'file', accept: 'application/pdf', multiple: true });
  const label = element('label', {}, t('merge.choose'), input);
  const list = element('ol', { ariaLabel: t('merge.files') });
  const start = element('button', { type: 'button', disabled: true }, t('merge.start'));
  const status = element('p', { role: 'status' });
  const result = element('p', {});
  root.replaceChildren(element('main', {}, element('p', {}, label), list, start, status, result));

  let files: readonly File[] = [];
  let session: EngineSession | undefined;
  let resultUrl: string | undefined;

  const show = (message: FrameStatus, text: string) => {
    status.textContent = text;
    report(message);
  };
  const fail = (error: unknown) => {
    const code: ErrorCode = error instanceof EngineError ? error.code : 'engine-failed';
    show({ type: 'status', status: 'error', code }, t(`error.${code}`));
  };
  const clearResult = () => {
    if (resultUrl !== undefined) URL.revokeObjectURL(resultUrl);
    resultUrl = undefined;
    result.replaceChildren();
  };

  const choose = (chosen: readonly File[]) => {
    files = chosen;
    clearResult();
    // A name can run in another direction than the page, so it is isolated from its surroundings.
    list.replaceChildren(
      ...files.map((file) => element('li', {}, element('bdi', {}, file.name))),
    );
    start.disabled = files.length < 2;
    show({ type: 'status', status: 'idle' }, '');
    if (files.length > 0) void loadEngine();
  };

  /** Loads the engine as soon as files are chosen, so that it is ready when merging starts. */
  const loadEngine = async () => {
    if (session !== undefined) return;
    session = startEngine();
    try {
      await session.engine.memoryBytes();
      root.dataset.engine = 'ready';
    } catch (error) {
      endSession();
      fail(error);
    }
  };
  const endSession = () => {
    session?.end();
    session = undefined;
    delete root.dataset.engine;
  };

  const merge = async () => {
    clearResult();
    input.disabled = start.disabled = true;
    show({ type: 'status', status: 'working' }, t('merge.working'));
    try {
      await loadEngine();
      if (session === undefined) return;
      const { engine } = session;
      const documents = [];
      for (const file of files) documents.push(await engine.open(file));
      const merged = await engine.save(await engine.merge(documents));
      await engine.closeAll();

      resultUrl = URL.createObjectURL(merged);
      result.append(
        element('a', { href: resultUrl, download: 'merged.pdf' }, t('merge.download')),
      );
      show({ type: 'status', status: 'done' }, t('merge.done'));
    } catch (error) {
      // The engine may be left in any state, so the next attempt starts a new one.
      endSession();
      fail(error);
    } finally {
      input.disabled = start.disabled = false;
    }
  };

  input.addEventListener('change', () => {
    choose([...(input.files ?? [])]);
  });
  start.addEventListener('click', () => void merge());
  root.addEventListener('dragover', (event) => {
    event.preventDefault();
  });
  root.addEventListener('drop', (event) => {
    event.preventDefault();
    if (!input.disabled) choose([...(event.dataTransfer?.files ?? [])]);
  });
}

function element<Name extends keyof HTMLElementTagNameMap>(
  name: Name,
  properties: Partial<HTMLElementTagNameMap[Name]>,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[Name] {
  const created = Object.assign(document.createElement(name), properties);
  created.append(...children);
  return created;
}
