import { Logo, tile, TOOL_PATHS } from '@diamotion/design/react';

const TOOLS = [
  { d: TOOL_PATHS.cut, place: 'translate-y-4 -rotate-16' },
  { d: TOOL_PATHS.text, place: 'z-10 -ms-2 -rotate-8' },
  { d: TOOL_PATHS.effect, place: 'z-10 -me-2 rotate-8' },
  { d: TOOL_PATHS.audio, place: 'translate-y-4 rotate-16' },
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
