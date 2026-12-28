import { Logo } from './Logo';

const tile =
  'flex shrink-0 items-center justify-center rounded-[28%] border border-[var(--tile-edge)] bg-linear-to-b from-[var(--tile-from)] to-[var(--tile-to)] shadow-[var(--tile-shadow)]';

const TOOLS = [
  { d: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12', place: 'translate-y-4 -rotate-16' },
  { d: 'M5 7V5h14v2M12 5v14M9 19h6', place: 'z-10 -ms-2 -rotate-8' },
  { d: 'm12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2 2-7Z', place: 'z-10 -me-2 rotate-8' },
  { d: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z', place: 'translate-y-4 rotate-16' },
];

/** The landing page's fan of tools around the mark, standing still: this is a workplace. */
export function ToolTiles() {
  const tool = ({ d, place }: (typeof TOOLS)[number]) => (
    <span key={d} className={`${tile} text-fg/70 size-12 sm:size-16 ${place}`}>
      <svg viewBox="0 0 24 24" className="size-6 sm:size-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    </span>
  );
  return (
    <div aria-hidden dir="ltr" className="flex items-center justify-center pb-4">
      {TOOLS.slice(0, 2).map(tool)}
      <span className={`${tile} relative z-20 -mx-2 size-16 sm:size-24`}><Logo size="lg" /></span>
      {TOOLS.slice(2).map(tool)}
    </div>
  );
}
