'use client';

import { useEffect, useRef, type RefObject } from 'react';

const SIZE = 8;

/**
 * A soft wash of the picture's side colours around the video. No filters: two CSS gradients, fed by an
 * 8-pixel copy of the preview once a second. It fades out before the card's edges, and bright pictures
 * get far less of it, so a white frame does not turn the card grey.
 */
export function Ambient({ source }: { source: RefObject<HTMLCanvasElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const copy = document.createElement('canvas');
    copy.width = copy.height = SIZE;
    const context = copy.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    let last = '';
    const paint = () => {
      const from = source.current;
      if (document.hidden || !ref.current || !from?.width || !from.height) return;
      context.drawImage(from, 0, 0, SIZE, SIZE);
      const { data } = context.getImageData(0, 0, SIZE, SIZE);
      const glow = (first: number, at: number) => {
        const sum = [0, 0, 0];
        for (let y = 0; y < SIZE; y++) {
          for (let x = first; x < first + 2; x++) sum.forEach((_, c) => (sum[c]! += data[(y * SIZE + x) * 4 + c]!));
        }
        const [r, g, b] = sum.map((v) => Math.round(v / (SIZE * 2)));
        const light = (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255;
        const alpha = (0.32 * (1 - 0.85 * light)).toFixed(2);
        return `radial-gradient(32% 50% at ${at}% 50%, rgb(${r} ${g} ${b} / ${alpha}), transparent 100%)`;
      };
      const next = `${glow(0, 36)}, ${glow(SIZE - 2, 64)}`;
      if (next !== last) ref.current.style.backgroundImage = last = next;
    };
    paint();
    const timer = setInterval(paint, 1000);
    return () => clearInterval(timer);
  }, [source]);
  return <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10" />;
}
