import { EngineError, type EngineErrorCode, type OnProgress } from '@pdf-tools/pdf-core';
import { fetchWhole } from '@pdf-tools/pdf-core/load-file';
import type { ZipAnswer, ZipRequest } from './messages.ts';
import workerUrl from './worker.ts?worker&url';

let script: Promise<string> | undefined;

/** Kept once it is loaded, so that the tool goes on without a network. */
export function keepZipWorker(): Promise<string> {
  script ??= import.meta.env.DEV
    ? Promise.resolve(workerUrl)
    : fetchWhole(workerUrl).then(
        (blob) => URL.createObjectURL(blob),
        (error: unknown) => {
          script = undefined;
          throw error;
        },
      );
  return script;
}

type Answer = Exclude<ZipAnswer, { readonly share: number } | { readonly error: unknown }>;
export type AskZip = (request: ZipRequest, onProgress?: OnProgress) => Promise<Answer>;

/** A worker that ends with the signal, and everything in it. */
export async function connectZip(signal: AbortSignal): Promise<AskZip> {
  const worker = new Worker(await keepZipWorker(), { type: 'module' });
  signal.addEventListener('abort', () => {
    worker.terminate();
  });
  return async (request, onProgress) => {
    const answer = await new Promise<Answer | { readonly error: string }>((resolve) => {
      worker.onmessage = ({ data }: MessageEvent<ZipAnswer>) => {
        if ('share' in data) onProgress?.(data.share);
        else resolve(data);
      };
      worker.onerror = () => {
        resolve({ error: 'engine-failure' });
      };
      worker.postMessage(request);
    });
    if ('error' in answer) throw new EngineError(codeOf(answer.error));
    return answer;
  };
}

function codeOf(problem: string): EngineErrorCode {
  switch (problem) {
    case 'not-a-zip':
      return 'unsupported-file';
    case 'damaged':
      return 'corrupt';
    case 'password':
      return 'encrypted-needs-password';
    case 'too-large':
    case 'limit':
      return 'too-large';
    default:
      return 'engine-failure';
  }
}
