import { STUDIO_URL } from '@/lib/config';
import { ctaClass } from '@reffect/design/styles';

/** The way into the product on the web. Desktop and mobile downloads will sit beside it. */
export function StudioButton({ label }: { label: string }) {
  return (
    <a
      href={STUDIO_URL}
      className={ctaClass}
    >
      <bdi>{label}</bdi>
    </a>
  );
}
