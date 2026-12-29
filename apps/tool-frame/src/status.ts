import type { FrameStatus } from '@pdf-tools/frame-protocol';
import type { ToolErrorCode, ToolState } from '@pdf-tools/ui';

/** What the page around the tool may know. Never add names, sizes or counts. */
export function statusOf({ files, job, notice }: ToolState): FrameStatus {
  if (job.type === 'working' || job.type === 'done') return { type: 'status', status: job.type };
  if (job.type === 'answered') return { type: 'status', status: 'done' };
  if (job.type === 'failed') return failure(job.code);

  for (const { state } of files) if (state.type === 'failed') return failure(state.code);
  return notice?.type === 'too-large' ? failure('too-large') : { type: 'status', status: 'idle' };
}

/** The page is not told what a person typed or chose, or what a file holds. */
function failure(code: ToolErrorCode): FrameStatus {
  if (code === 'unsupported-text' || code === 'unwritable-format' || code === 'still-there')
    return { type: 'status', status: 'idle' };
  return { type: 'status', status: 'error', code: code === 'not-loaded' ? 'engine-failure' : code };
}
