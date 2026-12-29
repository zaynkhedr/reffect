import type { ReactNode } from 'react';

/** A desktop window frame: the three lights, a title, and whatever runs inside. */
export function MacWindow({ title, className = '', children }: { title?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`bg-canvas flex min-h-0 flex-col overflow-hidden rounded-lg border border-[var(--site-line)] shadow-[var(--dialog-shadow)] ${className}`}>
      {/* the lights stay on the left in every language, as on a Mac */}
      <div dir="ltr" className="bg-bg grid h-9 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-[var(--site-line)] px-3">
        <span aria-hidden className="flex gap-2">
          <span className="bg-crimson size-3 rounded-full" />
          <span className="bg-amber size-3 rounded-full" />
          <span className="bg-green size-3 rounded-full" />
        </span>
        {title && <span className="bg-canvas text-fg-subtle rounded-sm px-8 py-1 text-[11px] leading-none">{title}</span>}
      </div>
      {children}
    </div>
  );
}
