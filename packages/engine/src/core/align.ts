// Placing an element against the frame's edges or centre, leaving margins.

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type AlignX = 'left' | 'center' | 'right';
export type AlignY = 'top' | 'middle' | 'bottom';

/**
 * The transform position (fractions of the frame, from its centre) that puts an element at an anchor of the area the
 * margins leave. All lengths are in the same unit. A centred element is centred between the margins, so unequal
 * margins move it. A turned element is measured by the upright box around it.
 */
export function alignInFrame(frame: { w: number; h: number }, box: { w: number; h: number }, x: AlignX, y: AlignY, margins: Margins, rotation = 0): { x: number; y: number } {
  const a = (rotation * Math.PI) / 180;
  const w = Math.abs(box.w * Math.cos(a)) + Math.abs(box.h * Math.sin(a));
  const h = Math.abs(box.w * Math.sin(a)) + Math.abs(box.h * Math.cos(a));
  const place = (anchor: 0 | 1 | 2, size: number, item: number, before: number, after: number) => {
    const centre = anchor === 0 ? before + item / 2 : anchor === 2 ? size - after - item / 2 : before + (size - before - after) / 2;
    return (centre - size / 2) / size;
  };
  return {
    x: place(x === 'left' ? 0 : x === 'right' ? 2 : 1, frame.w, w, margins.left, margins.right),
    y: place(y === 'top' ? 0 : y === 'bottom' ? 2 : 1, frame.h, h, margins.top, margins.bottom),
  };
}
