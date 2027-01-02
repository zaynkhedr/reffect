import { planAudio, projectDuration, type Id, type Project } from '@diamotion/engine';
import { capabilities, type VideoSource, type Watermark } from '@diamotion/engine/host';
import { mixdown } from './audio';
import { effects } from './effects';
import { runExport } from './export-core';
import { collectFontData } from './export-fonts';
import type { ExportFormatId } from './export-formats';
import type { FromWorker, ToWorker } from './export-protocol';
import { canExport, ExportError, SAMPLE_RATE, type ExportResult, type ExportStage, type Sound } from './export-types';
import { getMedia, handleAccess } from './storage';
import { WATERMARK_LAYOUT, watermarkImage } from './watermark';

export { AUDIO_BITRATE, canExport, ExportError, exportSize, videoBitrate, type ExportResult, type ExportStage } from './export-types';

export interface ExportOptions {
  project: Project;
  /** The saved project, whose original files the worker reads. Null: no worker, the page exports. */
  projectId: string | null;
  sources: Record<Id, VideoSource>;
  /** Decoded sound by media. */
  audio: Record<Id, AudioBuffer>;
  /** 1 is the project's own size; 0.5 is half of each side. */
  scale: number;
  format?: ExportFormatId;
  /** A file the person chose. Without it the video is built in memory and returned. */
  handle?: FileSystemFileHandle | null;
  /** Lay the Diamotion mark over every frame. */
  watermark?: boolean;
  onProgress(done: number, total: number): void;
  onStage?(stage: ExportStage): void;
  /** Called now and then with a picture of the video being built. */
  onFrame?(frame: CanvasImageSource): void;
  signal: AbortSignal;
}

/** Where the last export ran, for the diagnostics. */
let lastMode: 'worker' | 'page' | null = null;
export const lastExportMode = (): 'worker' | 'page' | null => lastMode;

const PREVIEW_WIDTH = 480;

/** The sound of the project mixed down (needs an audio context, so it can only happen on the page). */
async function mixSound(project: Project, audio: Record<Id, AudioBuffer>): Promise<Sound | null> {
  const segments = planAudio(project);
  if (!segments.length) return null;
  const mixed = await mixdown(segments, audio, projectDuration(project), SAMPLE_RATE);
  return { sampleRate: SAMPLE_RATE, channels: Array.from({ length: Math.min(2, mixed.numberOfChannels) }, (_, i) => Float32Array.from(mixed.getChannelData(i))) };
}

/** The original files of the videos in use, from storage. Null when any is not there (then the page exports with what it has open). */
async function videoFiles(project: Project, projectId: string | null): Promise<Record<Id, Blob> | null> {
  if (!projectId) return null;
  const used = new Set<Id>();
  for (const t of project.tracks) for (const c of t.clips) if (c.kind === 'video') used.add(c.mediaId);
  const out: Record<Id, Blob> = {};
  for (const id of used) {
    const rec = await getMedia(projectId, id).catch(() => undefined);
    let file: Blob | null = null;
    if (rec?.mode === 'copy' && rec.blob) file = rec.blob;
    else if (rec?.mode === 'link' && rec.handle && (await handleAccess(rec.handle, false))) file = await rec.handle.getFile();
    if (!file) return null;
    out[id] = file;
  }
  return out;
}

/** Runs the export in a worker. Resolves to null when the worker cannot do this one and the page should. */
async function inWorker(o: ExportOptions, watermark: Blob | null): Promise<ExportResult | null> {
  const files = await videoFiles(o.project, o.projectId);
  if (!files) return null;
  let fonts;
  try { fonts = await collectFontData(o.project); } catch { return null; } // a font that cannot be fetched: draw the text on the page instead
  if (o.signal.aborted) throw new DOMException('cancelled', 'AbortError');

  let worker: Worker;
  try { worker = new Worker(new URL('./export.worker.ts', import.meta.url), { type: 'module' }); } catch { return null; }
  const send = (m: ToWorker, transfer: Transferable[] = []) => worker.postMessage(m, transfer);

  return new Promise<ExportResult | null>((resolve, reject) => {
    let running = false;
    const end = () => { o.signal.removeEventListener('abort', cancel); worker.terminate(); };
    const cancel = () => send({ type: 'cancel' });
    o.signal.addEventListener('abort', cancel);

    worker.onerror = () => { end(); if (running) reject(new Error('the export worker stopped')); else resolve(null); };
    worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      switch (m.type) {
        case 'ready':
          running = true;
          void mixSound(o.project, o.audio).then((sound) => {
            if (o.signal.aborted) return;
            send({ type: 'run', scale: o.scale, format: o.format ?? 'mp4', handle: o.handle ?? null, sound, watermark, previewWidth: PREVIEW_WIDTH }, sound ? sound.channels.map((c) => c.buffer) : []);
          }, (err) => { end(); reject(err); });
          break;
        case 'progress': o.onProgress(m.done, m.total); break;
        case 'stage': o.onStage?.(m.stage); break;
        case 'frame': o.onFrame?.(m.bitmap); m.bitmap.close(); break;
        case 'done': end(); resolve({ blob: m.blob, width: m.width, height: m.height }); break;
        case 'cancelled': end(); reject(new DOMException('cancelled', 'AbortError')); break;
        case 'gave-up': end(); resolve(null); break;
        case 'error': end(); reject(m.reason === 'failed' ? new Error(m.message) : new ExportError(m.reason)); break;
      }
    };
    send({
      type: 'prepare',
      project: o.project,
      files,
      definitions: effects.list(),
      fonts,
    });
  });
}

/**
 * Exports the project to an MP4. In a worker when the browser allows it (the page stays responsive), otherwise on the
 * page itself with the same code. Both draw with the same renderer the preview uses.
 */
export async function exportProject(o: ExportOptions): Promise<ExportResult> {
  if (projectDuration(o.project) <= 0) throw new ExportError('empty');
  if (!canExport()) throw new ExportError('unsupported');
  o.onStage?.('prepare');
  const mark = o.watermark ? await watermarkImage() : null;

  if (capabilities().workerExport) {
    const result = await inWorker(o, mark);
    if (result) { lastMode = 'worker'; return result; }
  }
  lastMode = 'page';
  const sound = await mixSound(o.project, o.audio);
  const watermark: Watermark | null = mark ? { ...WATERMARK_LAYOUT, image: await createImageBitmap(mark) } : null;
  const sink = o.handle ? await o.handle.createWritable() : undefined;
  return runExport({
    project: o.project, sources: o.sources, registry: effects, scale: o.scale, format: o.format ?? 'mp4', sink, sound, watermark, signal: o.signal,
    onProgress: o.onProgress, onStage: o.onStage, onFrame: o.onFrame,
  });
}
