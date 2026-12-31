# Engine performance: current state, review of the upgrade proposal, and plan

This document reviews the proposal "Progressive Multi-Tier Rendering and Smart Batch Baking" against the code as
it stands. It records what the engine does well, what limits it today, and the order of work recommended. No
performance measurements were taken for this review: statements about cost come from reading the code and are to
be confirmed by the measurements in Phase 0.

## 1. What the engine has achieved

| Strength | What it gives | Where |
|---|---|---|
| A pure core with no DOM: project, commands, history, frame planning | Deterministic, testable in Node, reusable by other clients | `src/core` |
| One render path: preview and export both draw `planFrame` through `renderPlan` | The export matches the preview by construction | `src/host/render.ts` |
| Integer microseconds for all times | No accumulated floating-point drift in the model | `src/core/time.ts` |
| Effects described as data, not code | The same definition can be compiled to another renderer without changing saved projects | `src/effects` |
| Two decode paths: random access with a frame cache, and one forward stream | Scrubbing and playback or export each use the right access pattern | `src/media` |
| Export in a worker, with a page fallback | The interface stays responsive | studio `export.worker.ts` |
| Fallbacks: software decoding and an HTML video sampler | More files open on more devices | `src/host/source.ts` |
| Versioned schema with migrations, a boundary check and unit tests | Safe to change | `src/core/migrate.ts`, `test/` |

Milestones M1 to M6 of [ENGINE.md](ENGINE.md) are in place, with these limits: the renderer is Canvas 2D (no
WebGL), the preview is drawn 540 px wide, there are no low-resolution proxies, and a media file is read into
memory whole.

The Android app is a separate Kotlin engine that uses Media3. It shares the project format and test fixtures, not
this code. Its first measurement (10 s of 4K on the reference phone) is in [ANDROID.md](ANDROID.md): first frame
2.8 s, seek about 3 s, export 11.4 s.

## 2. What limits speed today

In the order they are expected to matter.

1. **Effect canvases are requested with `willReadFrequently`.** `drawVideo` sets it on both scratch canvases
   whenever a clip has a key or more than one effect. It asks the browser for a canvas kept in main memory, so
   filters such as blur are likely to run on the processor. Only the chroma key reads pixels back.
2. **Timeline thumbnails decode the whole video.** `generateThumbnails` decodes every frame to keep at most about
   40. A 60 s clip at 30 fps with a key frame every 2 s is 1800 frames decoded, against 30 key frames. The pictures
   are also rebuilt each time a project is opened.
3. **Text is drawn again on every frame**, including its shadow blur and outline, although it rarely changes.
4. **The decode loops poll with timers** (`decodeStream`, the decoder port, export backpressure). Browsers round
   nested timers up to about 4 ms, which can leave the decoder or encoder idle.
5. **Chroma key is a loop over every pixel in JavaScript**, and RGB split composites the frame three times.
6. **Whole-file loading** costs memory and delays the first picture of a large file.

Separately, **filters do not work where `CanvasRenderingContext2D.filter` is missing**. It is still disabled by
default in Safari, so the filter effects are not drawn there.

## 3. Review of the proposal

### 3.1 Progressive thumbnails: adopt, in a simpler form

The goal (pictures across the whole clip at once, more detail on zoom) is right. Three points need correcting.

- A base of 3 times powers of 2 does not align with key frames. Their spacing is chosen by whatever encoded the
  source, not by the frame rate. Use the file's own sync samples, which the demuxer already lists.
- Integer microseconds already prevent drift. A subdivision scheme does not change that.
- Several workers each with a decoder compete for a small number of hardware decoder sessions. One decoder fed
  only key frames is simpler and is the better first step.

Recommended: first pass, the key frames nearest to evenly spaced times; second pass, decode between key frames only
for the range in view at the current zoom; store the results so that reopening costs nothing.

### 3.2 Shader fusion: adopt, as a render graph

This is the largest gain available, and it also fixes the missing filters. Corrections:

