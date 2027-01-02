import type { ReactNode } from 'react';

/** Registered sizes, in pixels. */
const SIZES = { xs: 16, sm: 24, md: 32, lg: 48, xl: 64, xxl: 96 } as const;

/**
 * Registered line widths, in viewBox units, by drawn size: small marks get heavier lines so they stay legible.
 * The first entry whose `upTo` holds the size applies.
 */
export const LOGO_STROKES = [
  { upTo: 20, width: 2.4 },
  { upTo: 40, width: 1.9 },
  { upTo: Infinity, width: 1.5 },
] as const;

const VIEW_BOX = '-1.3 -0.55 34.6 34.6';
const OUTLINE = [
  'M29.47,22.95c-4.86,4.25-10.5,7.5-16.6,9.59-2.19.74-4.56-.55-5.11-2.79l-.13-.54c1.07-.27,2.13-.57,3.17-.91.43-.14.86-.29,1.29-.44,2.5-.9,4.91-2.02,7.21-3.35,2.29-1.33,4.47-2.85,6.5-4.56.31-.26.61-.53.91-.8.86-.76,1.7-1.56,2.5-2.4l.39.38c1.67,1.61,1.61,4.3-.13,5.82Z',
  'M6.8,25.88c.22,1.12.5,2.23.82,3.33l-.53.15c-2.22.65-4.52-.76-4.97-3.03-1.25-6.33-1.25-12.83,0-19.16.45-2.27,2.75-3.68,4.97-3.03l.53.15c-.32,1.1-.6,2.21-.82,3.33-.09.41-.17.81-.24,1.21-.47,2.62-.7,5.27-.7,7.92s.23,5.3.7,7.92c.07.4.15.8.24,1.21Z',
  'M29.6,16.37l-.39.38c-.76-.78-1.54-1.54-2.35-2.26-.35-.32-.71-.63-1.07-.93-4.06-3.44-8.7-6.12-13.7-7.92-.43-.15-.86-.3-1.29-.44-1.04-.34-2.1-.64-3.17-.91l.13-.54c.55-2.24,2.92-3.53,5.11-2.79,6.1,2.09,11.74,5.34,16.6,9.59,1.74,1.52,1.8,4.21.13,5.82Z',
];

export type LogoSize = keyof typeof SIZES | number;
/** `filled`: the product and app. `outline`: the company (footer, structured data). `color`: kept for later use. */
export type LogoVariant = 'filled' | 'outline' | 'color';

type Props = {
  /** A preset (xs, sm, md, lg, xl, xxl) or any pixel size. The wordmark and line width follow it. */
  size?: LogoSize;
  variant?: LogoVariant;
  /** Overrides the registered line width of the one-colour marks. */
  stroke?: number;
  /** Show the "Diamotion" wordmark next to the mark. */
  wordmark?: boolean;
  /** A product name after the wordmark, in the serif face and crimson at the same size and weight. */
  product?: string;
  /** Accessible name when only the mark is shown. */
  title?: string;
  className?: string;
};

const COLOR = (
  <>
    <path className="fill-crimson" d="M11.63,43.5l-1.88-7.61c11.07-2.74,21.1-8.53,29.01-16.75l5.65,5.43c2.5,2.41,2.4,6.45-.21,8.73-7.29,6.37-15.74,11.25-24.9,14.38-3.29,1.12-6.83-.81-7.67-4.18Z" />
    <path className="fill-cyan" d="M3.18,38.38c-1.87-9.5-1.87-19.25,0-28.75.67-3.41,4.12-5.51,7.46-4.55l7.53,2.17c-3.16,10.96-3.16,22.54,0,33.5l-7.53,2.17c-3.34.96-6.78-1.14-7.46-4.55Z" />
    <path className="fill-amber" d="M38.76,28.86c-7.91-8.22-17.94-14.01-29.01-16.75l1.88-7.61c.83-3.37,4.38-5.31,7.67-4.18,9.16,3.13,17.61,8,24.9,14.38,2.61,2.28,2.71,6.32.21,8.73l-5.65,5.43Z" />
    <path className="fill-logo-core" d="M11.43,5.31h0s0,0,0,0c12.34,3.05,23.56,9.53,32.38,18.69h0s0,0,0,0c-8.81,9.16-20.04,15.64-32.38,18.69h0s0,0,0,0c-3.53-12.21-3.53-25.17,0-37.38Z" />
  </>
);

/** The Diamotion mark (and optional wordmark). Server-safe: no hooks, no client code. */
export function Logo({ size = 'md', variant = 'filled', stroke, wordmark = false, product, title = 'Diamotion', className = '' }: Props): ReactNode {
  const px = typeof size === 'number' ? size : SIZES[size];
  const width = stroke ?? LOGO_STROKES.find((s) => px <= s.upTo)!.width;

  const mark = (
    <svg
      viewBox={variant === 'color' ? '0 0 48 48' : VIEW_BOX}
      width={px}
      height={px}
      className="shrink-0"
      focusable="false"
      {...(wordmark ? { 'aria-hidden': true } : { role: 'img', 'aria-label': title })}
    >
      {variant === 'color' ? (
        COLOR
      ) : (
        <g
          stroke="currentColor"
          strokeWidth={width}
          strokeLinejoin="round"
          style={{ fill: variant === 'filled' ? 'color-mix(in oklab, currentColor 34%, var(--color-canvas))' : 'none' }}
        >
          {OUTLINE.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      )}
    </svg>
  );

  if (!wordmark) return className ? <span className={className}>{mark}</span> : mark;

  return (
    <span dir="ltr" className={`inline-flex items-center ${className}`} style={{ gap: px * 0.3 }}>
      {mark}
      <span className="font-semibold tracking-tight" style={{ fontSize: px * 0.64, lineHeight: 1 }}>
        Diamotion
        {product && <span className="text-crimson font-serif"> {product}</span>}
      </span>
    </span>
  );
}
