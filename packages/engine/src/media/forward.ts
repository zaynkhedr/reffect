import type { Us } from '../core/time';
import type { FrameLike } from './provider';

/** Opens a stream of frames in presentation order, starting with the one shown at `fromUs`. */
export type FrameStreamOpener<F> = (fromUs: Us) => AsyncGenerator<F, void, undefined>;

export interface ForwardReaderOptions {
  /** How many decoded frames wait ahead of the playhead. */
  lookahead?: number;
  /** A jump forward of more than this starts a new stream (seeking) instead of decoding through the gap. */
  restartAfterUs?: Us;
}

/**
 * Frames for playback: one continuous decode, run a few frames ahead of where the picture is, instead of seeking to
 * every frame. Ask for frames at non-decreasing times; going backwards or jumping far ahead starts a new stream.
 *
 * The frame returned is borrowed: draw it at once and do not close it. It stays valid until the next call. Calls are
 * run one at a time.
 */
export class ForwardFrameReader<F extends FrameLike> {
  private readonly lookahead: number;
  private readonly restartAfterUs: Us;
  private epoch = 0;
  private gen: AsyncGenerator<F, void, undefined> | null = null;
  private queue: F[] = [];
  private current: F | null = null;
  private finished = false;
  private waiting = new Set<() => void>();
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private readonly open: FrameStreamOpener<F>, options: ForwardReaderOptions = {}) {
    this.lookahead = options.lookahead ?? 3;
    this.restartAfterUs = options.restartAfterUs ?? 1_000_000;
  }

  /** The frame shown at `tUs`: the latest one at or before it. Null when the stream has nothing at or before it. */
  frameAt(tUs: Us): Promise<F | null> {
    const run = this.chain.then(() => this.take(tUs));
    this.chain = run.catch(() => undefined);
    return run;
  }

  /** Closes every frame it holds and stops the decode. */
  dispose(): void {
    this.reset();
    this.signal();
  }

  private async take(t: Us): Promise<F | null> {
    if (this.needsRestart(t)) this.restart(t);
    for (;;) {
      while (this.queue.length && this.queue[0]!.timestamp <= t) {
        this.current?.close();
        this.current = this.queue.shift()!;
        this.signal(); // there is room for the decoder to go on
      }
      if (this.queue.length || this.finished) return this.current; // the next frame is later than t, or there is none
      await this.wait(); // the decoder has not produced the next frame yet
    }
  }

  private needsRestart(t: Us): boolean {
    if (!this.gen) return true;
    if (this.current && t < this.current.timestamp) return true; // backwards
    const horizon = (this.queue.length ? this.queue[this.queue.length - 1] : this.current)?.timestamp;
    return horizon !== undefined && t - horizon > this.restartAfterUs; // far ahead: seek instead of decoding through
  }

  private restart(t: Us): void {
    this.reset();
    const epoch = this.epoch;
    const gen = this.open(t);
    this.gen = gen;
    void this.pump(epoch, gen);
  }

  /** Drops everything held, and makes any running pump stop. */
  private reset(): void {
    this.epoch++;
    for (const f of this.queue) f.close();
    this.queue = [];
    this.current?.close();
    this.current = null;
    this.finished = false;
    const gen = this.gen;
    this.gen = null;
    void gen?.return(undefined).catch(() => undefined);
    this.signal();
  }

  private async pump(epoch: number, gen: AsyncGenerator<F, void, undefined>): Promise<void> {
    try {
      for (;;) {
        while (epoch === this.epoch && this.queue.length >= this.lookahead) await this.wait();
        if (epoch !== this.epoch) return;
        const r = await gen.next();
        if (epoch !== this.epoch) { if (!r.done) r.value.close(); return; }
        if (r.done) { this.finished = true; this.signal(); return; }
        this.queue.push(r.value);
        this.signal();
      }
    } catch {
      if (epoch !== this.epoch) return;
      this.finished = true; // a failing decode ends the stream; the last good frame stays, and the next jump starts a new one
      this.gen = null;
      this.signal();
    }
  }

  private wait(): Promise<void> { return new Promise((resolve) => { this.waiting.add(resolve); }); }

  private signal(): void {
    const all = [...this.waiting];
    this.waiting.clear();
    for (const w of all) w();
  }
}
