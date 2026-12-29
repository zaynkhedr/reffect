// Every shared class recipe, for both apps. Literal strings on purpose, so Tailwind can see every class.

const ease = 'transition-shadow duration-200 ease-standard outline-2 outline-transparent';
const ring = 'focus-visible:shadow-[0_0_0_2px_var(--color-fg)]';

// ---- the site: forms and links
const base = 'outline-2 outline-transparent transition-[box-shadow,border-color] duration-200 ease-standard focus-visible:border-transparent';
/** Focus state: the border disappears and a 2px cyan shadow ring eases in. */
export const focusRing = `${base} focus-visible:shadow-[0_0_0_2px_var(--color-focus)]`;
/** Same, in crimson, for fields that are in an error state. */
export const focusRingError = `${base} focus-visible:shadow-[0_0_0_2px_var(--color-crimson)]`;
export const linkFocus = `${focusRing} rounded-md`;
export const primaryBtn = `bg-fg text-canvas hover:bg-fg-muted h-12 w-full rounded-full font-medium disabled:opacity-60 ${focusRing}`;
// The secondary button keeps its border at rest.
export const secondaryBtn = `border border-line-strong text-fg hover:bg-raised flex h-12 w-full items-center justify-center gap-2 rounded-full font-medium ${focusRing}`;
export const fieldBase = 'bg-canvas text-fg placeholder:text-fg-subtle h-12 w-full rounded-lg border px-4 text-start text-base';

// ---- buttons
const pill = `inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-medium ${ease} ${ring} disabled:cursor-default disabled:opacity-60`;
/** Fully round, as everywhere in the product. */
export const pillPrimary = `${pill} bg-fg text-canvas hover:bg-fg-muted`;
export const pillSecondary = `${pill} border border-line-strong text-fg hover:bg-raised disabled:text-fg-subtle`;
/** The large call to action of the site. */
export const ctaClass = `bg-fg text-canvas hover:bg-fg-muted inline-flex h-12 items-center rounded-full px-8 text-base font-bold shadow-[0_8px_24px_rgb(0_0_0/0.16)] ${focusRing}`;

export const iconBtn = `text-fg-muted hover:text-fg hover:bg-raised inline-flex size-8 shrink-0 items-center justify-center rounded-sm disabled:pointer-events-none disabled:opacity-35 ${ease} ${ring}`;
/** An icon button that is switched on. */
export const iconBtnOn = `bg-raised text-fg inline-flex size-8 shrink-0 items-center justify-center rounded-sm ${ease} ${ring}`;
/** A quiet text button for header and toolbar controls: no fill until hovered. */
export const ghostBtn = `text-fg-muted hover:text-fg hover:bg-raised inline-flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs ${ease} ${ring}`;
export const textBtn = ghostBtn;

// ---- the editor's ruled grid
/** A button of the side rail, and the logo above it. */
export const railButton = `inline-flex size-10 shrink-0 items-center justify-center rounded-sm ${ease} ${ring}`;
export const rail = 'flex w-14 shrink-0 flex-col items-center gap-1 border-e border-[var(--site-line)] p-2';
export const appBar = 'flex h-12 shrink-0 items-center gap-2 border-b border-[var(--site-line)] pe-3';
export const panelBar = 'flex h-10 shrink-0 items-center ps-3 pe-1.5';
export const timelineBar = `${panelBar} border-b border-[var(--site-line)]`;
export const sectionCard = 'bg-canvas flex min-h-0 min-w-0 flex-col overflow-hidden';
export const sectionLabel = 'text-fg-muted text-xs font-medium';
/** The site's ruled column. */
export const column = 'mx-auto w-full max-w-6xl border-x border-[var(--site-line)] px-4 sm:px-8';

// ---- timeline colours
export const TRACK_FILL = { cyan: 'bg-cyan text-on-cyan', amber: 'bg-amber text-on-amber', crimson: 'bg-crimson text-on-crimson', green: 'bg-green text-on-green' } as const;
export const CLIP_TINT = { cyan: 'bg-cyan/30', amber: 'bg-amber/35', crimson: 'bg-crimson/30', green: 'bg-green/30' } as const;

/** The compact ink button of the projects page. */
export const createBtn = `bg-fg text-canvas hover:bg-fg-muted inline-flex h-8 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${ease} ${ring}`;
/** The full-width button that brings the first clip in. */
export const importBtn = `bg-fg text-canvas hover:bg-fg-muted inline-flex h-12 w-full items-center justify-center gap-2 rounded-full font-medium disabled:opacity-60 ${ease} ${ring}`;

/** A rail button that is the open panel, and one that is not. */
export const railButtonOn = 'bg-focus/15 text-focus';
export const railButtonOff = 'text-fg-muted hover:text-fg hover:bg-raised';
