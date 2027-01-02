import { projectDuration, type Project } from '@diamotion/engine';

/** Where an export is: the card shows these as steps. */
export type ExportStage = 'prepare' | 'video' | 'audio' | 'finish';

export interface ExportResult {
  /** The finished file, or null when it was written to a file the person chose. */
  blob: Blob | null;
  width: number;
  height: number;
}

export type ExportFailure = 'unsupported' | 'empty';

export class ExportError extends Error {
  constructor(readonly reason: ExportFailure) { super(reason); }
}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2); // video encoders want even sides

/** True where this browser can encode video at all. */
export const canExport = () => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

/** Video bitrate for a size and frame rate: enough for clean edges, capped for phones and players. */
export const videoBitrate = (width: number, height: number, fps: number): number => Math.min(40_000_000, Math.max(2_000_000, Math.round(width * height * fps * 0.1)));
export const AUDIO_BITRATE = 192_000;
export const SAMPLE_RATE = 48000;

/** The size an export comes out at. */
export const exportSize = (project: Project, scale: number) => ({ width: even(project.settings.width * scale), height: even(project.settings.height * scale) });

export const exportFrames = (project: Project): number => Math.max(1, Math.ceil((projectDuration(project) / 1e6) * project.settings.fps));

/** The mixed sound of a project, ready to encode. */
export interface Sound {
  sampleRate: number;
  /** One array per channel: one or two. */
  channels: Float32Array[];
}
