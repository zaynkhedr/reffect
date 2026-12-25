'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * The picture's colours, spilled softly over the card behind it. Cheap on purpose: a 32-pixel copy of the preview,
 * four times a second, stretched and blurred by the browser. Nothing runs while the tab is hidden.
 */
export function Ambient({ source }: { source: RefObject<HTMLCanvasElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    const paint = () => {
      const from = source.current;
      if (document.hidden || !from?.width || !from.height) return;
      context.drawImage(from, 0, 0, 32, 32);
    };
    paint();
    const timer = setInterval(paint, 250);
    return () => clearInterval(timer);
  }, [source]);
  return <canvas ref={ref} width={32} height={32} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full scale-110 opacity-40 blur-3xl" />;
}
