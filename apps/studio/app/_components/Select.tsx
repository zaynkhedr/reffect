'use client';

import { Children, isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { CheckIcon } from '@diamotion/design/react';

type Option = { value?: string | number; disabled?: boolean; children?: ReactNode };

/** A drop-in for <select> with <option> children, drawn in the studio's own menu style. */
export function Select({ value, onChange, className = '', children }: { value: string | number; onChange(e: { target: { value: string } }): void; className?: string; children: ReactNode }) {
  const [at, setAt] = useState<{ top: number; left: number; width: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const options = Children.toArray(children).filter(isValidElement).map((c) => (c as ReactElement<Option>).props);
  const current = options.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!at) return;
    const close = (e: Event) => { if (!root.current?.contains(e.target as Node)) setAt(null); };
    // On window, so Escape closes the menu before the dialog sees it.
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setAt(null); } };
    document.addEventListener('pointerdown', close);
    document.addEventListener('scroll', close, true);
    window.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('scroll', close, true); window.removeEventListener('keydown', key, true); };
  }, [at]);

  return (
    <div ref={root}>
      <button type="button" aria-haspopup="listbox" aria-expanded={!!at} className={`${className} flex items-center justify-between gap-2`}
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); const h = Math.min(240, options.length * 28 + 14); setAt(at ? null : { top: r.bottom + h + 4 > window.innerHeight ? r.top - h - 4 : r.bottom + 4, left: r.left, width: r.width }); }}>
        <span className="truncate">{current?.children ?? value}</span><span aria-hidden className="text-fg-subtle">▾</span>
      </button>
      {at && (
        <div role="listbox" style={at} className="menu-surface fixed z-[60] flex max-h-60 flex-col overflow-y-auto">
          {options.map((o) => (
            <button key={String(o.value)} type="button" role="option" aria-selected={o === current} disabled={o.disabled}
              onClick={() => { setAt(null); onChange({ target: { value: String(o.value) } }); }}
              className="menu-item">
              {o.children}
              {o === current && <span className="text-focus inline-flex"><CheckIcon size={16} /></span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
