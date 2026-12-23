import type { Us } from '../core/time';

/**
 * Anything with a steady clock that is also the one the sound runs on: a Web Audio `AudioContext` is exactly this.
 * `currentTime` is in seconds and never goes backwards; `outputLatency` is how long a sound takes to leave the speaker.
 */
export interface TimeSource {
  readonly currentTime: number;
  readonly outputLatency?: number;
  readonly baseLatency?: number;
}

/**
 * The master clock of playback. The picture is not timed by the screen or by the wall clock: it shows whatever the
 * listener is hearing right now, so sound and picture cannot drift apart. Start it at the timeline time where the
 * sound begins and the clock time at which that sound was scheduled; `now()` is then the timeline time being heard.
 */
export class PlaybackClock {
  private fromUs: Us = 0;
  private startedAt: number | null = null;

  constructor(private readonly source: TimeSource) {}

  get running(): boolean { return this.startedAt !== null; }

  /** `startAt` is the source's `currentTime` at which timeline time `fromUs` is (or was) scheduled to be heard. */
  start(fromUs: Us, startAt: number): void {
    this.fromUs = fromUs;
    this.startedAt = startAt;
  }

  stop(): void { this.startedAt = null; }

  /** The timeline time that is audible now. Before the sound has started this is where it will start. */
  now(): Us {
    if (this.startedAt === null) return this.fromUs;
    const latency = this.source.outputLatency ?? this.source.baseLatency ?? 0;
    const heard = this.source.currentTime - latency - this.startedAt;
    return this.fromUs + Math.max(0, Math.round(heard * 1e6));
  }
}
