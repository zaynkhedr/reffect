import { describe, expect, it } from 'vitest';
import { groupShift } from '../src/core/group';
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
