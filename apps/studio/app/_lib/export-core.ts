import { planAudio, planFrame, projectDuration, type EffectRegistry, type Id, type Project } from '@diamotion/engine';
import { drawWatermark, renderPlan, type VideoSource, type Watermark } from '@diamotion/engine/host';
import { ArrayBufferTarget, FileSystemWritableFileStreamTarget, Muxer } from 'mp4-muxer';
import type { ExportFormatId } from './export-formats';
import { AUDIO_BITRATE, canExport, ExportError, exportFrames, exportSize, SAMPLE_RATE, videoBitrate, type ExportResult, type ExportStage, type Sound } from './export-types';
import { createReaders } from './playback';

/** Everything an export needs, with nothing that only a page has: it runs on the main thread or in a worker. */
export interface ExportJob {
  project: Project;
  sources: Record<Id, VideoSource>;
  registry: EffectRegistry;
  scale: number;
  format: ExportFormatId;
  /** Where to write as it goes (a file the person chose). Without it the whole video is built in memory and returned. */
  sink?: FileSystemWritableFileStream;
  /** The mixed sound, or null for a silent video. */
  sound: Sound | null;
  /** A mark drawn over every frame, after everything else. */
  watermark?: Watermark | null;
  onProgress(done: number, total: number): void;
  onStage?(stage: ExportStage): void;
  /** Called now and then with the canvas the frames are drawn on, so a screen can show the video being built. */
  onFrame?(canvas: OffscreenCanvas): void;
  signal: AbortSignal;
}

/** Renders every frame of the project with the same renderer the preview uses, encodes it, and writes an MP4. */
export async function runExport({ project, sources, registry, scale, format, sink, sound, watermark, onProgress, onStage, onFrame, signal }: ExportJob): Promise<ExportResult> {
  if (format !== 'mp4') throw new ExportError('unsupported');
  onStage?.('prepare');
  const duration = projectDuration(project);
  if (duration <= 0) throw new ExportError('empty');
  if (!canExport()) throw new ExportError('unsupported');

  const { fps } = project.settings;
  const { width, height } = exportSize(project, scale);
  const total = exportFrames(project);
  const bitrate = videoBitrate(width, height, fps);

  // H.264 first (plays everywhere); VP9 where it is the only thing the browser can encode.
  const candidates = [
    { muxer: 'avc' as const, codec: 'avc1.640034' },
    { muxer: 'avc' as const, codec: 'avc1.4d0034' },
    { muxer: 'vp9' as const, codec: 'vp09.00.51.08' },
  ];
  let chosen: (typeof candidates)[number] | null = null;
  for (const c of candidates) {
    const support = await VideoEncoder.isConfigSupported({ codec: c.codec, width, height, bitrate, framerate: fps });
    if (support.supported) { chosen = c; break; }
  }
  if (!chosen) throw new ExportError('unsupported');

  // Sound: AAC where the browser can encode it (plays everywhere), Opus otherwise, nothing if neither.
  let audioCodec: { mux: 'aac' | 'opus'; enc: string } | null = null;
  if (sound && planAudio(project).length && typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
    for (const c of [{ mux: 'aac' as const, enc: 'mp4a.40.2' }, { mux: 'opus' as const, enc: 'opus' }]) {
      const ok = await AudioEncoder.isConfigSupported({ codec: c.enc, sampleRate: SAMPLE_RATE, numberOfChannels: 2, bitrate: AUDIO_BITRATE });
      if (ok.supported) { audioCodec = c; break; }
    }
  }

  const target = sink ? new FileSystemWritableFileStreamTarget(sink) : new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: chosen.muxer, width, height, frameRate: fps },
    ...(audioCodec ? { audio: { codec: audioCodec.mux, numberOfChannels: 2, sampleRate: SAMPLE_RATE } } : {}),
    fastStart: sink ? false : 'in-memory', // a file written as it goes keeps its index at the end
  });
  let failure: unknown = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { failure = e; },
  });
  encoder.configure({ codec: chosen.codec, width, height, bitrate, framerate: fps });

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ExportError('unsupported');

  const readers = createReaders(); // continuous decode: export only ever moves forward
  let lastShown = 0;
  try {
    onStage?.('video');
    const frameUs = Math.round(1e6 / fps);
    for (let i = 0; i < total; i++) {
      if (signal.aborted) throw new DOMException('cancelled', 'AbortError');
      if (failure) throw failure;
      const t = Math.min(Math.round((i * 1e6) / fps), Math.max(0, duration - 1));
      const plan = planFrame(project, t);
      readers.prune(new Set(plan.layers.flatMap((l) => (l.kind === 'video' ? [l.clipId] : []))));
      await renderPlan(ctx, plan, sources, () => true, registry, readers.frameFor);
      if (watermark) drawWatermark(ctx, watermark, width, height);
      const frame = new VideoFrame(canvas, { timestamp: i * frameUs, duration: frameUs });
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      if (onFrame && performance.now() - lastShown > 120) { lastShown = performance.now(); onFrame(canvas); }
      while (encoder.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 4)); // let the encoder catch up
      if (i % 3 === 0) { onProgress(i + 1, total); await new Promise((r) => setTimeout(r)); } // let the page (or the worker's messages) breathe
    }
    await encoder.flush();
    if (failure) throw failure;

    if (audioCodec && sound) {
      onStage?.('audio');
      const audioEncoder = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => { failure = e; } });
      try {
        audioEncoder.configure({ codec: audioCodec.enc, sampleRate: SAMPLE_RATE, numberOfChannels: 2, bitrate: AUDIO_BITRATE });
        const left = sound.channels[0]!;
        const right = sound.channels[1] ?? left;
        const block = 4800; // 100 ms
        for (let at = 0; at < left.length; at += block) {
          if (signal.aborted) throw new DOMException('cancelled', 'AbortError');
          const n = Math.min(block, left.length - at);
          const planar = new Float32Array(n * 2);
          planar.set(left.subarray(at, at + n), 0);
          planar.set(right.subarray(at, at + n), n);
          const data = new AudioData({ format: 'f32-planar', sampleRate: SAMPLE_RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((at / SAMPLE_RATE) * 1e6), data: planar });
          audioEncoder.encode(data);
          data.close();
          while (audioEncoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 4));
        }
        await audioEncoder.flush();
      } finally {
        if (audioEncoder.state !== 'closed') audioEncoder.close();
      }
      if (failure) throw failure;
    }
    onStage?.('finish');
    muxer.finalize();
    onFrame?.(canvas);
    if (sink) await sink.close();
    onProgress(total, total);
    return { blob: sink ? null : new Blob([(target as ArrayBufferTarget).buffer], { type: 'video/mp4' }), width, height };
  } catch (e) {
    if (sink) await sink.abort().catch(() => undefined); // the half-written file is thrown away; a file that was already there stays
    throw e;
  } finally {
    readers.dispose();
    if (encoder.state !== 'closed') encoder.close();
  }
}
