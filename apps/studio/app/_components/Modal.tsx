'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { T } from '../_lib/strings';
import { ArrowStartIcon } from '@diamotion/design/react';
import { ghostBtn, sectionLabel } from '@diamotion/design/styles';

/** A plain centred dialog. The page behind is only dimmed, never blurred: blur is expensive and this is a video editor. */
export function Modal({ title, onClose, children, maxWidth = '32rem', sheet = false }: { title: string; onClose(): void; children: ReactNode; maxWidth?: string; sheet?: boolean }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('input, button:not([data-close])')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab' || !box.current) return;
      const items = [...box.current.querySelectorAll<HTMLElement>('input, button, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !(el as HTMLButtonElement).disabled);
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('keydown', key, true); before?.focus?.(); };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth }} className="bg-panel flex max-h-[min(42rem,92vh)] w-full flex-col overflow-hidden rounded-sm shadow-[var(--dialog-shadow)]">
        {sheet ? <h2 className="px-6 pt-6 pb-2 text-center text-base font-semibold">{title}</h2> : (
        <header className="flex h-12 shrink-0 items-center gap-2 px-2">
          <button type="button" data-close onClick={onClose} className={ghostBtn}>
            <span className="inline-flex rtl:-scale-x-100"><ArrowStartIcon size={16} /></span>
            {T.close}
          </button>
          <h2 className={`${sectionLabel} ms-auto me-2`}>{title}</h2>
        </header>
        )}
        <div className="overflow-y-auto px-6 pt-3 pb-6">{children}</div>
      </div>
    </div>
  );
}
