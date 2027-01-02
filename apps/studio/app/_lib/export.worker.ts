// The export, off the page's thread: decoding, drawing, encoding and writing the file happen here, so the studio stays
// responsive while it runs. The page does the one thing that needs a document (mixing the sound) and sends the rest.
import { EffectRegistry } from '@diamotion/engine';
import { openVideoSource, type VideoSource, type Watermark } from '@diamotion/engine/host';
import { runExport } from './export-core';
import type { FromWorker, ToWorker, WorkerPrepare, WorkerRun } from './export-protocol';
import { ExportError } from './export-types';
import { WATERMARK_LAYOUT } from './watermark';

// The worker's global scope, typed by hand: the project's tsconfig is for pages, and the worker lib would clash with it.
const scope = self as unknown as {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  onmessage: ((e: MessageEvent<ToWorker>) => void) | null;
  fonts: FontFaceSet;
};
const post = (m: FromWorker, transfer: Transferable[] = []) => scope.postMessage(m, transfer);

class GaveUp extends Error {
  constructor(readonly why: 'media' | 'fonts' | 'unsupported-here') { super(why); }
}

interface Prepared { project: WorkerPrepare['project']; sources: Record<string, VideoSource>; registry: EffectRegistry }

let abort: AbortController | null = null;
let prepared: Prepared | null = null;

scope.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  if (m.type === 'cancel') abort?.abort();
  else if (m.type === 'prepare') void prepare(m);
  else void run(m);
};

const closeAll = () => {
  for (const s of Object.values(prepared?.sources ?? {})) s.dispose();
  prepared = null;
  abort = null;
};

const report = (e: unknown) => {
  if (e instanceof GaveUp) post({ type: 'gave-up', reason: e.why });
  else if (e instanceof DOMException && e.name === 'AbortError') post({ type: 'cancelled' });
  else if (e instanceof ExportError) post({ type: 'error', reason: e.reason, message: e.message });
  else post({ type: 'error', reason: 'failed', message: e instanceof Error ? e.message : String(e) });
};

async function prepare(msg: WorkerPrepare): Promise<void> {
  abort = new AbortController();
  const sources: Record<string, VideoSource> = {};
  try {
    if (typeof OffscreenCanvas === 'undefined' || typeof VideoEncoder === 'undefined') throw new GaveUp('unsupported-here');
    try {
      for (const f of msg.fonts) {
        const face = new FontFace(f.family, f.data, { weight: f.weight, style: f.style, unicodeRange: f.unicodeRange });
        await face.load();
        scope.fonts.add(face);
      }
    } catch {
      throw new GaveUp('fonts'); // the page can draw this text; the worker cannot
    }
    const registry = new EffectRegistry();
    for (const d of msg.definitions) registry.registerBuiltin(d); // the page already checked every one of them
    for (const [id, blob] of Object.entries(msg.files)) {
      const opened = await openVideoSource(await blob.arrayBuffer());
      if (!opened.ok || opened.value.decoder.mode === 'html-video') throw new GaveUp('media'); // the fallback decoder needs a page
      sources[id] = opened.value;
    }
    if (abort.signal.aborted) throw new DOMException('cancelled', 'AbortError');
    prepared = { project: msg.project, sources, registry };
    post({ type: 'ready' });
  } catch (e) {
    for (const s of Object.values(sources)) s.dispose();
    abort = null;
    report(e);
  }
}

async function run(msg: WorkerRun): Promise<void> {
  const p = prepared;
  const ac = abort;
  if (!p || !ac) { post({ type: 'error', reason: 'failed', message: 'the worker was not prepared' }); return; }
  try {
    const watermark: Watermark | null = msg.watermark ? { ...WATERMARK_LAYOUT, image: await createImageBitmap(msg.watermark) } : null;
    const sink = msg.handle ? await msg.handle.createWritable() : undefined;
    const { width: pw, height: ph } = p.project.settings;
    const small = new OffscreenCanvas(msg.previewWidth, Math.max(2, Math.round((msg.previewWidth * ph) / pw)));
    const sctx = small.getContext('2d')!;
    const result = await runExport({
      project: p.project, sources: p.sources, registry: p.registry, scale: msg.scale, format: msg.format, sink, sound: msg.sound, watermark, signal: ac.signal,
      onProgress: (done, total) => post({ type: 'progress', done, total }),
      onStage: (stage) => post({ type: 'stage', stage }),
      onFrame: (canvas) => {
        sctx.drawImage(canvas, 0, 0, small.width, small.height);
        const bitmap = small.transferToImageBitmap();
        post({ type: 'frame', bitmap }, [bitmap]); // moved, not copied
      },
    });
    post({ type: 'done', blob: result.blob, width: result.width, height: result.height });
  } catch (e) {
    report(e);
  } finally {
    closeAll();
  }
}
