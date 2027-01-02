import type { Id } from '@diamotion/engine';
import type { PictureFrame, VideoSource } from '@diamotion/engine/host';
import { ForwardFrameReader } from '@diamotion/engine/media';

/**
 * Frames read continuously: each video clip on screen has a reader that decodes forward a few frames ahead in one stream,
 * instead of seeking for every frame. Used while playing and while exporting. A paused frame or a scrub still uses random
 * access. No DOM here: it runs in the export worker too.
 */
interface Held { source: VideoSource; reader: ForwardFrameReader<PictureFrame> }

export interface Readers {
  /** For renderPlan's `frameFor`. */
  frameFor(layer: { clipId: Id; sourceTime: number }, source: VideoSource): Promise<PictureFrame>;
  /** Lets go of the readers of clips that are no longer on screen (their decoders and frames are limited). */
  prune(active: ReadonlySet<Id>): void;
  /** Lets go of all of them. */
  dispose(): void;
}

export function createReaders(): Readers {
  const held = new Map<Id, Held>();
  return {
    async frameFor(layer, source) {
      let h = held.get(layer.clipId);
      if (!h || h.source !== source) {
        h?.reader.dispose();
        h = { source, reader: new ForwardFrameReader<PictureFrame>((fromUs) => source.stream({ fromUs })) };
        held.set(layer.clipId, h);
      }
      return (await h.reader.frameAt(layer.sourceTime)) ?? source.frames.getFrame(layer.sourceTime);
    },
    prune(active) {
      for (const [id, h] of held) {
        if (!active.has(id)) { h.reader.dispose(); held.delete(id); }
      }
    },
    dispose() {
      for (const h of held.values()) h.reader.dispose();
      held.clear();
    },
  };
}

/** The readers of the preview while it plays. */
const shared = createReaders();
export const playbackFrame = shared.frameFor;
export const pruneReaders = shared.prune;
export const stopPlaybackReaders = shared.dispose;
