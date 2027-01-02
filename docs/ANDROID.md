# Android app: plan

Status: **plan agreed**. No Android code exists yet.

## Goal

A native Android editor that behaves and looks like the web studio, with preview and export fast enough
to compare with leading mobile editors. No WebView. The performance goal is measured, not assumed.

## Principles

1. **Same behaviour, same design.** The web studio is the reference; only the components differ.
2. **Hardware does the heavy work:** `MediaCodec` for video, the GPU for compositing and effects.
3. **One project format.** Both apps read and write schema 3 ([ENGINE.md](ENGINE.md) §4).
4. **No Android Studio required.** Everything builds from the command line.

## Low-end first

The app targets the weakest phones it can, to reach as many people as possible. Stronger phones get more,
but nothing essential depends on them.

- Minimum Android: **6.0 (API 23)**, the floor of current Jetpack libraries.
- Reference device: Xiaomi Redmi Note 8 2021. Every stage is accepted on it; phones weaker than it
  still need to be found for testing.
- Both 64-bit and 32-bit ARM (`arm64-v8a`, `armeabi-v7a`) for any native code.
- Large sources are previewed at reduced resolution (proxy); export uses the original.
- What the device's codecs cannot do (resolution, number of video layers) is detected and limited with a
  clear message, never a crash.
- Few dependencies, R8 shrinking and resource shrinking to keep the download small.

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
| 0. Spike | One 1080p clip and one 4K clip, one text, one effect: preview and export on the reference device | Preview plays and seeks smoothly; export matches preview |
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

## Stage 0 results

Redmi Note 8 2021 (M1908C3JGG), Android 13, 3840×2160 source, 10 s, debug build:

| Measure | Result |
|---|---|
| First frame | 2.8 s |
| Seek | 2.8 to 3.1 s |
| Export (with effect and text) | 11.4 s, 19 MB |
| Peak memory during export | 702 MB |

Seeking is too slow: scaling the preview does not reduce the cost of decoding 4K. Next: make a real
low-resolution proxy file on import and preview that. The 1080p run is still to be recorded.

## Decisions

- Application id: `app.diamotion.com`. It cannot change after publishing.

## Stage 1 progress

- Done: Kotlin engine for tracks and clips (add, remove, move, trim, split), undo, group shift, with tests; CI
  runs them; root `android:*` scripts (need Gradle 9.1 and the Android SDK installed).
- Done: reads and writes the web project file (fields not used yet are preserved); `fixtures/edit.json` runs in
  both engines.
- Left: editing commands for effects, transforms, text and tracks; Gradle Wrapper.
- Stage 0 seek time accepted for now; a proxy file is revisited if it gets in the way.

## Stage 2 progress

- First editor screen (Compose): preview, one video track, import, tap to select and seek, split, delete, undo.
- Project saved after every edit; drag to move and trim; 1080×1920 export with the free-tier mark.
- Studio icons and track cards; a text track (add, edit, move, trim; drawn in preview and export).
- Effect layers: zoom in, shake, flash, fade to black, with the web's formulas (checked by `fixtures/effects.json`).
- Effect intensity; text size and colour.
- Projects screen: several projects, newest first, delete.
- Project names and thumbnails; a sound track (one picker for video and audio), heard up to the end of the picture.
- Readex Pro across the app and in the video; time shown as on the web.
- Left: RGB split (needs a shader), volume and fades.

## Open decisions

- Distribution: Google Play, direct APK, or both.
