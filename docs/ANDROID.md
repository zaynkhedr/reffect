# Android app: plan

Status: **planning**. No Android code exists yet.

## Goal

A native Android editor that behaves and looks like the web studio, with preview and export fast enough
to compare with leading mobile editors. No WebView. The performance goal is measured, not assumed.

## Principles

1. **Same behaviour, same design.** The web studio is the reference; only the components differ.
2. **Hardware does the heavy work:** `MediaCodec` for video, the GPU for compositing and effects.
3. **One project format.** Both apps read and write schema 3 ([ENGINE.md](ENGINE.md) §4).
4. **No Android Studio required.** Everything builds from the command line.

## Stack

| Layer | Choice |
|---|---|
| Language | Kotlin. C++ (NDK) only if measurements call for it |
| Interface | Jetpack Compose |
| Export | Media3 Transformer |
| Preview | Media3 CompositionPlayer (experimental: see risks) |
| Effects and text | OpenGL ES shaders |
| Build | Gradle Wrapper, JDK, Android command-line tools |

## Layout

```
apps/android/
  app/      screens and components (Compose)
  engine/   plain Kotlin: model, commands, undo, snapping (no Android imports)
  media/    decode, preview, export, effects
```

Gradle is wrapped by root scripts, so the repository keeps one entry point:
`pnpm android:build` (APK), `pnpm android:test`, `pnpm android:install`.

## Parity with the web

| Area | Reference in the web code |
|---|---|
| Model, commands, undo, group move | `packages/engine/src/core` |
| Effects | `packages/engine/src/effects` |
| Phone layout: preview, timeline, bottom tabs, sheet | `apps/studio/app/_components/Studio.tsx` |
| Touch: swipe scrolls; tap selects, then drag | `apps/studio/app/_components/Timeline.tsx` |
| Colours, radii | `packages/design/src/tokens.ts` |
| Typeface | Readex Pro (bundled) |
| Languages and texts | `apps/studio/app/_lib/strings.ts` and `locales/`, right-to-left for Arabic |
| Free-tier watermark | `apps/studio/app/_lib/entitlements.ts` |

The engine is rewritten in Kotlin. To keep the two from drifting, shared JSON fixtures (a project, a list of
commands, the expected result) live in `fixtures/` and run in both test suites.

## Stages

Each stage ends with something to try on a real phone. The next starts when it passes.

| Stage | Work | Passes when |
|---|---|---|
| 0. Spike | One 4K clip, one text, one effect: preview and export | Preview plays and seeks smoothly; export matches preview |
| 1. Foundation | Build scripts, CI, Kotlin engine, fixtures | A clean machine builds the APK with one command |
| 2. Core editor | Import, timeline, trim, split, move, undo, save | A short video can be cut and exported |
| 3. Parity | Text, audio tracks, effects, languages, settings | Everything in the table above works |
| 4. Release | Real-device testing, size, privacy text, store listing | Signed release build |

Stage 0 records: dropped frames during playback, time to seek, export time against video length,
peak memory and APK size. Targets are agreed after the first measurement, on the same phone.

## Risks

- **CompositionPlayer is experimental.** If stage 0 shows it cannot carry the preview, we write our own
  preview renderer (ExoPlayer or `MediaCodec` with OpenGL), which is considerably more work.
- **Two engines** to maintain; fixtures reduce drift but do not remove the cost.
- **Device variety:** codec limits differ between phones, especially for 4K and several video layers.

## Open decisions

- Test phone model and Android version, which also set the minimum supported version.
- Application id (proposed: `app.reffect.studio`). It cannot change after publishing.
- Distribution: Google Play, direct APK, or both.
