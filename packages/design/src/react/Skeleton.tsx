import type { ReactNode } from 'react';

// Loading placeholders for both apps: still blocks in the shape of what is coming. No shimmer, no gradient,
// nothing moves. Screens compose these so that loading looks the same everywhere.

/** One block. Give it its size, and a rounding when it is not the small one. */
export function Skeleton({ className = '', rounded = 'rounded-sm' }: { className?: string; rounded?: string }) {
  return <span aria-hidden className={`bg-raised block shrink-0 ${rounded} ${className}`} />;
}

/** Lines of text, the last one shorter. */
export function SkeletonText({ lines = 2, className = '' }: { lines?: number; className?: string }) {
  return (
    <span aria-hidden className={`flex flex-col gap-2 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3 ${i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full'}`} />
      ))}
    </span>
  );
}

/** The area that is loading: announced once, with `label` read out when there is one. */
export function SkeletonRegion({ label, className = '', children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      {label && <span className="sr-only">{label}</span>}
      {children}
    </div>
  );
}
