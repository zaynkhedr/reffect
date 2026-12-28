import { STUDIO_URL } from '@/lib/config';
import { focusRing } from '@/lib/ui';

/** The way into the product on the web. Desktop and mobile downloads will sit beside it. */
export function StudioButton({ label, accent = false }: { label: string; accent?: boolean }) {
  // The accent is crimson on the light theme only; on dark, and without it, the button is the plain ink one.
  const red = '[[data-theme=light]_&]:bg-crimson [[data-theme=light]_&]:text-on-crimson [[data-theme=light]_&]:hover:bg-[color-mix(in_oklab,var(--color-crimson)_88%,black)]';
  return (
    <a
      href={STUDIO_URL}
      className={`bg-fg text-canvas hover:bg-fg-muted inline-flex h-12 items-center rounded-full px-8 text-base font-bold shadow-[0_8px_24px_rgb(0_0_0/0.16)] ${accent ? red : ''} ${focusRing}`}
    >
      <bdi>{label}</bdi>
    </a>
  );
}
