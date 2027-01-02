import type { Watermark } from '@diamotion/engine/host';

/** Where and how large the Diamotion mark is on an export. */
export const WATERMARK_LAYOUT = { corner: 'bottom-right', widthFraction: 0.3, margin: 0.04, opacity: 0.9 } as const satisfies Omit<Watermark, 'image'>;

const MARK_PATHS = [
  ['#FF002C', 'M11.63,43.5l-1.88-7.61c11.07-2.74,21.1-8.53,29.01-16.75l5.65,5.43c2.5,2.41,2.4,6.45-.21,8.73-7.29,6.37-15.74,11.25-24.9,14.38-3.29,1.12-6.83-.81-7.67-4.18Z'],
  ['#00C2FF', 'M3.18,38.38c-1.87-9.5-1.87-19.25,0-28.75.67-3.41,4.12-5.51,7.46-4.55l7.53,2.17c-3.16,10.96-3.16,22.54,0,33.5l-7.53,2.17c-3.34.96-6.78-1.14-7.46-4.55Z'],
  ['#FFC200', 'M38.76,28.86c-7.91-8.22-17.94-14.01-29.01-16.75l1.88-7.61c.83-3.37,4.38-5.31,7.67-4.18,9.16,3.13,17.61,8,24.9,14.38,2.61,2.28,2.71,6.32.21,8.73l-5.65,5.43Z'],
  ['#FFFFFF', 'M11.43,5.31h0s0,0,0,0c12.34,3.05,23.56,9.53,32.38,18.69h0s0,0,0,0c-8.81,9.16-20.04,15.64-32.38,18.69h0s0,0,0,0c-3.53-12.21-3.53-25.17,0-37.38Z'],
] as const;

let cached: Promise<Blob> | null = null;

/**
 * The mark as a PNG (the logo and the word, 4:1, transparent), drawn once here on the page because it needs the page's
 * font. A worker can decode a PNG but could not draw this text itself.
 */
export function watermarkImage(): Promise<Blob> {
  cached ??= (async () => {
    const W = 640;
    const H = 160;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    try { await document.fonts.load('600 84px "Noto Sans Variable"', 'Diamotion'); } catch { /* the fallback font is fine for one word */ }
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; // keeps it readable on a white picture; drawn once, not per frame
    ctx.shadowBlur = 10;
    const logo = 120;
    ctx.save();
    ctx.translate(16, (H - logo) / 2);
    ctx.scale(logo / 48, logo / 48);
    for (const [fill, d] of MARK_PATHS) { ctx.fillStyle = fill; ctx.fill(new Path2D(d)); }
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.font = '600 84px "Noto Sans Variable", system-ui, sans-serif';
    ctx.fillText('Diamotion', 16 + logo + 22, H / 2 + 4);
    return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('watermark'))), 'image/png'));
  })();
  return cached;
}
