# Diamotion engine: contract (v1.0.0)

The engine is the product. The studio (and later the mobile app, the desktop app and the public API)
are clients that drive it. This document is the contract between them. When code and this file
disagree, fix one of them in the same commit.

## 1. Principles

1. **Non-destructive.** A project is a small JSON document describing edits. Source media is never
   modified or copied into frames. Frames exist only transiently, while a frame is being produced.
2. **Pure core.** Project model, commands, history and frame planning are pure functions of their
   inputs. No DOM, no I/O, no randomness, no clock. They run in Node, workers and tests.
3. **One render path.** `planFrame(project, time)` describes a frame as data. Preview and export both
   render that plan, so what you see is what you export.
4. **The engine owns the project; the UI owns UI state.** Selection, zoom, panel layout and similar
   state live in the studio. The project, its history and everything derived from it live here.
5. **Async from the start.** The public runtime API is asynchronous and message-shaped, so the engine
   can move into a Web Worker without changing any client.

## 2. Boundaries

- Package `@diamotion/engine` with three public entries (the `exports` field). Everything not exported
  from them is internal:
  - `@diamotion/engine`: the pure core (project, commands, history, frame planning, migrations).
  - `@diamotion/engine/media`: media logic with no DOM (demux, seek planning, frame cache, frame provider).
  - `@diamotion/engine/host`: browser-only code (WebCodecs decoder, sequential decode, thumbnails).
- Forbidden inside the engine: React, Next.js, next-intl, Motion, Tailwind, `@diamotion/design`, and any
  import that leaves `src/`. Enforced by `pnpm --filter @diamotion/engine check:boundaries`.
- `src/core/` and `src/media/` must stay DOM-free (their TypeScript config has no DOM lib). Browser
  code (WebCodecs, Canvas, WebGL, Web Audio) lives in `src/host/` and is reached through interfaces
  such as `DecoderPort`, so the logic around it is tested in Node with fakes.
- Versioning: the package follows semver. It is published only when a consumer outside this repo exists.

## 3. Time

All times are **integer microseconds** (`Us`), the unit WebCodecs uses for timestamps.
Helpers: `seconds()`, `toSeconds()`, `snapToFrame()`, `frameTime()`. Fractions of a microsecond never
enter the model, so there is no floating-point drift on long timelines.

## 4. Project schema (version 3)

```
Project { schemaVersion, id, name, settings{width,height,fps}, media{id -> MediaRef}, tracks[] }
Track   { id, kind: video|audio|text|effect, clips[], muted, hidden, name?, color? }   index 0 = bottom layer
                                                          color: cyan|amber|crimson|green
Clip    { id, start, duration, ...kind fields }                           occupies [start, start+duration)
```

| Clip kind | Extra fields |
|---|---|
| video | `mediaId`, `sourceStart`, `speed`, `volume`, `transform` |
| audio | `mediaId`, `sourceStart`, `speed`, `volume` |
| text | `text`, `style` (with an optional `box` that shapes its background), `transform`, optional `caption.template` |
| effect | `effects[]` (an adjustment layer holding any effects) |

Rules enforced by commands and by `validateProject`:

- Clips on a track are sorted and **never overlap** (touching is fine). Overlap means another track.
- A clip's kind must match its track's kind.
- A media clip's source range must exist: `sourceStart >= 0` and
  `sourceStart + duration * speed <= media.durationUs`.
- All times are integers; `duration > 0`; `speed > 0`.
- An **effect clip is an adjustment layer**: it applies to the composite of every track below it for
  the clip's duration. Video, text and effect clips all carry `effects: EffectInstance[]` (see §4a).
- Project duration is **derived** (end of the last clip), not stored.

## 4a. Effects

A project stores **which effect and its settings**, never what the effect is:
`EffectInstance { id, effect: "diamotion.blur", enabled, version?, params }`, run in list order.

What an effect *is* comes from an `EffectDefinition`: plain data, so it can ship separately (a CDN, a
creator's file) without carrying code. It names its parameters (number, colour, boolean, select, with
ranges and per-language labels), what it can be put on (`video`, `text`, `adjustment`) and how it draws:

- `filter`: up to eight steps from a fixed list (`blur`, `brightness`, `contrast`, `saturate`,
  `hue-rotate`, `grayscale`, `sepia`, `invert`), each amount a number or a scaled parameter. A host runs
  them as Canvas filters today and could run them as shaders later.
- `builtin`: an effect the engine implements itself (chroma key, zoom-in, rgb-split, shake, flash, fade).
  `validateDefinition` refuses these unless told it is checking the shipped catalogue.

`EffectRegistry` holds the definitions in use. A project that names an unknown effect keeps it and draws
without it. `resolveParams` makes the settings valid for a definition (clamped, defaults filled).
The timed builtins read how far through their adjustment layer the frame is and the timeline time (the
shake), through pure functions in `effects/adjust.ts`: same project, same time, same frame in preview and
export.

## 5. Commands

Every edit is a command, applied with `applyCommand(project, command): Result<Project>`. Commands carry
all the ids they need (`newClipId` for splits), so applying one is deterministic. Failures return an
error and never partially apply.

