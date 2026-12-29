'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Tip { text: string; box: DOMRect; beside: boolean }

/**
 * One tooltip for a whole app. Any element with data-tip="..." gets it: after a short pause on hover
 * (mouse only) or on keyboard focus. It appears instantly, below the element, or above when there is no room;
 * data-tip-side="end" puts it beside the element instead.
 */
export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer = 0;
    const hide = () => { window.clearTimeout(timer); setTip(null); };
    const show = (el: HTMLElement, delay: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!el.isConnected) return;
        const r = el.getBoundingClientRect();
        setTip({ text: el.dataset.tip ?? '', box: r, beside: el.dataset.tipSide === 'end' });
      }, delay);
    };
    const target = (e: Event) => (e.target instanceof Element ? (e.target.closest('[data-tip]') as HTMLElement | null) : null);

    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = target(e);
      if (el?.dataset.tip) show(el, 450);
      else hide();
    };
    const focus = (e: FocusEvent) => {
      const el = target(e);
      if (el?.dataset.tip && el.matches(':focus-visible')) show(el, 0);
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('keydown', hide, true);
    document.addEventListener('dragstart', hide, true);
    document.addEventListener('scroll', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerover', over);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('keydown', hide, true);
      document.removeEventListener('dragstart', hide, true);
      document.removeEventListener('scroll', hide, true);
      window.removeEventListener('blur', hide);
    };
  }, []);

  // Measured before paint, so the bubble never shows in the wrong place.
  useLayoutEffect(() => {
    const el = bubble.current;
    if (!tip || !el) return;
    const { width, height } = el.getBoundingClientRect();
    const { box, beside } = tip;
    const clampX = (x: number) => Math.min(Math.max(8, x), window.innerWidth - width - 8);
    if (beside) {
      // Past the target's inline end, clear of the 56px rail it stands in.
      const rtl = document.documentElement.dir === 'rtl';
      el.style.left = `${clampX(rtl ? box.left - 16 - width : box.right + 16)}px`;
      el.style.top = `${box.top + (box.height - height) / 2}px`;
    } else {
      const below = box.bottom + 8 + height <= window.innerHeight - 8;
      el.style.left = `${clampX(box.left + box.width / 2 - width / 2)}px`;
      el.style.top = `${below ? box.bottom + 8 : box.top - 8 - height}px`;
    }
    el.style.visibility = 'visible';
  }, [tip]);

  if (!tip?.text) return null;
  return (
    <div
      ref={bubble}
      role="tooltip"
      style={{ visibility: 'hidden' }}
      className="bg-panel text-fg pointer-events-none fixed z-[70] max-w-64 rounded-lg px-2.5 py-1.5 text-xs shadow-[var(--menu-shadow)]"
    >
      {tip.text}
    </div>
  );
}
