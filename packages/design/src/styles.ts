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
export const ctaClass = `bg-fg text-canvas hover:bg-fg-muted inline-flex h-12 items-center rounded-full px-8 text-base font-bold ${focusRing}`;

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
/** A side panel's fixed head, and the main tools fixed under it: both stay while the list scrolls. */
export const panelHead = `${panelBar} border-b border-[var(--site-line)]`;
export const panelTools = 'flex shrink-0 gap-2 border-b border-[var(--site-line)] p-2 *:flex-1';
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

// ---- form controls
// No transition: a field must change with the theme at the same moment as the surface around it.
const control = 'border border-[var(--site-line)] outline-2 outline-transparent';
/** A focused field: an accent edge with a soft halo, not a heavy ring. */
const halo = 'focus:border-focus focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-focus)_25%,transparent)]';
/** A multi-line field. */
export const textArea = `bg-canvas text-fg placeholder:text-fg-subtle w-full resize-none rounded-md p-3 text-sm ${control} ${halo}`;
/** A search field with a magnifier at its start. */
export const searchField = `bg-canvas text-fg placeholder:text-fg-subtle h-8 w-full rounded-md ps-8 pe-3 text-xs ${control} ${halo}`;
/** A field that takes a value, drawn like the search field. Add the height, the width and the text size. */
export const valueField = `bg-canvas text-fg placeholder:text-fg-subtle rounded-md px-3 disabled:opacity-60 ${control} ${halo}`;
/** The same field as a box around an input and its unit. */
export const valueBox = `bg-canvas text-fg flex items-center gap-1 rounded-md px-2 ${control} focus-within:border-focus focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-focus)_25%,transparent)]`;
/** A full-width action inside a panel: a solid hairline, no fill. */
export const actionBtn = `border-line-strong text-fg hover:bg-raised flex h-9 w-full shrink-0 items-center justify-center gap-2 rounded-md border text-xs font-medium ${ease} ${ring}`;
/** A card inside a panel: a hairline, no fill. */
export const outlineCard = 'flex flex-col gap-3 rounded-md border border-[var(--site-line)] p-3';
/** A segmented control: the track, and one choice in it (mark the chosen one with aria-pressed). */
export const segmented = 'bg-bg flex h-8 shrink-0 items-center gap-0.5 rounded-md border border-[var(--site-line)] p-0.5';
export const segment = `text-fg-muted hover:text-fg aria-pressed:bg-raised aria-pressed:text-fg inline-flex h-full items-center gap-1.5 rounded-[6px] px-3 text-xs whitespace-nowrap aria-pressed:font-semibold ${ease} ${ring}`;
/** Separate tabs with no track behind them: the chosen one is tinted like the rail's (mark it with aria-pressed). */
export const tabs = 'flex shrink-0 items-center gap-1';
export const tab = `text-fg-muted hover:text-fg hover:bg-raised aria-pressed:bg-focus/15 aria-pressed:text-focus inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs whitespace-nowrap aria-pressed:font-semibold ${ease} ${ring}`;
/** The confirming button of a destructive dialog. */
export const dangerBtn = `bg-crimson text-on-crimson inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium hover:opacity-90 ${ease} ${ring}`;
/** Choices merged into one ruled box, two to a row. The 1px gaps over a line colour draw the rules. */
export const tileGrid = 'bg-line-strong border-line-strong grid shrink-0 grid-cols-2 gap-px overflow-hidden rounded-md border bg-clip-padding';
/** One choice in a tileGrid. An odd last one takes the whole row. The focus ring is inset, so the box cannot clip it. */
export const tileCell = `bg-canvas hover:bg-raised flex h-16 min-w-0 flex-col items-center justify-center gap-1.5 px-2 text-center text-xs font-medium last:odd:col-span-2 ${ease} focus-visible:shadow-[inset_0_0_0_2px_var(--color-fg)]`;