`setSettings`, `renameProject`, `addMedia`, `removeMedia`; tracks: `addTrack`, `removeTrack`, `moveTrack`,
`renameTrack`, `setTrackColor`, `setTrackMuted`; clips: `addClip`, `removeClip`, `moveClip`, `trimClip`,
`splitClip`, `updateClip`; effects on video, text and effect clips: `addEffect`, `removeEffect`,
`updateEffect`, `moveEffect`.

Moving several clips is not a command of its own: `groupShift` (`core/group.ts`) finds the shift nearest to the
one asked for that keeps every clip valid, and the client commits the `moveClip`s as one undo step.

- `trimClip` moves one edge to a timeline time. Trimming the start advances `sourceStart` by
  `delta * speed`; extending it earlier needs source media before the clip.
- `splitClip` creates a second clip starting at the split point, with `sourceStart` advanced
  accordingly.
- `updateClip` accepts a patch (`speed`, `volume`, `transform`, `text`, `style`, ...) and rejects fields that
  do not apply to the clip's kind.
- `setSettings` changes the canvas size without resizing anything: a video's `transform.scale` is relative to
  its own pixels (1 = actual size), text keeps its size in pixels (the stored fractions are rewritten),
  positions stay where they are in the frame.

## 6. History

`createHistory`, `commit`, `commitAll`, `undo`, `redo`. `commitAll` applies several commands as ONE undo step, all or nothing (importing a video is three commands: register the media, create the track, add the clip). Undo is by **snapshots** of immutable projects (structural
sharing keeps them cheap), capped at 100 by default. A failed command leaves history unchanged; a new
edit clears the redo stack.

## 7. Frame planning

`planFrame(project, t)` returns `{ time, width, height, layers[] }`, bottom to top. Each layer is a
video, text or effect layer; an effect layer applies to every layer before it. Source time for a video
layer is `sourceStart + (t - start) * speed`. Hidden tracks are skipped. Audio is planned separately.

## 8. Runtime API (not implemented)

There is no `createEngine()` facade. Clients import the functions above and drive commands, history and
rendering themselves (§14). A message-shaped runtime API stays a future option for mobile, desktop or a
public API, and will be specified when one of them starts.

Audio is decoded and mixed where an `AudioContext` exists, which is the main thread.

## 9. Media

