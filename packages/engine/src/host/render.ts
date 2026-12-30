import { DEFAULT_TEXT_BOX, type TextBoxStyle } from '../core/types';
import type { FramePlan } from '../core/timeline';
import type { Id } from '../core/types';
import { isNoAdjustment } from '../effects/adjust';
import type { EffectRegistry } from '../effects/registry';
import { adjustmentOf, stagesOf, type Key, type Stage } from '../effects/stages';
import { displaySize } from '../media';
import type { PictureFrame } from './picture';
import type { VideoSource } from './source';
import { drawUpright } from './thumbnails';

// The renderer: one function that draws a frame plan on a canvas. The preview and the export both call it, so what you
// see is what you export. Everything it needs about effects comes from the registry it is given.

/** Scratch canvases, reused between frames: 0 and 1 build a picture (keyed, filtered), 2 and 3 hold the composite for an adjustment layer. */
/** A 2D context from a page canvas or from an OffscreenCanvas (in a worker). */
export type Canvas2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

/** A canvas: a page canvas where there is a document, an OffscreenCanvas in a worker. */
function makeCanvas(width: number, height: number): AnyCanvas {
  if (typeof document === 'undefined') return new OffscreenCanvas(width, height);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}
const context2d = (c: AnyCanvas, options?: CanvasRenderingContext2DSettings): Canvas2D | null => (c as HTMLCanvasElement).getContext('2d', options);

const scratch: (AnyCanvas | null)[] = [null, null, null, null];
function scratchCanvas(i: 0 | 1 | 2 | 3, width: number, height: number): AnyCanvas {
  const c = (scratch[i] ??= makeCanvas(width, height));
  if (c.width !== width || c.height !== height) { c.width = width; c.height = height; }
  return c;
}

/** Whether the canvas can run CSS filters (Safari cannot yet). */
export const canvasFilter = (): boolean => {
  const proto = typeof CanvasRenderingContext2D !== 'undefined' ? CanvasRenderingContext2D.prototype : typeof OffscreenCanvasRenderingContext2D !== 'undefined' ? OffscreenCanvasRenderingContext2D.prototype : null;
  return !!proto && 'filter' in proto;
};

/** Turns pixels near the key colour transparent, with a soft edge, and pulls the key colour's spill out of what stays. */
function keyOut(canvas: AnyCanvas, key: Key): void {
  const ctx = context2d(canvas, { willReadFrequently: true });
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  const kr = parseInt(key.color.slice(1, 3), 16);
  const kg = parseInt(key.color.slice(3, 5), 16);
  const kb = parseInt(key.color.slice(5, 7), 16);
  // Compare colour (Cb/Cr), not brightness, so a shadowed part of the screen is still removed.
  const cbOf = (r: number, g: number, b: number) => -0.168736 * r - 0.331264 * g + 0.5 * b;
  const crOf = (r: number, g: number, b: number) => 0.5 * r - 0.418688 * g - 0.081312 * b;
  const kcb = cbOf(kr, kg, kb);
  const kcr = crOf(kr, kg, kb);
  const lo = key.similarity * 0.8;
  const span = key.smoothness * 0.4 + 0.001;
  const dominant = kg >= kr && kg >= kb ? 1 : kb >= kr && kb >= kg ? 2 : 0; // which channel spills
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]!, g = d[i + 1]!, b = d[i + 2]!;
    const dist = Math.hypot(cbOf(r, g, b) - kcb, crOf(r, g, b) - kcr) / 181;
    const t = Math.min(1, Math.max(0, (dist - lo) / span));
    const a = t * t * (3 - 2 * t); // smoothstep
    d[i + 3] = Math.round(d[i + 3]! * a);
    if (a > 0 && a < 1) {
      const others = dominant === 0 ? Math.max(g, b) : dominant === 1 ? Math.max(r, b) : Math.max(r, g);
      if (d[i + dominant]! > others) d[i + dominant] = others; // no green halo on the edge
    }
  }
  ctx.putImageData(img, 0, 0);
}

const rgba = (hex: string, a: number) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;

type TextStyleLike = { fontFamily: string; size: number; weight: number; italic?: boolean; background?: string | null; box?: TextBoxStyle | null };
export const fontOf = (s: TextStyleLike, frameH: number) => `${s.italic ? 'italic ' : ''}${s.weight} ${s.size * frameH}px ${s.fontFamily}`;

let measurer: Canvas2D | null = null;
/** How big a block of text is on a canvas `frameH` pixels tall: the box a selection outline should wrap. */
export function textBox(text: string, style: TextStyleLike, frameH: number): { w: number; h: number } {
  measurer ??= context2d(makeCanvas(1, 1));
  const px = style.size * frameH;
  if (!measurer) return { w: px * text.length * 0.5, h: px * 1.25 };
  measurer.font = fontOf(style, frameH);
  const lines = text.split('\n');
  const { padX, padY } = (style.background && style.box) || DEFAULT_TEXT_BOX;
  return { w: Math.max(...lines.map((l) => measurer!.measureText(l).width)) + px * padX * 2, h: lines.length * px * 1.25 + px * padY * 2 };
}

