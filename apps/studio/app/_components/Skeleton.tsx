import { Skeleton, SkeletonRegion, SkeletonText } from '@reffect/design/react';
import { appBar, column, rail } from '@reffect/design/styles';

// The studio's screens while they load, built from the design system's blocks and measured like the real ones.

/** Project cards in the same ruled cells as the list itself. */
export function GridSkeleton({ label }: { label?: string }) {
  return (
    <SkeletonRegion label={label} className="overflow-x-clip">
      <div className="-me-px grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-3 border-e border-b border-[var(--site-line)] p-3 sm:p-4">
            <Skeleton rounded="rounded-lg" className="aspect-[4/3] w-full" />
            <SkeletonText className="w-3/4" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

export function ProjectsSkeleton() {
  return (
    <SkeletonRegion className="bg-canvas flex h-dvh flex-col">
      <div className="shrink-0 border-b border-[var(--site-line)]">
        <div className={`${column} flex h-16 items-center gap-2`}>
          <Skeleton className="size-6" />
          <span className="ms-auto" />
          {[0, 1, 2].map((i) => <Skeleton key={i} className="size-8" />)}
        </div>
      </div>
      <div className={`${column} flex min-h-0 flex-1 flex-col overflow-hidden !px-0`}>
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[var(--site-line)] px-4 py-8 sm:px-8 sm:py-12">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton rounded="rounded-full" className="h-8 w-28" />
        </div>
        <div className="flex items-center justify-between border-b border-[var(--site-line)] px-4 py-2 sm:px-8">
          <Skeleton rounded="rounded-md" className="h-8 w-40" />
          <Skeleton rounded="rounded-md" className="h-8 w-32 sm:w-56" />
        </div>
        <GridSkeleton />
      </div>
      <div className="shrink-0 border-t border-[var(--site-line)]">
        <div className={`${column} flex min-h-10 items-center`}><Skeleton className="h-3 w-40" /></div>
      </div>
    </SkeletonRegion>
  );
}

/** The editor: top bar, rail and panel, preview, and the timeline with its track heads. */
export function StudioSkeleton() {
  return (
    <SkeletonRegion className="bg-canvas flex h-dvh flex-col">
      <div className={appBar}>
        <div className="flex h-full w-14 shrink-0 items-center justify-center border-e border-[var(--site-line)]"><Skeleton className="size-6" /></div>
        <Skeleton className="h-4 w-36" />
        <span className="ms-auto" />
        <Skeleton className="size-8" />
        <Skeleton className="size-8" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-76 shrink-0 border-e border-[var(--site-line)] lg:flex">
          <div className={rail}>{[0, 1, 2].map((i) => <Skeleton key={i} className="size-10" />)}</div>
          <div className="flex min-w-0 flex-1 flex-col gap-3 p-3">
            <Skeleton className="h-4 w-20" />
            {[0, 1].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 p-6">
          <Skeleton rounded="rounded-md" className="aspect-[9/16] min-h-0 flex-1" />
          <Skeleton rounded="rounded-full" className="size-8" />
        </div>
      </div>
      <div className="flex h-[34dvh] shrink-0 flex-col border-t border-[var(--site-line)] lg:h-60">
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-[var(--site-line)] px-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="size-6" />)}
        </div>
        {['w-3/5', 'w-2/5', 'w-4/5'].map((width) => (
          <div key={width} dir="ltr" className="flex h-12 shrink-0 border-b border-[var(--site-line)]">
            <div className="flex w-24 shrink-0 items-center border-e border-[var(--site-line)] px-3"><Skeleton className="h-3 w-14" /></div>
            <div className="min-w-0 flex-1 px-3 py-2"><Skeleton className={`h-full ${width}`} /></div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}
