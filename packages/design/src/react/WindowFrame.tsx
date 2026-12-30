import type { ReactNode } from 'react';

/**
 * A desktop window frame: three window controls in the brand colours, an optional title, and whatever runs inside. A docked one has no
 * bottom edge, so that it runs into the line below it.
 */
export function WindowFrame({ title, docked = false, className = '', children }: { title?: string; docked?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={`bg-canvas flex min-h-0 flex-col overflow-hidden border border-[var(--site-line)] shadow-[var(--dialog-shadow)] ${docked ? 'rounded-t-lg border-b-0' : 'rounded-lg'} ${className}`}>
      {/* the title bar keeps one direction in every language */}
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
