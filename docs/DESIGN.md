# Design system: `@reffect/design`

The single source of the look of the site (`apps/web`) and the studio (`apps/studio`). A change made here reaches both.

## 1. Where to make a change

| To change | File (in `packages/design/src`) |
|---|---|
| Colour, radius, font, motion | `tokens.ts`, then regenerate `theme.css` |
| Hairline, shadow, menu, tooltip, headline | `ui.css` |
| The coloured wallpaper of a first screen | `wash.css` |
| A button, a field, a piece of the editor grid | `styles.ts` |
| A React component | `react/` |
| Dark and light behaviour | `theme.ts` |

```bash
pnpm --filter @reffect/design build   # writes theme.css from tokens.ts (never edit it by hand)
pnpm --filter @reffect/design check   # fails when theme.css is stale
pnpm typecheck
```

## 2. Using it in an app

```css
@import "tailwindcss";
@import "@reffect/design/theme.css";
@import "@reffect/design/wash.css";
@import "@reffect/design/ui.css";   /* also makes Tailwind read the classes in styles.ts and react/ */
```

```ts
import { color, motion } from '@reffect/design';
import { iconBtn } from '@reffect/design/styles';
import { Logo } from '@reffect/design/react';
import { themeScript } from '@reffect/design/theme';
```

The package ships TypeScript source, so each app lists it in `transpilePackages`.

## 3. Tokens (`tokens.ts`)

### Colours

The default Tailwind palette is removed, so these are the only colours. In CSS the names are written `fg-muted`.

| Name | Dark | Light | Used for |
|---|---|---|---|
| `canvas` | `#08060A` | `#FFFFFF` | App background |
| `bg` | `#110F14` | `#F7F6F9` | Cards and sections |
| `panel` | `#17141B` | `#F4F3F6` | Panels and menus |
| `raised` | `#25212B` | `#E8E6EC` | Hover and pressed |
| `line` | white 10% | ink 10% | Borders |
| `line-strong` | white 18% | ink 18% | Stronger borders |
| `fg` | `#FFFFFF` | `#08060A` | Primary text |
| `fg-muted` | `#D4D4D4` | `#45424C` | Secondary text and icons |
| `fg-subtle` | `#A3A3A3` | `#6B6872` | Hints |
| `focus` | `#00C2FF` | `#0077A8` | Focus ring, open panel, menu highlight, separators, timeline selection |
| `logo-core` | `#FFFFFF` | `#08060A` | Centre of the mark |

Brand colours are the same in both themes: `cyan #00C2FF`, `amber #FFC200`, `crimson #FF002C`, `green #00FF2C`.
Text on them is `on-cyan`, `on-amber` and `on-green` (`#171717`) and `on-crimson` (white). `white` and `black`
are for drawing over footage only. Timeline signals (`track`): `audio` cyan, `text` amber, `effect` crimson,
`video` neutral.

### Radius, type and motion

- `radius`: `sm` 8px, `md` 10px, `lg` 16px, `xl` 24px.
- `font`: `sans` is Noto Sans and `serif` is Noto Serif, with Noto Sans Arabic and Noto Naskh Arabic; `mono` is the
  system face. `fontByLang` puts the Hebrew, Devanagari, Japanese, Korean or Chinese face first for that language.
- `motion.duration` in seconds: `fast` 0.12, `base` 0.2, `slow` 0.36.
- `motion.ease`: `standard`, `enter`, `exit`. `motion.spring` for springs.

## 4. Shared look

### `ui.css`

| Item | Purpose |
|---|---|
| `--site-line` | Grid hairlines (opaque, so crossing lines do not add up) |
| `--menu-edge` | Border of menus and tooltips |
| `--menu-shadow`, `--dialog-shadow` | Depth of menus and of dialogs |
| `--tile-from`, `-to`, `-edge`, `-shadow` | Raised tool tiles |
| `.headline` | Serif headline |
| `menu-surface` | Menu surface: translucent, blurred, hairline border, short drop. The opener positions it |
| `menu-item` | A 28px row, filled with `focus` under the pointer or keyboard; with `data-danger` it is red, and filled red with white text |
| `tip-surface` | Tooltip with the same material and border |

### Loading

`Skeleton`, `SkeletonText` and `SkeletonRegion` from `@reffect/design/react`. Blocks are still and flat, and
follow the measurements of the screen that is coming. A screen keeps its own layout next to its components.

### `wash.css`

`hero-wash`: three soft lights in the brand colours with a fine grain. Static.

## 5. Recipes (`styles.ts`)

Class strings for `className`.