- Not everything fits one pass. Colour operations (brightness, contrast, saturation, hue, grayscale, sepia,
  invert, opacity, chroma key) can be fused. Blur and other neighbourhood effects need their own passes: two
  directional passes at reduced resolution for a large blur.
- Fused colour operations clamp at different points from a chain of CSS filters. Compare pictures against the
  current renderer with a stated tolerance before switching.
- A `VideoFrame` can be uploaded as a texture, and a frame can be made from the canvas, but the platform does not
  promise that neither is copied. Treat "zero copy" as something to measure, not a requirement.
- On Android, Media3 already runs effects on the GPU between decoder and encoder. Write effects for it rather than
  a hand-built OpenGL pipeline.

### 3.3 Baked chunks: defer, and do not pass them through to export

- **A count of effects is not a cost.** One large blur can cost more than four colour adjustments. Trigger on
  measured render time against the frame budget.
- **Copying cached chunks into the export is fragile.** They must match the export's codec configuration, size,
  frame rate and bit rate, start on a key frame, and already contain everything above them, including the
  watermark that every free export carries. A change of export size invalidates them all.
- **The alternative, decoding a chunk and encoding it again, loses quality** and saves only the effect work, which
  the GPU renderer makes small.
- **The proposed cache key is incomplete.** It omits transforms, source offset and speed, layer order, canvas size,
  frame rate, fonts, effect versions, the progress of timed effects, the watermark and the renderer version.
  `planFrame` already describes a frame completely and is pure: hash the plans of a range together with the output
  size and renderer version, and nothing can be forgotten.

A cache for **preview** playback may still be worth having for heavy sections. Decide after Phase 2 measurements.

### 3.4 Acceptance criteria: restate

| Proposed | Issue | Replacement |
|---|---|---|
| The engine stays DOM-free | Only `core` and `media` are DOM-free today; `host` is browser code | `check:boundaries` passes; GPU and storage code live in `host`, scheduling and keys in `media` or `core` |
| Thumbnails in under 300 ms | Depends on device, file size and codec, and the file is read first | Measured from the end of demux on named reference devices |
| Export at least 60% faster | No baseline exists, and there is no multi-pass CPU export to compare with by that name | A target set after Phase 0, per reference project and device |

## 4. Plan

Each phase ships on its own and is kept only if the measurements show the gain.

**Phase 0, measure.** A repeatable benchmark: three reference projects (cuts only; several effects and text;
chroma key over video), reporting export time split into waiting for decode, rendering and waiting for encode, plus
time to first thumbnail and seek time. Run it on a mid-range phone and a laptop.

**Phase 1, small changes with no new architecture.**

1. Use `willReadFrequently` only on the canvas the chroma key reads.
2. Draw each text layer once and reuse the bitmap until the text or style changes.
3. Replace timer polling with the codecs' `dequeue` events and direct wake-ups.
4. Build thumbnails from key frames first, and keep them.
5. Move from `mp4-muxer`, which its author has deprecated, to its successor, Mediabunny.

**Phase 2, GPU renderer.** A WebGL2 implementation behind the same `renderPlan` interface: compile effect
definitions into a graph, fuse colour steps, separate blur passes, key in a shader, cached text textures. Keep
Canvas 2D as the fallback. Picture comparison tests guard the match between them.

**Phase 3, large media.** Stream the demuxer from the file instead of loading it whole, and make low-resolution
proxies for preview. Export keeps using the originals.

**Phase 4, only if still needed.** A preview render cache keyed by frame plans. Copying untouched source samples
straight into an export is possible only for ranges with no effect, text, transform or watermark and a matching
format, so it is a later option for paid exports.

**Android** follows separately: proxies first (seek is its weakest measurement), then shared effect definitions on
Media3.

## 5. Decisions needed

1. Which devices are the reference for measurements.
2. Whether Safari filter support is required, which would raise the priority of Phase 2.
3. Whether Phase 1 begins before the benchmark is complete (items 1 and 5 are safe either way).
