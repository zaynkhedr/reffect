'use client';

import { useEffect, useState } from 'react';

/* Slow horizontal ripples: noise stretched sideways bends what is behind, as water does. */
const WAVE = (
  <svg width="0" height="0" focusable="false">
    <filter id="glass-wave" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.008 0.07" numOctaves="1" seed="4" result="noise" />
      <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
      <feDisplacementMap in="SourceGraphic" in2="soft" scale="22" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </svg>
);

/**
 * Progressive frosted glass for a bar that content scrolls under. Nothing shows at the top of the page; once the page
 * is scrolled, what passes under
 * the bar ripples and sinks into a blur that is strongest at the top edge and fades out below. No fill edge, no line.
 * Put it first inside a positioned bar that has no background.
 */
export function GlassBackdrop() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 4);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <span aria-hidden className="glass-backdrop" data-scrolled={scrolled || undefined}>
      <span />
      <span />
      <span />
      <span />
      <span />
      {WAVE}
    </span>
  );
}