**Storage.** The engine never owns files. `MediaRef` is metadata; the host resolves a `mediaId` to bytes
by id (the studio's implementation uses IndexedDB, `apps/studio/app/_lib/storage.ts`). Thumbnails
and optional low-res proxies are derived data stored by the host, always rebuildable.

**Demux** (`demuxVideo`). Reads the first video track of an MP4/MOV into samples in decode order, with
integer-microsecond timestamps shifted so the first frame is at 0, key-frame flags, the codec string,
the codec configuration record and the **rotation**. Phones record portrait video as landscape frames
plus a rotation matrix and decoders do not apply it, so the engine reports `rotation` (clockwise
degrees to turn the picture upright) and `displaySize()`. Whoever draws a frame applies the rotation
(`drawUpright` does).

**Seek index.** `presentationAt(t)` finds the frame shown at time t (the last frame at or before it).
`planRun` decides what to decode for a frame: from the key frame at or before it, forward in decode
order, so B-frame references are always available.

**Two access paths:**

| Path | Used for | How |
|---|---|---|
| `FrameProvider.getFrame(t)` | scrubbing, paused frame | decode from the GOP's key frame, flush, keep the target and a few following frames in a small LRU cache; requests run one at a time |
| `decodeStream({ fromUs, toUs })` | export, playback, thumbnails | one continuous decode in presentation order with backpressure |

**Frame ownership.** Frames are transient. An open `VideoFrame` pins decoder memory, so unwanted
frames are closed the moment the decoder outputs them. `getFrame` returns a frame **borrowed** from the
cache: draw it at once and never close it. Frames from `decodeStream` belong to the caller, who must
close each one.

**Known gaps:** MP4 edit lists (a start offset is normalized, but cuts are not
applied); mirrored (flipped) video; the whole file is read into memory (fine for phone clips, wrong for
long footage: the host will stream from a `File`/OPFS later); HEVC on systems where the browser cannot
decode it (reported as `media-unsupported`, a proxy or an ffmpeg.wasm fallback comes later); no
low-resolution proxies yet.

## 10. Errors

Fallible functions return `Result<T>` = `{ ok: true, value } | { ok: false, error: { code, message } }`.
Codes: `not-found`, `invalid-argument`, `duplicate-id`, `kind-mismatch`, `overlap`, `beyond-media`,
`media-in-use`, `invalid-project`, `unsupported-schema`, `media-unreadable`, `media-unsupported`. Messages are for developers; clients map codes
to localized text.

## 11. Saved-project versioning

`schemaVersion` is stored in every project. Rules:

1. Opening a project always goes through `migrateProject`: migrate, then validate.
2. A project from a **newer** schema is refused (`unsupported-schema`), never half-opened.
3. A shipped migration is never edited. Schema changes add a new step `n -> n + 1` and a fixture of a
   real version-`n` project to the tests.

## 12. Tests

Vitest. The pure core is tested in Node (`pnpm --filter @diamotion/engine test`). Sandbox spikes graduate
into the engine only together with tests for their pure parts. Browser code is verified in a real
headless Chromium with fixtures whose frame number is encoded in the picture, so a decoded frame can be
identified exactly; `sandbox/media-check` runs the same ideas on your own videos.

## 13. Milestones

| | Scope | State |
|---|---|---|
| M1 | Project model, commands, history, frame planning, migrations, tests | done |
| M2 | Media: demux, random-access frame provider with cache, sequential decode, thumbnails, rotation | done |
| M3 | Render: compose layers, text, per-clip effects and adjustment layers (Canvas first, WebGL if measurements need it) | done (Canvas 2D; no WebGL yet) |
| M4 | Export: encode, mux, audio mix | done in the studio (`apps/studio/app/_lib/export-core.ts`, which needs `mp4-muxer`, a studio dependency). The watermark is drawn by `drawWatermark` (`@diamotion/engine/host`) after every frame |
| M5 | Player: audio master clock, continuous decode for playback | done: `PlaybackClock` and `ForwardFrameReader` in the engine, loop in the host adapter |
| M6 | Worker hosting and `capabilities()` | done for export: it runs in a worker (`export.worker.ts`) with the page as a fallback; `capabilities()` is in the engine. Preview stays on the page |

The strengths of the engine, its present limits and the planned performance work are recorded in
[ENGINE-PERFORMANCE.md](ENGINE-PERFORMANCE.md).

## 14. Clients

The studio (`apps/studio`, Next.js, client-only) is the first client. How it uses the engine:

- A Zustand store holds the engine's `History` (the project and its undo stack) plus UI state
  (playhead, selection, zoom). Every edit is a command through `commitAll`; a refused command shows the
  engine's message and changes nothing.
- Opened media (`VideoSource`) live next to the project, not inside it: they are re-opened from storage
  when a project loads.
- The preview calls `planFrame` and draws the result with the engine's `renderPlan`
  (`@diamotion/engine/host`): video and text layers with their effects, and adjustment layers over everything
  below them. The studio only gives it the effect registry. Export calls the same function.
- Export runs in a worker when the browser has encoders, `OffscreenCanvas` and workers (`capabilities().workerExport`):
  the page sends the project, the original video files, the effect definitions and the web fonts the text uses
  (`prepare`; the worker answers `ready`, or `gave-up` for anything it cannot do, such as a codec only the HTML video
  fallback can play), then the mixed sound (`run`; mixing needs an audio context, so it stays on the page). The worker
  decodes with `ForwardFrameReader`, draws with `renderPlan`, encodes, muxes and writes the file; it sends back progress
  and small pictures of the video being built. When the worker gives up, the same `runExport` runs on the page.
- Saving: the studio keeps each project and its media in the browser (IndexedDB) and saves as it is edited;
  this is the host-side media storage of §9 (`apps/studio/app/_lib/storage.ts`).
- Playback: the sound is scheduled on the Web Audio clock, and the picture follows that clock
  (`PlaybackClock`, `src/media/clock.ts`), delayed by the output latency, so what is shown is what is heard
  and frames are dropped, never the sound. While playing, each video clip on screen is read by a
  `ForwardFrameReader` (`src/media/forward.ts`): one continuous decode a few frames ahead, instead of a seek
  per frame. A paused frame and a scrub still use the random-access `FrameProvider`. The loop that ties them
  together (requestAnimationFrame, the clock, readers per clip) is the host adapter in the studio store; it
  does not need to move into the engine until a worker needs it (M6).
- Timeline interactions (scrub, move, trim, split) all end in engine commands, so every rule
  (no overlap, source range, kinds) is enforced in one place.
- Rule learned the hard way: a store selector must return a stable reference. A selector that builds a
  new array on every call re-renders forever.

## 15. Design decisions

Settled for v1.0.0. Changing one that affects saved projects needs a migration (§11).

1. Integer microseconds instead of fractional seconds.
2. A clip is `start + duration + sourceStart + speed`, replacing `startTime / endTime / trimStart / trimEnd`.
3. Project duration is derived instead of stored.
4. No overlapping clips within a track.
5. Effect clips act as adjustment layers over everything below them, and hold the same `effects` list as any clip (schema 3).
6. Undo by snapshots instead of inverse commands.
7. Text size is a fraction of the frame height (resolution independent). The background box (`style.box`: radius,
   padding, offset and opacity) is optional and measured in multiples of the font size; without it the background is
   a square-cornered rectangle around the text. The Android app does not read it yet.

## Captions and alignment

- A caption is a text clip with `caption: { template }`. The id names a built-in or saved text template; the clip
  keeps its own full style, so a project does not depend on the template being present.
- Saved templates live in the browser, not in the project. Updating one restyles the linked clips of the open
  project in a single undo step.
- `parseCaptions` reads SubRip, WebVTT or plain lines, and returns cues that never overlap. There is no automatic
  transcription.
- `alignInFrame` places an element's box at one of nine anchors within margins, and returns a `transform` position.
