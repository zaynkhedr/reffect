import type { Id, Project } from '@diamotion/engine';
import type { FontData } from './export-fonts';
import type { ExportFormatId } from './export-formats';
import type { ExportStage, Sound } from './export-types';

/**
 * The page and the export worker talk in two steps, so the worker can say "I cannot do this one" before anything heavy
 * is done (nothing mixed, nothing written), and the page then exports by itself:
 *   1. `prepare`: the project, the original video files, the effects and the fonts. The worker answers `ready` or `gave-up`.
 *   2. `run`: how to export, and the mixed sound (moved to the worker, not copied).
 */
export interface WorkerPrepare {
  type: 'prepare';
  project: Project;
  /** The original file of each video the project uses. */
  files: Record<Id, Blob>;
  /** The effects that exist (the shipped ones and any loaded), as definitions. */
  definitions: unknown[];
  /** The web fonts the text needs. */
  fonts: FontData[];
}

export interface WorkerRun {
  type: 'run';
  scale: number;
  format: ExportFormatId;
  /** A file the person chose: the worker opens it for writing itself. Null: build the video in memory. */
  handle: FileSystemFileHandle | null;
  sound: Sound | null;
  /** The mark to lay over every frame, as a PNG; null for none. */
  watermark: Blob | null;
  /** Width of the pictures sent back to show the video being built. */
  previewWidth: number;
}

export type ToWorker = WorkerPrepare | WorkerRun | { type: 'cancel' };

/** Why the worker could not do it, as opposed to the export failing: the page then does the export itself. */
export type WorkerGaveUp = 'media' | 'fonts' | 'unsupported-here';

export type FromWorker =
  | { type: 'ready' }
  | { type: 'progress'; done: number; total: number }
  | { type: 'stage'; stage: ExportStage }
  | { type: 'frame'; bitmap: ImageBitmap }
  | { type: 'done'; blob: Blob | null; width: number; height: number }
  | { type: 'cancelled' }
  | { type: 'gave-up'; reason: WorkerGaveUp }
  | { type: 'error'; reason: 'unsupported' | 'empty' | 'failed'; message: string };
