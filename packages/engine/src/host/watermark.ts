import type { Canvas2D } from './render';

export type WatermarkCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/** A mark laid over every frame of an export, after everything else. */
export interface Watermark {
  image: CanvasImageSource & { width: number; height: number };
  /** A physical corner, the same whatever the language. */
  corner: WatermarkCorner;
  /** Width of the mark as a fraction of the frame's shorter side, so it looks the same size on a tall, a wide and a square frame. */
  widthFraction: number;
  /** Distance from the edges, as a fraction of the shorter side. */
  margin: number;
  opacity: number;
}

/** Where the mark goes and how big it is on a frame of this size. */
export function watermarkRect(wm: Pick<Watermark, 'corner' | 'widthFraction' | 'margin'> & { image: { width: number; height: number } }, width: number, height: number): { x: number; y: number; w: number; h: number } {
  const side = Math.min(width, height);
  const w = Math.max(1, side * wm.widthFraction);
  const h = (w * wm.image.height) / wm.image.width;
  const m = side * wm.margin;
  const x = wm.corner.endsWith('left') ? m : width - m - w;
  const y = wm.corner.startsWith('top') ? m : height - m - h;
  return { x, y, w, h };
}

export function drawWatermark(ctx: Canvas2D, wm: Watermark, width: number, height: number): void {
  if (!wm.image.width || !wm.image.height || wm.opacity <= 0) return;
  const { x, y, w, h } = watermarkRect(wm, width, height);
  ctx.save();
  ctx.globalAlpha = Math.min(1, wm.opacity);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(wm.image, x, y, w, h);
  ctx.restore();
}
