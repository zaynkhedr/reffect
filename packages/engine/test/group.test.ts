import { describe, expect, it } from 'vitest';
import { groupShift, groupTrim } from '../src/core/group';
import type { Track } from '../src/core/types';

const clip = (id: string, start: number, duration = 10) => ({ id, start, duration });
const tracks = [
  { id: 'a', clips: [clip('1', 10), clip('2', 30), clip('wall', 60)] },
  { id: 'b', clips: [clip('3', 5), clip('other', 100)] },
] as unknown as Track[];

describe('groupShift', () => {
  it('moves freely when nothing is in the way', () => expect(groupShift(tracks, ['1', '2', '3'], 7)).toBe(7));
  it('stops every clip at zero together', () => expect(groupShift(tracks, ['1', '2', '3'], -50)).toBe(-5));
  it('stops at a clip that stays put', () => expect(groupShift(tracks, ['1', '2'], 25)).toBe(20));
  it('respects the track they move to', () => expect(groupShift(tracks, ['1', '2'], 45, { '1': 'b', '2': 'b' })).toBe(45));
  it('does not overlap on the track they move to', () => expect(groupShift(tracks, ['1', '2'], 65, { '1': 'b', '2': 'b' })).toBe(60));
});

describe('groupTrim', () => {
  const video = (id: string, start: number) => ({ id, kind: 'video', mediaId: 'm', start, duration: 10, sourceStart: 4, speed: 1 });
  const lanes = [
    { clips: [clip('1', 10), clip('wall', 25)] },
    { clips: [video('2', 10)] },
  ] as unknown as Track[];
  const media = { m: { durationUs: 30 } };
  const trim = (edge: 'start' | 'end', wanted: number) => groupTrim(lanes, media, ['1', '2'], edge, wanted, 1);

  it('trims every clip by the same amount', () => expect(trim('end', -3)).toBe(-3));
  it('stops all of them at the nearest neighbour', () => expect(trim('end', 50)).toBe(5));
  it('keeps the minimum length', () => expect(trim('end', -50)).toBe(-9));
  it('stops at the start of the media', () => expect(trim('start', -50)).toBe(-4));
  it('does not let the start pass the end', () => expect(trim('start', 50)).toBe(9));
});
