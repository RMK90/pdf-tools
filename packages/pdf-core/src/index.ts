import type { RemoteEngine } from './remote.ts';
import type { ThumbnailClient } from './thumbnail-service.ts';

export {
  EngineError,
  type CompressedFile,
  type CompressPreset,
  type CompressSettings,
  type DocumentId,
  type Forbidden,
  type MergeOptions,
  type SaveOptions,
  type OnProgress,
  type PagePick,
  type PageSize,
  type PictureFormat,
  type PictureLayout,
  type PicturePixels,
  type RenderedPage,
  type SizedFile,
  type SizeSettings,
  type UnlockedFile,
} from './engine.ts';
export { LADDER, PRESETS, RASTER_LADDER } from './compress/presets.ts';
export type { RemoteEngine } from './remote.ts';
export type { ThumbnailClient } from './thumbnail-service.ts';
export type { WantedPage } from './thumbnails.ts';

export interface EngineSession {
  readonly engine: RemoteEngine;
  /** Thumbnails, drawn by the same worker between the calls of the engine. */
  readonly thumbnails: ThumbnailClient;
  /** Stops the worker. This is the only way to give its memory back to the browser. */
  end(): void;
}