type Placed = { x: number; y: number; scale: number; rotation: number; opacity: number };

/** Moves the canvas origin to the layer's own frame: position, turn, size and opacity, all around its centre. */
function place(ctx: Canvas2D, t: Placed, width: number, height: number): void {
  ctx.translate(width / 2 + t.x * width, height / 2 + t.y * height);
  ctx.rotate((t.rotation * Math.PI) / 180);
  ctx.scale(t.scale, t.scale);
  ctx.translate(-width / 2, -height / 2);
  ctx.globalAlpha = Math.min(1, Math.max(0, t.opacity));
}

/** The largest scratch canvas side: a picture at actual size can be bigger than the canvas it is placed on. */
const MAX_SCRATCH = 8192;

/** One video layer through its effects: straight to the canvas when it has none, otherwise via scratch canvases. */
function drawVideo(ctx: Canvas2D, item: { frame: PictureFrame; source: VideoSource; stages: Stage[] }, width: number, height: number, projectW: number): void {
  // The picture is drawn at its own size and proportions: scale 1 is one video pixel per project pixel, whatever the canvas
  // is, so changing the canvas size never stretches or resizes a clip. (width/height is the buffer drawn to, which can be
  // smaller than the project during preview, so the picture is measured in buffer units: native size * buffer/project.)
  const { width: sw, height: sh } = displaySize(item.source.info);
  const k = width / projectW;
  const bw = sw * k;
  const bh = sh * k;
  const rotation = item.source.info.rotation;
  const { stages } = item;
  const first = stages[0];
  if (!first) { drawUpright(ctx, item.frame, width, height, rotation, { clear: false, box: { w: bw } }); return; }
  if (stages.length === 1 && first.kind === 'filter') {
    ctx.filter = first.css; // the caller restores the context afterwards
    drawUpright(ctx, item.frame, width, height, rotation, { clear: false, box: { w: bw } });
    return;
  }
  // Effects that work on pixels run on a canvas as big as the picture (not the output), so nothing is cropped before the clip's own scale applies.
  const cap = Math.min(1, MAX_SCRATCH / Math.max(bw, bh));
  const cw = Math.max(1, Math.ceil(bw * cap));
  const ch = Math.max(1, Math.ceil(bh * cap));
  let a = scratchCanvas(0, cw, ch);
  let b = scratchCanvas(1, cw, ch);
  const actx = context2d(a, { willReadFrequently: true })!;
  actx.clearRect(0, 0, cw, ch);
  drawUpright(actx, item.frame, cw, ch, rotation, { clear: false, box: { w: cw } });
  const final = (): void => ctx.drawImage(a, 0, 0, cw, ch, (width - bw) / 2, (height - bh) / 2, bw, bh);
  for (const [i, stage] of stages.entries()) {
    if (stage.kind === 'key') { keyOut(a, stage.key); continue; }
    if (i === stages.length - 1) { ctx.filter = stage.css; break; } // the last filter is applied by the final draw below
    const bctx = context2d(b, { willReadFrequently: true })!;
    bctx.clearRect(0, 0, cw, ch);
    bctx.filter = stage.css;
    bctx.drawImage(a, 0, 0);
    bctx.filter = 'none';
    [a, b] = [b, a];
  }
  final();
}


/**
 * An adjustment layer: whatever is on the canvas now (every layer below) is redrawn through the layer's effects. Filters
 * run on the whole picture, a zoom or shake moves it, an RGB split draws its three colour channels apart, and flash or fade
 * lay a plain colour over it.
 */
