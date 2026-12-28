import { STUDIO_URL } from '@/lib/config';
import { focusRing } from '@/lib/ui';

/** The way into the product on the web. Desktop and mobile downloads will sit beside it. */
export function StudioButton({ label }: { label: string }) {
  return (
    <a
      href={STUDIO_URL}
      className={`bg-fg text-canvas hover:bg-fg-muted inline-flex h-12 items-center gap-2 rounded-full px-8 text-sm font-semibold shadow-[0_8px_24px_rgb(0_0_0/0.16)] ${focusRing}`}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {/* a browser window: a globe here would read as the language menu */}
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M3 9h18M7 6.5h.01M10 6.5h.01" />
      </svg>
      <bdi>{label}</bdi>
    </a>
  );
}
