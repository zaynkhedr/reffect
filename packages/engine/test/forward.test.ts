import { describe, expect, it } from 'vitest';
import { ForwardFrameReader, type FrameLike } from '../src/media';

interface TestFrame extends FrameLike { id: number; closed: boolean }

/** 30 fps frames at timestamps 0, 33333, ...; counts how many were pulled and records every stream that was opened. */
function fixture(frames = 100) {
  const pulled: number[] = [];
  const opened: number[] = [];
  const all: TestFrame[] = [];
  const open = (fromUs: number) => {
    opened.push(fromUs);
    return (async function* (): AsyncGenerator<TestFrame, void, undefined> {
      const first = Math.min(frames - 1, Math.floor(fromUs / 33_333)); // like a real stream, a start past the end gives the last frame
      for (let i = first; i < frames; i++) {
        await Promise.resolve();
        const f: TestFrame = { id: i, timestamp: i * 33_333, closed: false, close() { f.closed = true; } };
        all.push(f);
        pulled.push(i);
        yield f;
      }
    })();
  };
  return { open, pulled, opened, all };
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('ForwardFrameReader', () => {
  it('returns the latest frame at or before the time, moving forward through one stream', async () => {
    const fx = fixture();
    const r = new ForwardFrameReader(fx.open);
    expect((await r.frameAt(0))!.id).toBe(0);
    expect((await r.frameAt(33_333))!.id).toBe(1);
    expect((await r.frameAt(50_000))!.id).toBe(1); // between frames: the one still on screen
    expect((await r.frameAt(100_000))!.id).toBe(3);
    expect(fx.opened).toEqual([0]); // one stream the whole way
    r.dispose();
  });

  it('closes the frames it moves past, and everything on dispose', async () => {
    const fx = fixture();
    const r = new ForwardFrameReader(fx.open);
    await r.frameAt(0);
    await r.frameAt(100_000);
    await settle();
    expect(fx.all.find((f) => f.id === 0)!.closed).toBe(true);
    expect(fx.all.find((f) => f.id === 1)!.closed).toBe(true);
    const shown = fx.all.find((f) => f.id === 3)!;
    expect(shown.closed).toBe(false); // the one on screen stays open until the next call
    r.dispose();
    await settle();
    expect(fx.all.every((f) => f.closed)).toBe(true);
  });

  it('decodes only a few frames ahead, not the whole file', async () => {
    const fx = fixture(1000);
    const r = new ForwardFrameReader(fx.open, { lookahead: 3 });
    await r.frameAt(0);
    await settle();
    await settle();
    expect(Math.max(...fx.pulled)).toBeLessThanOrEqual(5);
    r.dispose();
  });

  it('starts a new stream when asked to go back', async () => {
    const fx = fixture();
    const r = new ForwardFrameReader(fx.open);
    await r.frameAt(0);
    await r.frameAt(333_330);
    expect((await r.frameAt(100_000))!.id).toBe(3);
    expect(fx.opened.length).toBe(2);
    expect(fx.opened[1]).toBe(100_000);
    r.dispose();
  });

  it('seeks instead of decoding through a long gap forward', async () => {
    const fx = fixture(2000);
    const r = new ForwardFrameReader(fx.open, { restartAfterUs: 1_000_000 });
    await r.frameAt(0);
    expect((await r.frameAt(30_000_000))!.id).toBe(900);
    expect(fx.opened).toEqual([0, 30_000_000]);
    expect(Math.max(...fx.pulled.filter((i) => i < 900), 0)).toBeLessThan(10); // it never walked through the gap
    r.dispose();
  });

  it('keeps the last frame when the stream ends, and gives null for a stream with nothing', async () => {
    const fx = fixture(3);
    const r = new ForwardFrameReader(fx.open);
    expect((await r.frameAt(10_000_000 - 1))!.id).toBe(2);
    expect((await r.frameAt(10_000_000))!.id).toBe(2);
    r.dispose();
    const empty = new ForwardFrameReader(() => (async function* () { /* no frames */ })());
    expect(await empty.frameAt(0)).toBeNull();
  });

  it('recovers from a decode error with a new stream', async () => {
    let calls = 0;
    const open = (fromUs: number) => {
      calls++;
      const broken = calls === 1;
      return (async function* (): AsyncGenerator<TestFrame, void, undefined> {
        for (let i = Math.floor(fromUs / 33_333); i < 50; i++) {
          if (broken && i === 3) throw new Error('decoder failed');
          const f: TestFrame = { id: i, timestamp: i * 33_333, closed: false, close() { f.closed = true; } };
          yield f;
        }
      })();
    };
    const r = new ForwardFrameReader(open);
    expect((await r.frameAt(0))!.id).toBe(0);
    await settle(); // the first stream breaks at frame 3
    expect((await r.frameAt(1_000_000))!.id).toBe(30); // the next call opens a new stream instead of failing
    r.dispose();
  });

  it('runs overlapping calls one at a time, in order', async () => {
    const fx = fixture();
    const r = new ForwardFrameReader(fx.open);
    const results = await Promise.all([0, 33_333, 66_666, 100_000].map((t) => r.frameAt(t)));
    expect(results.map((f) => f!.id)).toEqual([0, 1, 2, 3]);
    r.dispose();
  });

  it('can be used again after dispose', async () => {
    const fx = fixture();
    const r = new ForwardFrameReader(fx.open);
    await r.frameAt(0);
    r.dispose();
    expect((await r.frameAt(66_666))!.id).toBe(2);
    expect(fx.opened).toEqual([0, 66_666]);
    r.dispose();
  });
});