function applyAdjustment(ctx: Canvas2D, plan: AdjustmentPlanLike, width: number, height: number): void {
  const { css, adjustment: a } = plan;
  const moves = a.scale !== 1 || a.dx !== 0 || a.dy !== 0 || a.split !== 0 || css !== '';
  if (moves) {
    const copy = scratchCanvas(2, width, height);
    const cctx = context2d(copy)!;
    cctx.globalCompositeOperation = 'copy';
    cctx.drawImage(ctx.canvas, 0, 0);
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.translate(width / 2 + a.dx * width, height / 2 + a.dy * height);
    ctx.scale(a.scale, a.scale);
    ctx.translate(-width / 2, -height / 2);
    if (css) ctx.filter = css;
    if (a.split > 0) {
      const tint = scratchCanvas(3, width, height);
      const tctx = context2d(tint)!;
      const shift = a.split * width;
      ctx.globalCompositeOperation = 'lighter';
      for (const [color, dx] of [['#ff0000', -shift], ['#00ff00', 0], ['#0000ff', shift]] as const) {
        tctx.globalCompositeOperation = 'copy';
        tctx.drawImage(copy, 0, 0);
        tctx.globalCompositeOperation = 'multiply'; // keeps one colour channel of the picture
        tctx.fillStyle = color;
        tctx.fillRect(0, 0, width, height);
        ctx.drawImage(tint, dx, 0);
      }
    } else {
      ctx.drawImage(copy, 0, 0);
    }
    ctx.restore();
  }
  for (const o of a.overlays) {
    if (o.alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, o.alpha);
    ctx.fillStyle = o.color;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

type AdjustmentPlanLike = ReturnType<typeof adjustmentOf>;

/**
 * Draws a frame plan: video and text layers with their transforms and per-clip effects, and adjustment layers over
 * everything below them.
 *
 * It fetches every frame first and draws only then, so an abandoned render never leaves a half-drawn or blank canvas behind.
 */
export async function renderPlan(
  ctx: Canvas2D,
  plan: FramePlan,
  sources: Record<Id, VideoSource>,
  isCurrent: () => boolean,
  registry: EffectRegistry,
  /** Where a video layer's frame comes from. Default: random access (right for a paused frame or scrubbing); playback passes a continuous reader. Borrowed: never closed here. */
  frameFor?: (layer: { clipId: Id; mediaId: Id; sourceTime: number }, source: VideoSource) => Promise<PictureFrame>,
): Promise<void> {
  type Item =
    | { kind: 'video'; frame: PictureFrame; source: VideoSource; transform: Placed; stages: Stage[] }
    | { kind: 'text'; layer: Extract<FramePlan['layers'][number], { kind: 'text' }>; stages: Stage[] }
    | { kind: 'adjust'; plan: AdjustmentPlanLike };
  const frameHeight = ctx.canvas.height;
  const filters = canvasFilter();
  const items: Item[] = [];
  for (const layer of plan.layers) {
    if (layer.kind === 'text') { items.push({ kind: 'text', layer, stages: stagesOf(registry, layer.effects, 'text', frameHeight, filters) }); continue; }
    if (layer.kind === 'effect') {
      const adjust = adjustmentOf(registry, layer.effects, layer.progress, plan.time / 1e6, frameHeight, filters);
      if (adjust.css !== '' || !isNoAdjustment(adjust.adjustment)) items.push({ kind: 'adjust', plan: adjust });
      continue;
    }
    if (layer.kind !== 'video') continue;
    const source = sources[layer.mediaId];
    if (!source) continue;
    items.push({ kind: 'video', frame: await (frameFor ? frameFor(layer, source) : source.frames.getFrame(layer.sourceTime)), source, transform: layer.transform, stages: stagesOf(registry, layer.effects, 'video', frameHeight, filters) }); // borrowed: draw now, never close
  }
  if (!isCurrent()) return; // a newer request replaced this one

  const { width, height } = ctx.canvas;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  for (const item of items) {
    if (item.kind === 'adjust') { applyAdjustment(ctx, item.plan, width, height); continue; }
    ctx.save();
    if (item.kind === 'video') {
      place(ctx, item.transform, width, height);
      drawVideo(ctx, item, width, height, plan.width);
    } else {
      const { text, style, transform } = item.layer;
      place(ctx, transform, width, height);
      const css = item.stages.map((st) => (st.kind === 'filter' ? st.css : '')).filter(Boolean).join(' ');
      if (css) ctx.filter = css; // applied to each part (background, shadow, text); restore() below clears it
      const px = style.size * height;
      ctx.font = fontOf(style, height);
      ctx.textBaseline = 'middle';
      const lines = text.split('\n');
      const lineH = px * 1.25;
      const blockW = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const top = height / 2 - ((lines.length - 1) * lineH) / 2;
      // Lines align inside the block; the block itself sits on the layer's centre.
      const align = style.align === 'start' ? 'left' : style.align === 'end' ? 'right' : 'center';
      const x = align === 'left' ? width / 2 - blockW / 2 : align === 'right' ? width / 2 + blockW / 2 : width / 2;
      ctx.textAlign = align;
      if (style.background) {
        const box = style.box ?? DEFAULT_TEXT_BOX;
        const w = blockW + px * box.padX * 2;
        const h = lines.length * lineH + px * box.padY * 2;
        ctx.save();
        ctx.globalAlpha *= box.opacity;
        ctx.fillStyle = style.background;
        ctx.beginPath();
        ctx.roundRect(width / 2 - w / 2 + box.x * px, top - lineH / 2 - box.padY * px + box.y * px, w, h, Math.min(box.radius * px, w / 2, h / 2));
        ctx.fill();
        ctx.restore();
      }
      if (style.shadow) {
        ctx.shadowColor = rgba(style.shadow.color, style.shadow.opacity);
        ctx.shadowBlur = style.shadow.blur * height;
        ctx.shadowOffsetX = style.shadow.x * height;
        ctx.shadowOffsetY = style.shadow.y * height;
      }
      if (style.stroke && style.stroke.width > 0) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = style.stroke.width * height * 2; // half of a centred stroke is hidden under the fill
        ctx.strokeStyle = style.stroke.color;
        lines.forEach((l, i) => ctx.strokeText(l, x, top + i * lineH));
      }
      ctx.fillStyle = style.color;
      lines.forEach((l, i) => ctx.fillText(l, x, top + i * lineH));
    }
    ctx.restore();
  }
}

