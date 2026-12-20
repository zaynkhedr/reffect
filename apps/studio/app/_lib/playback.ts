import type { Id } from '@reffect/engine';
import type { PictureFrame, VideoSource } from '@reffect/engine/host';
import { ForwardFrameReader } from '@reffect/engine/media';

/**
 * Frames for playback. While playing, each video clip on screen has a reader that decodes forward a few frames ahead in
 * one continuous stream, instead of seeking for every frame. A paused frame or a scrub still uses random access.
 */
interface Held { source: VideoSource; reader: ForwardFrameReader<PictureFrame> }

const held = new Map<Id, Held>();

export async function playbackFrame(layer: { clipId: Id; sourceTime: number }, source: VideoSource): Promise<PictureFrame> {
  let h = held.get(layer.clipId);
  if (!h || h.source !== source) {
    h?.reader.dispose();
    h = { source, reader: new ForwardFrameReader<PictureFrame>((fromUs) => source.stream({ fromUs })) };
    held.set(layer.clipId, h);
  }
  return (await h.reader.frameAt(layer.sourceTime)) ?? source.frames.getFrame(layer.sourceTime);
}

/** Lets go of the readers of clips that are no longer on screen (their decoders and frames are limited). */
export function pruneReaders(active: ReadonlySet<Id>): void {
  for (const [id, h] of held) {
    if (!active.has(id)) { h.reader.dispose(); held.delete(id); }
  }
}

export function stopPlaybackReaders(): void {
  for (const h of held.values()) h.reader.dispose();
  held.clear();
}
