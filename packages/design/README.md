# @diamotion/design

Brand tokens for Diamotion. `src/tokens.ts` is the source of truth; `src/theme.css` is generated
from it for Tailwind v4.

```bash
pnpm --filter @diamotion/design build   # regenerate src/theme.css
pnpm --filter @diamotion/design check   # fail if theme.css is stale (use in CI)
```

## Use

In a Tailwind v4 stylesheet:

```css
@import "tailwindcss";
@import "@diamotion/design/theme.css";
```

Then use utilities such as `bg-bg`, `bg-panel`, `text-fg`, `text-fg-muted`, `border-line`,
`text-cyan`, `bg-track-audio`, `rounded-lg`, `ease-standard`.
In TypeScript: `import { color, track, motion } from "@diamotion/design"`.

The default Tailwind palette is removed on purpose (`--color-*: initial`), so every color in
the product comes from this file.

## Rules

- Radius: `sm` is 8px, used by the studio for sections, clips and compact controls.

- `canvas` (`#08060A`) is the base colour of the whole product. `bg`, `panel` and `raised` are
  lighter steps of it for cards, menus and hover states.
- Dark-first. The light theme (`light` in `tokens.ts`) is the same semantic names, switched on by
  `data-theme="light"` on `<html>`. The site and the studio both use it.
  Use `fg`, `canvas` and the other names, not `white` or `black`, so both themes work.
- Brand colors (cyan, amber, crimson, green) are accents: small touches, not large backgrounds.
- Timeline signals follow the brand document: audio is cyan, text is amber, effects and export are crimson.
- Contrast ratios are below (WCAG minimum: 4.5 for small text, 3 for large or bold text).
  White text on crimson is 4.0, so use it only for large or bold text (for example the export button label).
  Cyan, amber and green take dark text, never white.
- Spacing steps (Tailwind units): 2, 3, 4, 6, 8, 12, 16, 24, 32. Controls in menus are `h-8`.

| Pair | Ratio |
|---|---|
| fg on bg | 19.1 |
| fgMuted on bg | 12.9 |
| fgSubtle on bg | 7.6 |
| fgMuted on panel | 12.3 |
| cyan on bg | 9.2 |
| amber on bg | 11.8 |
| crimson on bg | 4.8 |
| green on bg | 13.9 |
| onGreen on green | 13.1 |
| onCyan on cyan | 8.7 |
| onAmber on amber | 11.1 |
| onCrimson (white) on crimson | 4.0 |
| bg-colored text (#171717) on crimson | 4.5 |

## Shared look

`@diamotion/design/ui.css` holds what both apps draw the same way: the hairline colour, shadows, raised
tiles, headlines, and the `menu-surface` / `menu-item` utilities every dropdown uses.
`@diamotion/design/theme` is the one dark/light behaviour: the script for before the first paint,
`toggleTheme` and `watchTheme`.

## Components and recipes

- `@diamotion/design/styles`: every shared class recipe (buttons, fields, the editor's grid, timeline colours).
- `@diamotion/design/react`: Logo, icons, ThemeToggle, Tooltip layer, ResizeHandle, Switch, WindowFrame, loading placeholders, tool tiles.
- Selection controls come in two styles: separate tabs (`tabs`, `tab`) and the segmented control (`segmented`, `segment`).

Change a look here and both apps follow. Components here take text as props and never read an app's state.

Full reference: [docs/DESIGN.md](../../docs/DESIGN.md).
