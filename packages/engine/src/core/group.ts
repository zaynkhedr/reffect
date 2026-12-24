import type { Us } from './time';
import type { Id, Track } from './types';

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
