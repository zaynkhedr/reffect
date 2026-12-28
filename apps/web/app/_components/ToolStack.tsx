import { Logo } from './Logo';

/** Editing tools drawn as overlapping app icons, fanned around the Reffect mark. */
const ICONS = {
  trim: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',
  text: 'M5 7V5h14v2M12 5v14M9 19h6',
  effects: 'm12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2 2-7Z',
  audio: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
};

const tile =
  'relative flex shrink-0 items-center justify-center rounded-[28%] border border-white/10 bg-linear-to-b from-[#343437] to-[#161618] shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_16px_32px_rgb(0_0_0/0.6)]';

function Tool({ icon, className }: { icon: keyof typeof ICONS; className: string }) {
  return (
    <span className={`${tile} size-12 text-white/70 sm:size-16 ${className}`}>
      <svg viewBox="0 0 24 24" className="size-6 sm:size-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={ICONS[icon]} />
      </svg>
    </span>
  );
}

export function ToolStack() {
  return (
    <div aria-hidden dir="ltr" className="flex items-center justify-center pb-4">
      <Tool icon="trim" className="translate-y-4 -rotate-16" />
      <Tool icon="text" className="z-10 -ms-2 -rotate-8" />
      <span className={`${tile} z-20 -mx-2 size-16 sm:size-24`}>
        <Logo size="lg" />
      </span>
      <Tool icon="effects" className="z-10 -me-2 rotate-8" />
      <Tool icon="audio" className="translate-y-4 rotate-16" />
    </div>
  );
}
