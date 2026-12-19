/**
 * What the effects of an adjustment layer do to the picture below them, at one instant. Pure and deterministic (no
 * randomness, no clock): the same project, time and progress give the same frame in the preview and in an export.
 */
export type AdjustmentName = 'zoom-in' | 'rgb-split' | 'shake' | 'flash' | 'fade';

export interface Overlay { color: '#ffffff' | '#000000'; alpha: number }

export interface Adjustment {
  /** Size of the picture, 1 = unchanged. */
  scale: number;
  /** Shift, as a fraction of the frame width. */
  dx: number;
  dy: number;
  /** Colour-channel separation, as a fraction of the frame width. 0 = none. */
  split: number;
  /** Plain colour laid over the picture. */
  overlays: Overlay[];
}

export const NO_ADJUSTMENT: Adjustment = { scale: 1, dx: 0, dy: 0, split: 0, overlays: [] };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeInOut = (t: number) => t * t * (3 - 2 * t);

/**
 * `intensity` is 1 for the default strength (the effect's percentage divided by 100), `progress` runs 0..1 across the
 * clip, `seconds` is the time on the timeline (it only drives the shake).
 */
export function adjustmentFor(name: AdjustmentName, intensity: number, progress: number, seconds: number): Adjustment {
  const k = Math.max(0, intensity);
  const p = clamp01(progress);
  switch (name) {
    case 'zoom-in': return { ...NO_ADJUSTMENT, scale: 1 + 0.35 * k * easeInOut(p) };
    case 'shake': {
      const amp = 0.012 * k; // two slow waves per axis: irregular enough to read as a shake, and always the same
      return {
        ...NO_ADJUSTMENT,
        scale: 1 + amp * 3, // the picture grows a little so the edges never show
        dx: amp * (0.6 * Math.sin(seconds * 41.3) + 0.4 * Math.sin(seconds * 67.1 + 1.3)),
        dy: amp * (0.6 * Math.sin(seconds * 47.9 + 0.7) + 0.4 * Math.sin(seconds * 71.3 + 2.1)),
      };
    }
    case 'flash': return { ...NO_ADJUSTMENT, overlays: [{ color: '#ffffff', alpha: clamp01(k * (1 - p) * (1 - p)) }] };
    case 'fade': return { ...NO_ADJUSTMENT, overlays: [{ color: '#000000', alpha: clamp01(k * p) }] };
    case 'rgb-split': return { ...NO_ADJUSTMENT, split: 0.012 * k * (0.4 + 0.6 * Math.sin(Math.PI * p)) };
  }
}

/** Several adjustments one after the other: sizes multiply, shifts and separations add, overlays stack. */
export function combineAdjustments(list: readonly Adjustment[]): Adjustment {
  return list.reduce<Adjustment>(
    (acc, a) => ({ scale: acc.scale * a.scale, dx: acc.dx + a.dx, dy: acc.dy + a.dy, split: acc.split + a.split, overlays: [...acc.overlays, ...a.overlays] }),
    NO_ADJUSTMENT,
  );
}

export const isNoAdjustment = (a: Adjustment): boolean => a.scale === 1 && a.dx === 0 && a.dy === 0 && a.split === 0 && a.overlays.every((o) => o.alpha <= 0);
