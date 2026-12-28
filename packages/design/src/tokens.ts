/**
 * Reffect design tokens: the single source of truth.
 * `src/theme.css` is generated from this file (`pnpm --filter @reffect/design build`).
 * Use these values from TypeScript where CSS variables are not reachable
 * (canvas drawing in the engine, Motion animations, tests).
 */

export const color = {
  // Page background across the product (a near-black with a slight violet tint).
  // The studio keeps bg/panel below; on the site, bg is the card surface above this canvas.
  canvas: '#08060A', // the app's base colour; bg, panel and raised are lighter steps of it

  // Neutral UI (dark-first). Names match the brand document.
  bg: '#110F14', // cards and sections on the canvas
  panel: '#17141B', // panels, menus and timeline
  raised: '#25212B', // hover / selected surfaces
  line: 'rgb(255 255 255 / 0.10)', // hairline borders
  lineStrong: 'rgb(255 255 255 / 0.18)',

  fg: '#FFFFFF', // primary text
  fgMuted: '#D4D4D4', // Neutral-300: secondary text and icons
  fgSubtle: '#A3A3A3', // Neutral-400: hints, disabled

  // Brand accents: small touches only, never large backgrounds.
  cyan: '#00C2FF',
  amber: '#FFC200',
  crimson: '#FF002C',
  green: '#00FF2C',

  // Text placed on top of a brand color (see README for contrast notes).
  onCyan: '#171717',
  onAmber: '#171717',
  onGreen: '#171717',
  onCrimson: '#FFFFFF',

  white: '#FFFFFF',
  black: '#000000',
} as const;

/** Signal system from the brand document, applied to the timeline. */
export const track = {
  audio: color.cyan,
  text: color.amber,
  effect: color.crimson,
  video: color.fgSubtle, // not defined in the brand document yet: neutral for now
} as const;

export const radius = {
  sm: '8px', // sections, clips and compact controls in the studio
  md: '10px',
  lg: '16px',
  xl: '24px',
} as const;

export const font = {
  // Readex Pro covers Arabic and Latin. The web app loads it from @fontsource-variable/readex-pro.
  sans: '"Readex Pro Variable", "Readex Pro", ui-sans-serif, system-ui, "Segoe UI", Tahoma, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const;

export const motion = {
  /** Seconds: the unit Motion (the animation library) expects. */
  duration: { fast: 0.12, base: 0.2, slow: 0.36 },
  /** Cubic-bezier control points, usable by Motion directly. */
  ease: {
    standard: [0.2, 0, 0, 1],
    enter: [0, 0, 0.2, 1],
    exit: [0.4, 0, 1, 1],
  },
  spring: { type: 'spring', stiffness: 400, damping: 32 },
} as const;
