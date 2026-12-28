import { STUDIO_URL } from '@/lib/config';
import { focusRing } from '@/lib/ui';

/** The way into the product on the web. Desktop and mobile downloads will sit beside it. */
export function StudioButton({ label }: { label: string }) {
  return (
    <a
      href={STUDIO_URL}
      className={`bg-crimson text-on-crimson hover:bg-[color-mix(in_oklab,var(--color-crimson)_88%,black)] inline-flex h-12 items-center rounded-full px-8 text-base font-bold shadow-[0_8px_24px_rgb(0_0_0/0.16)] ${focusRing}`}
    >
      <bdi>{label}</bdi>
    </a>
  );
}