| Name | Description |
|---|---|
| `focusRing`, `focusRingError`, `linkFocus` | Focus ring: default, error, links |
| `primaryBtn`, `secondaryBtn` | Full-width form buttons |
| `fieldBase` | Input field |
| `pillPrimary`, `pillSecondary` | Small 32px pill: filled or outlined |
| `ctaClass` | The site's large call to action |
| `createBtn` | "New project" |
| `importBtn` | Imports the first clip |
| `iconBtn`, `iconBtnOn` | Icon button, idle and on |
| `ghostBtn`, `textBtn` | Quiet text button (two names, one recipe) |
| `railButton`, `rail` | Side rail button and the rail |
| `railButtonOn`, `railButtonOff` | The open panel (soft blue with a blue icon) and the others |
| `appBar` | Editor header |
| `panelBar`, `timelineBar` | Panel header and timeline header |
| `sectionCard`, `sectionLabel` | Editor section and its title |
| `column` | The site's ruled column |
| `textArea`, `searchField` | Multi-line and search fields: hairline edge, accent halo on focus |
| `segmented`, `segment` | Segmented control; mark the chosen segment with `aria-pressed` |
| `dangerBtn` | Confirms a destructive dialog |
| `TRACK_FILL`, `CLIP_TINT` | Track button fill and clip tint: `cyan` `amber` `crimson` `green` |

## 6. Components (`react/`)

A component takes its text as props and never reads an app's state.

| Component | Props | Notes |
|---|---|---|
| `Logo` | `size` (`xs` `sm` `md` `lg` `xl` `xxl` or a number), `wordmark`, `title`, `className` | Server safe |
| `ThemeToggle` | Standard `button` attributes | Pass `aria-label` and `className` |
| `TooltipLayer` | None | Mount once. Any element with `data-tip` gets a tooltip; `data-tip-side="end"` places it beside |
| `ResizeHandle` | `orientation`, `value`, `min`, `max`, `invert`, `rtl`, `label`, `onChange`, `onReset`, `className` | A hairline that becomes a 2px blue line on hover, focus or drag. Arrow keys and double-click work |
| `Switch` | `checked`, `onChange`, `label` | |
| `Checkbox` | Standard `input` attributes except `type` | Rounded square that fills with the accent; wrap it in a `label` |
| `WindowFrame` | `title`, `className`, `children` | Desktop window frame |
| `tile`, `TOOL_PATHS` | | Tool tile style and the `cut`, `text`, `effect`, `audio` drawings |

### Icons

Icons take the text colour and accept `size` (default 16) and `className`. Exceptions: `PlayIcon` and `PauseIcon`
accept `size` only; `SeekIcon` takes `n` (seconds), `forward` and `size` (default 18).

`UndoIcon` `RedoIcon` `SplitIcon` `TrashIcon` `PlusIcon` `MinusIcon` `UploadIcon` `FolderIcon` `FilmIcon` `PlayIcon` `PauseIcon` `SearchIcon` `HelpIcon` `LanguageIcon` `TextIcon` `SparklesIcon` `NodesIcon` `RepeatIcon` `Back10Icon` `Forward10Icon` `MagnetIcon` `MaximizeIcon` `MinimizeIcon` `SettingsIcon` `ImageIcon` `MusicIcon` `FileIcon` `ChevronUpIcon` `ChevronDownIcon` `MoreIcon` `RippleIcon` `ArrowStartIcon` `CpuIcon` `MessageIcon` `UserIcon` `CheckIcon` `XIcon` `AlignStartIcon` `AlignCenterIcon` `AlignEndIcon` `DownloadIcon` `SpeakerIcon` `SpeakerOffIcon` `SystemIcon` `SeekIcon` `PointerIcon`

## 7. Dark and light (`theme.ts`)

- `themeScript`: inline it in `<body>`; before the first paint it applies the `theme` key of `localStorage`, or the system setting.
- `toggleTheme()`: switches and saves.
- `watchTheme()`: follows the system, other tabs and Back navigation. Returns its cleanup.

The site and the studio share one origin, so they share the choice.

## 8. Outside the package

`Modal`, `Select`, `ContextMenu`, `CommandSearch`, the projects page and the timeline stay in `apps/studio`, because
they depend on its state and strings. They take their look from `styles.ts` and `ui.css`. Components that read the
site's language stay in `apps/web`.

## 9. Rules for additions

1. Use colour names (`fg`, `canvas`, `focus`). Write `white` or `black` only over footage.
2. Write class names in full; Tailwind cannot see names assembled at run time.
3. A style used by both apps belongs in `styles.ts`; a component without app state belongs in `react/`.
4. Use logical properties (`start`, `end`, `ps`) so right-to-left languages work.
5. Update this document with every addition.
