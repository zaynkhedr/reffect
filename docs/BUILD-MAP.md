# Build map

Where the project stands and what comes next. Only what is proven graduates into the product.

```mermaid
flowchart LR
  E["Engine"] --> S["Studio<br/>/studio"]
  D["Design tokens"] --> S
  D --> W["Web<br/>/"]
  E -. "same project format" .-> A["Android<br/>(planned)"]
  W -- "serves" --> S
  X["sandbox/media-check"] -. "tests" .-> E
```

## Done up to v1.1.0 (Beta)

| Area | What exists |
|---|---|
| Engine | Project model (schema 3), commands, undo, frame planning, MP4/MOV demux, seeking, playback clock, Canvas 2D rendering, effects |
| Studio | Video, audio, text and effect tracks; trim, split, snap, ripple, group move; phone and tablet layout; local projects; MP4 export in the background; multilingual |
| Web | Multilingual landing, terms and privacy; sign up / sign in preview; sitemap and robots |
| Delivery | Two Vercel projects, one domain (see [DEPLOYMENT.md](DEPLOYMENT.md)) |

## Next: native Android

Planned in [ANDROID.md](ANDROID.md). It starts with a measured spike before any interface work.

## Web backlog

1. Test on iPhone Safari; pinch-to-zoom and a lighter 4K preview on phones.
2. Stream large files instead of reading them whole into memory.
3. Add CI that runs typecheck, tests and build.
4. Add interface tests for the studio; today the tests cover the engine.
5. Ads: choose a provider for the export card slot (`registerExportAdProvider`).
6. Real accounts, then cloud sync and paid plans.

## Decisions

- The studio works with no account.
- The engine is framework-free TypeScript; the UI is a shell on top of it.
- One domain: web at `/`, studio at `/studio`, so both share storage and the language cookie.
- Styling: Tailwind with brand tokens defined once in `packages/design`.
- Typography: Readex Pro for Arabic and Latin, self-hosted; other scripts use system fonts.
- Watermark and ads are decided in one place, `apps/studio/app/_lib/entitlements.ts`. The check runs in the
  browser, so it is not enforcement: paid plans will need a server.
