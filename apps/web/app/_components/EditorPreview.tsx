'use client';

import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';

const LOOP = 8000; // one pass of the playhead, in ms

// Clip positions are fractions of the loop.
const EFFECTS = [
  { id: 'zoom', label: 'Zoom', start: 0.06, end: 0.24 },
  { id: 'rgb', label: 'RGB Split', start: 0.28, end: 0.48 },
  { id: 'shake', label: 'Shake', start: 0.52, end: 0.7 },
  { id: 'flash', label: 'Flash', start: 0.76, end: 0.9 },
] as const;
const TEXT = { start: 0.14, end: 0.82 };
const WAVE = Array.from({ length: 64 }, (_, i) => 24 + Math.round(Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45)) * 72));

const span = (start: number, end: number) => ({ left: `${start * 100}%`, width: `${(end - start) * 100}%` });
const lane = 'relative h-8 rounded-md bg-white/[0.04]';
const clip = 'absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-md text-xs font-medium whitespace-nowrap';

/** A working miniature of the editor: the playhead runs, and each effect shows on the frame as it passes. */
export function EditorPreview({ title }: { title: string }) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const time = useRef(0.34);
  const scrubbing = useRef(false);
  const [now, setNow] = useState({ effect: 'rgb', text: true });

  const seek = (p: number) => {
    time.current = p;
    root.current?.style.setProperty('--p', `${p * 100}%`);
    const effect = EFFECTS.find((e) => p >= e.start && p < e.end)?.id ?? '';
    const text = p >= TEXT.start && p < TEXT.end;
    setNow((prev) => (prev.effect === effect && prev.text === text ? prev : { effect, text }));
  };

  useEffect(() => {
    const el = root.current;
    if (!el || reduce) return;
    let frame = 0;
    let last = 0;
    const tick = (t: number) => {
      if (last && !scrubbing.current) seek((time.current + (t - last) / LOOP) % 1);
      last = t;
      frame = requestAnimationFrame(tick);
    };
    // Runs only while on screen.
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduce]);

  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (!scrubbing.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    seek(Math.min(0.999, Math.max(0, (e.clientX - box.left) / box.width)));
  };
  const release = () => {
    scrubbing.current = false;
  };

  const is = (id: string) => now.effect === id;

  return (
    <div ref={root} className="mx-auto flex w-full flex-col gap-6 select-none" style={{ '--p': '34%' } as React.CSSProperties}>
      {/* The frame */}
      <div className="relative mx-auto aspect-video w-full max-w-2xl overflow-hidden rounded-lg border border-white/10 bg-black">
        <div className={`absolute inset-0 transition-transform duration-700 ease-standard ${is('zoom') ? 'scale-125' : ''} ${is('shake') ? 'preview-shake' : ''}`}>
          <div className="absolute inset-0 bg-linear-to-b from-[#26252c] to-[#0d0c10]" />
          <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className={`absolute inset-0 size-full ${is('rgb') ? '[filter:drop-shadow(6px_0_0_var(--color-cyan))_drop-shadow(-6px_0_0_var(--color-crimson))]' : ''}`}>
            <circle cx="232" cy="56" r="20" fill="#e4e4e7" />
            <path d="M0 180V132l64-48 56 44 48-32 80 56 40-20 32 16v32Z" fill="#52525b" />
            <path d="M0 180v-24l88-32 72 40 56-20 104 36Z" fill="#27272a" />
          </svg>
          <p dir="auto" className={`absolute inset-x-4 bottom-6 text-center text-lg font-semibold text-white sm:text-2xl ${now.text ? '' : 'invisible'} ${is('rgb') ? '[text-shadow:3px_0_var(--color-cyan),-3px_0_var(--color-crimson)]' : 'drop-shadow-lg'}`}>
            {title}
          </p>
        </div>
        {is('flash') && <div className="preview-flash absolute inset-0 bg-white" />}
      </div>

      {/* The timeline: drag anywhere on it to scrub */}
      <div
        className="relative flex touch-pan-y flex-col gap-2"
        onPointerDown={(e) => {
          scrubbing.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          scrub(e);
        }}
        onPointerMove={scrub}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div className={lane}>
          <div className={`${clip} bg-white/25`} style={span(0, 1)} />
        </div>
        <div className={lane}>
          <div className={`${clip} ${now.text ? 'bg-amber text-black' : 'bg-white/15'}`} style={span(TEXT.start, TEXT.end)}>T</div>
        </div>
        <div className={lane}>
          {EFFECTS.map((e) => (
            <div key={e.id} className={`${clip} ${is(e.id) ? 'bg-crimson text-on-crimson' : 'bg-white/15 text-white/70'}`} style={span(e.start, e.end)}>
              {e.label}
            </div>
          ))}
        </div>
        <div className={`${lane} flex items-center justify-between gap-px px-2`}>
          {WAVE.map((h, i) => (
            <span key={i} className="bg-cyan/50 w-1 rounded-full" style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="pointer-events-none absolute -top-2 -bottom-2 left-[var(--p)] w-0.5 -translate-x-1/2 rounded-full bg-white">
          <span className="absolute -top-1 left-1/2 size-3 -translate-x-1/2 rounded-full bg-white" />
        </div>
      </div>
    </div>
  );
}
