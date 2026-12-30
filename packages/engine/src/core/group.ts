import type { Us } from './time';
import type { Id, MediaRef, Track } from './types';

/**
 * How far a set of clips can move together: the shift nearest to `wanted` that keeps every one of them at or after
 * zero and off the clips that stay put. `to` names the track a clip lands on, when it changes.
 */
export function groupShift(tracks: readonly Pick<Track, 'id' | 'clips'>[], ids: readonly Id[], wanted: Us, to: Readonly<Record<Id, Id>> = {}): Us {
  const moving = new Set(ids);
  let min = -Infinity;
  const blocked: [Us, Us][] = []; // shifts strictly inside one of these would overlap
  for (const track of tracks) {
    for (const clip of track.clips) {
      if (!moving.has(clip.id)) continue;
      min = Math.max(min, -clip.start);
      const target = tracks.find((t) => t.id === to[clip.id]) ?? track;
      for (const other of target.clips) {
        if (!moving.has(other.id)) blocked.push([other.start - clip.start - clip.duration, other.start + other.duration - clip.start]);
      }
    }
  }
  const free = (d: Us) => d >= min && blocked.every(([a, b]) => d <= a || d >= b);
  const places = [wanted, min, 0, ...blocked.flat()].filter((d) => Number.isFinite(d) && free(d));
  return places.sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0] ?? 0;
}

/**
 * How far one edge of a set of clips can be trimmed together: the shift nearest to `wanted` that every one of them can
 * take, so that the clips keep their relative edges. Each clip stops at its neighbours on that side, at the ends of its
 * media, and before it becomes shorter than `minDuration`.
 */
export function groupTrim(tracks: readonly Pick<Track, 'clips'>[], media: Readonly<Record<Id, Pick<MediaRef, 'durationUs'>>>, ids: readonly Id[], edge: 'start' | 'end', wanted: Us, minDuration: Us): Us {
  const chosen = new Set(ids);
  let min = -Infinity;
  let max = Infinity;
  for (const track of tracks) {
    for (const clip of track.clips) {
      if (!chosen.has(clip.id)) continue;
      const end = clip.start + clip.duration;
      const source = clip.kind === 'video' || clip.kind === 'audio' ? clip : null;
      if (edge === 'start') {
        let wall = track.clips.reduce((t, c) => (c.id !== clip.id && c.start + c.duration <= clip.start ? Math.max(t, c.start + c.duration) : t), 0);
        if (source) wall = Math.max(wall, clip.start - Math.floor(source.sourceStart / source.speed));
        min = Math.max(min, wall - clip.start);
        max = Math.min(max, end - minDuration - clip.start);
      } else {
        let wall = track.clips.reduce((t, c) => (c.id !== clip.id && c.start >= end ? Math.min(t, c.start) : t), Infinity);
        const length = source ? media[source.mediaId]?.durationUs : null;
        if (source && length != null) wall = Math.min(wall, clip.start + Math.floor((length - source.sourceStart) / source.speed));
        min = Math.max(min, clip.start + minDuration - end);
        max = Math.min(max, wall - end);
      }
    }
  }
  // A clip already at or under the minimum must not be pushed the other way.
  return Math.min(Math.max(wanted, Math.min(min, 0)), Math.max(max, 0));
}
