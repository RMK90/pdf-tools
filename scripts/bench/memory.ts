import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { Browser } from '@playwright/test';

/** Highest memory a process has used so far, in bytes. Undefined where the system does not say. */
export function peakMemoryOf(pid: number): number | undefined {
  if (process.platform === 'win32') {
    const command = `(Get-Process -Id ${String(pid)}).PeakWorkingSet64`;
    return Number(
      execFileSync('powershell', ['-NoProfile', '-Command', command], { encoding: 'utf8' }),
    );
  }
  if (process.platform === 'linux') {
    const [, kilobytes] =
      /^VmHWM:\s+(\d+) kB/m.exec(readFileSync(`/proc/${String(pid)}/status`, 'utf8')) ?? [];
    return kilobytes === undefined ? undefined : Number(kilobytes) * 1024;
  }
  return undefined;
}

/** Peak memory of the page's process, which also runs its workers. */
export async function rendererPeak(browser: Browser): Promise<number | undefined> {
  const session = await browser.newBrowserCDPSession();
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  const peaks = processInfo
    .filter((info) => info.type === 'renderer')
    .map((info) => peakMemoryOf(info.id) ?? 0);
  const peak = Math.max(0, ...peaks);
  return peak === 0 ? undefined : peak;
}
