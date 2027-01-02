import { STUDIO_URL } from '@/lib/config';
import { focusRing } from '@diamotion/design/styles';

/** The way into the product on the web. Desktop and mobile downloads will sit beside it. */
export function StudioButton({ label }: { label: string }) {
  return (
    <a
      href={STUDIO_URL}
      className={`bg-fg text-canvas hover:bg-fg-muted inline-flex h-12 items-center rounded-full px-8 text-sm font-semibold ${focusRing}`}
    >
      <bdi>{label}</bdi>
    </a>
  );
}
