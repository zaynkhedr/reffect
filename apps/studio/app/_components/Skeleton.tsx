// Still blocks in the shape of the page that is coming: no shimmer, nothing moves.
const Block = ({ className }: { className: string }) => <div className={`bg-raised rounded-sm ${className}`} />;

export function GridSkeleton() {
  return (
    <div aria-busy="true" className="bg-bg grid grid-cols-2 gap-4 rounded-xl p-4 md:grid-cols-3 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="bg-panel flex flex-col gap-2 rounded-lg p-3">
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
    <div className="bg-canvas min-h-dvh">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pt-4">
        <div className="flex justify-between"><Block className="size-8" /><Block className="h-8 w-48" /></div>
        <Block className="h-7 w-32" />
        <GridSkeleton />
      </div>
    </div>
  );
}

export function StudioSkeleton() {
  return (
    <div aria-busy="true" className="bg-canvas flex h-dvh flex-col gap-2 p-2">
      <div className="flex h-9 items-center justify-between"><Block className="h-6 w-56" /><Block className="h-6 w-72" /></div>
      <div className="flex min-h-0 flex-1 gap-2">
        <div className="bg-bg w-14 rounded-sm" />
        <div className="bg-bg hidden w-72 rounded-sm md:block" />
        <div className="bg-bg flex flex-1 items-center justify-center rounded-sm"><Block className="aspect-[9/16] h-3/4" /></div>
      </div>
      <div className="bg-bg flex h-56 flex-col justify-end gap-1 rounded-sm p-3">
        {[0, 1, 2].map((i) => <div key={i} className="flex gap-1"><Block className="h-12 w-28" /><Block className="h-12 flex-1" /></div>)}
      </div>
    </div>
  );
}
