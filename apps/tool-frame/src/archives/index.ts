import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { EngineSession } from '@pdf-tools/pdf-core';
import { startEngine } from '@pdf-tools/pdf-core/browser';
import type { FrameTool } from '@pdf-tools/tools';
import type { ArchiveMode } from '@pdf-tools/ui';
import { archiveMode, type ZipContents } from '@pdf-tools/ui/archive.tsx';
import { prepare as preparePictures } from '../pictures/connect.ts';
import type { WorkspaceSetup } from '../workspace.ts';
import { keepZipWorker } from './connect.ts';
import { packWith } from './pack.ts';
import { mustBeFile } from './readable.ts';
import { lookInto, unpackWith } from './unpack.ts';

export interface Archives {
  readonly mode: ArchiveMode;
  readonly setup: Pick<WorkspaceSetup, 'beforeFile' | 'operate' | 'takesAsIs'>;
}

interface Start {
  readonly locale: Locale;
  readonly labels: ToolLabels;
  /** The options of "inspect", whose defaults say what is taken out. */
  readonly inspect: FrameTool['fields'];
  /** Bytes that may be chosen. As much again may come out of a ZIP. */
  readonly maxBytes: number;
}

/**
 * Everything of the tools for ZIP files. Loaded only by their own pages, so that no other tool, and no
 * build without them, has any of it.
 */
export function startArchives(tool: FrameTool, start: Start): Archives {
  return tool.run.operation === 'unzip' ? unzip(start) : zip(start);
}

function unzip({ locale, labels, maxBytes }: Start): Archives {
  const known = new WeakMap<File, ZipContents>();
  const contentsOf = (file: File) => known.get(file);
  return {
    mode: archiveMode({ type: 'unzip', locale, labels, contentsOf }),
    setup: {
      takesAsIs: async (file) => {
        known.set(file, await lookInto(file));
      },
      operate: { local: unpackWith(contentsOf, maxBytes * 2), prepare: keepZipWorker },
    },
  };
}

function zip({ locale, labels, inspect }: Start): Archives {
  /** Started before there is a file, as nothing is loaded after that. The first job takes it. */
  let spare: Promise<EngineSession> | undefined;
  let loaded: EngineSession | undefined;
  const loadEngine = () => {
    spare ??= (async () => {
      const session = startEngine('more');
      try {
        await session.engine.memoryBytes();
        loaded = session;
        return session;
      } catch (error) {
        session.end();
        spare = undefined;
        throw error;
      }
    })();
    return spare;
  };
  const take = () => {
    const session = loaded ?? startEngine('more');
    loaded = undefined;
    return session;
  };
  const says = createSays(locale, labels.says);
  const ticked = Object.fromEntries(inspect.map((field) => [field.name, field.default]));
  return {
    mode: archiveMode({ type: 'zip', locale, labels }),
    setup: {
      takesAsIs: mustBeFile,
      beforeFile: {
        ready: () => Promise.resolve(),
        again: () => undefined,
        end: () => {
          loaded?.end();
          loaded = undefined;
        },
      },
      operate: {
        local: packWith(take, ticked, {
          oneOf: (number, total) => says('oneOf', { number, total }),
        }),
        prepare: () => Promise.all([keepZipWorker(), preparePictures(), loadEngine()]),
      },
    },
  };
}
