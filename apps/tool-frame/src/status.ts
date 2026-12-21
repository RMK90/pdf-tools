import type { FrameStatus } from '@pdf-tools/frame-protocol';
import type { ToolState } from '@pdf-tools/ui';

/** What the page around the tool may know. Never add names, sizes or counts. */
export function statusOf({ files, job, notice }: ToolState): FrameStatus {
  if (job.type === 'working' || job.type === 'done') return { type: 'status', status: job.type };
  if (job.type === 'failed') return { type: 'status', status: 'error', code: job.code };

  for (const { state } of files) {
    if (state.type === 'failed') return { type: 'status', status: 'error', code: state.code };
  }
  return notice?.type === 'too-large'
    ? { type: 'status', status: 'error', code: 'too-large' }
    : { type: 'status', status: 'idle' };
}
