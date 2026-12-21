import { describe, expect, it, vi } from 'vitest';
import { drawWatermark, watermarkRect, type Watermark } from '../../src/host/watermark';

const image = { width: 640, height: 160 } as unknown as Watermark['image']; // a 4:1 mark
const base = { image, corner: 'bottom-right' as const, widthFraction: 0.3, margin: 0.04, opacity: 0.9 };

describe('watermarkRect', () => {
  it('is sized from the shorter side, so the mark looks the same on tall, wide and square frames', () => {
    const tall = watermarkRect(base, 1080, 1920);
    const wide = watermarkRect(base, 1920, 1080);
    const square = watermarkRect(base, 1080, 1080);
    expect(tall.w).toBeCloseTo(324, 6);
    expect(wide.w).toBeCloseTo(324, 6);
    expect(square.w).toBeCloseTo(324, 6);
    expect(tall.h).toBeCloseTo(81, 6); // proportions of the image
  });

  it('sits in the chosen corner at the margin from both edges', () => {
    const r = watermarkRect(base, 1920, 1080);
    expect(r.x + r.w).toBeCloseTo(1920 - 43.2, 6);
    expect(r.y + r.h).toBeCloseTo(1080 - 43.2, 6);
    const tl = watermarkRect({ ...base, corner: 'top-left' }, 1920, 1080);
    expect([tl.x, tl.y]).toEqual([43.2, 43.2]);
    const tr = watermarkRect({ ...base, corner: 'top-right' }, 1920, 1080);
    expect(tr.x + tr.w).toBeCloseTo(1920 - 43.2, 6);
    expect(tr.y).toBeCloseTo(43.2, 6);
    const bl = watermarkRect({ ...base, corner: 'bottom-left' }, 1920, 1080);
    expect(bl.x).toBeCloseTo(43.2, 6);
    expect(bl.y + bl.h).toBeCloseTo(1080 - 43.2, 6);
  });
});

describe('drawWatermark', () => {
  const ctx = () => {
    const log: { alpha: number; args: unknown[] }[] = [];
    const c = { globalAlpha: 1, imageSmoothingQuality: 'low', save: vi.fn(), restore: vi.fn(), drawImage: (...args: unknown[]) => log.push({ alpha: c.globalAlpha, args }) };
    return { c: c as never, log };
  };
  it('draws the image once with its opacity, then puts the context back', () => {
    const { c, log } = ctx();
    drawWatermark(c, base, 1920, 1080);
    expect(log.length).toBe(1);
    expect(log[0]!.alpha).toBe(0.9);
    expect((c as { restore: ReturnType<typeof vi.fn> }).restore).toHaveBeenCalledTimes(1);
  });
  it('draws nothing for an invisible or empty mark', () => {
    const a = ctx();
    drawWatermark(a.c, { ...base, opacity: 0 }, 1920, 1080);
    expect(a.log.length).toBe(0);
    const b = ctx();
    drawWatermark(b.c, { ...base, image: { width: 0, height: 0 } as never }, 1920, 1080);
    expect(b.log.length).toBe(0);
  });
});
