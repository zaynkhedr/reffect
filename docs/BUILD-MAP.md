# Build map

Where the project stands and what comes next. Only what is proven graduates into the product.

```mermaid
flowchart LR
  E["Engine"] --> S["Studio<br/>/studio"]
  D["Design tokens"] --> S
  D --> W["Web<br/>/"]
  W -- "serves" --> S
  X["sandbox/media-check"] -. "tests" .-> E
```

## Done in v1.0.0 (MVP Beta)

| Area | What exists |
|---|---|
| Engine | Project model (schema 3), commands, undo, frame planning, MP4/MOV demux, seeking, playback clock, Canvas 2D rendering, effects |
| Studio | Video, audio, text and effect tracks; trim, split, snap, ripple, group move; local projects; MP4 export in the background; eight languages |
| Web | Landing, terms and privacy in eight languages; sign up / sign in preview; sitemap and robots |
| Delivery | Two Vercel projects, one domain (see [DEPLOYMENT.md](DEPLOYMENT.md)) |

## Next

1. Test on real phones (iPhone Safari, Android): import, Arabic text, export.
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
