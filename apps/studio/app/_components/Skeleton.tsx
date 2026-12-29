import { column } from '@reffect/design/styles';

// Still blocks in the shape of the page that is coming: no shimmer, nothing moves.
const Block = ({ className }: { className: string }) => <div className={`bg-raised rounded-sm ${className}`} />;

export function GridSkeleton() {
  return (
    <div aria-busy="true" className="grid grid-cols-2 gap-4 p-4 md:grid-cols-3 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <Block className="aspect-[4/3] w-full" />
          <Block className="h-4 w-2/3" />
          <Block className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export function ProjectsSkeleton() {
  return (
    <div aria-busy="true" className="bg-canvas flex h-dvh flex-col">
      <div className="h-16 shrink-0 border-b border-[var(--site-line)]" />
      <div className={`${column} flex-1 !px-0`}>
        <div className="border-b border-[var(--site-line)] px-4 py-12 sm:px-8"><Block className="h-12 w-48" /></div>
        <GridSkeleton />
      </div>
    </div>
  );
}

export function StudioSkeleton() {
  return (
    <div aria-busy="true" className="bg-canvas flex h-dvh flex-col">
      <div className="flex h-12 items-center justify-between border-b border-[var(--site-line)] px-3"><Block className="h-6 w-56" /><Block className="h-6 w-24" /></div>
      <div className="flex min-h-0 flex-1">
        <div className="w-14 border-e border-[var(--site-line)]" />
        <div className="hidden w-62 border-e border-[var(--site-line)] md:block" />
        <div className="flex flex-1 items-center justify-center p-8"><Block className="aspect-[9/16] h-3/4" /></div>
      </div>
      <div className="flex h-56 flex-col justify-end gap-1 border-t border-[var(--site-line)] p-3">
        {[0, 1, 2].map((i) => <div key={i} className="flex gap-1"><Block className="h-12 w-28" /><Block className="h-12 flex-1" /></div>)}
      </div>
    </div>
  );
}
