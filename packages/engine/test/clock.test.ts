import { describe, expect, it } from 'vitest';
import { PlaybackClock, type TimeSource } from '../src/media';

const source = (t = 0, extra: Partial<TimeSource> = {}) => {
  const s = { currentTime: t, ...extra } as { currentTime: number; outputLatency?: number; baseLatency?: number };
  return Object.assign(s, { advance: (sec: number) => { s.currentTime += sec; } });
};

describe('PlaybackClock', () => {
  it('stands at the start point until the sound has begun', () => {
    const s = source(10);
    const c = new PlaybackClock(s);
    expect(c.running).toBe(false);
    expect(c.now()).toBe(0);
    c.start(2_000_000, 10.03); // the sound is scheduled 30 ms from now
    expect(c.running).toBe(true);
    expect(c.now()).toBe(2_000_000); // not before the start, never earlier than where it begins
    s.advance(0.03);
    expect(c.now()).toBe(2_000_000);
  });

  it('follows the clock of the sound, not the wall clock', () => {
    const s = source(5);
    const c = new PlaybackClock(s);
    c.start(1_000_000, 5);
    s.advance(0.5);
    expect(c.now()).toBe(1_500_000);
    s.advance(2);
    expect(c.now()).toBe(3_500_000);
  });

  it('shows what is heard, so it runs behind by the output latency', () => {
    const s = source(5, { outputLatency: 0.04 });
    const c = new PlaybackClock(s);
    c.start(0, 5);
    s.advance(1);
    expect(c.now()).toBe(960_000);
  });

  it('falls back to the base latency when the output latency is unknown, and to none', () => {
    const a = source(0, { baseLatency: 0.01 });
    const ca = new PlaybackClock(a); ca.start(0, 0); a.advance(1);
    expect(ca.now()).toBe(990_000);
    const b = source(0);
    const cb = new PlaybackClock(b); cb.start(0, 0); b.advance(1);
    expect(cb.now()).toBe(1_000_000);
  });

  it('can be stopped and restarted somewhere else', () => {
    const s = source(0);
    const c = new PlaybackClock(s);
    c.start(0, 0);
    s.advance(1);
    c.stop();
    expect(c.running).toBe(false);
    s.advance(5); // time passes while it is stopped
    c.start(9_000_000, s.currentTime);
    expect(c.now()).toBe(9_000_000);
    s.advance(0.25);
    expect(c.now()).toBe(9_250_000);
  });
});
