// Caption cues from what a person pastes or imports: SubRip (.srt), WebVTT (.vtt) or plain lines.
import type { Us } from './time';

export interface Cue {
  start: Us;
  duration: Us;
  text: string;
}

const TIMING = /(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})\s*-->\s*(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})/;
const time = (h: string | undefined, m: string, s: string, ms: string): Us => ((Number(h ?? 0) * 60 + Number(m)) * 60 + Number(s)) * 1_000_000 + Number(ms.padEnd(3, '0')) * 1000;

/**
 * Cues in time order, never overlapping. Timed input keeps its own times. Plain text makes one cue per line, one
 * after another from `from`, each long enough to read.
 */
export function parseCaptions(input: string, from: Us = 0): Cue[] {
  const source = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const cues: Cue[] = [];
  if (TIMING.test(source)) {
    for (const block of source.split(/\n{2,}/)) {
      const lines = block.split('\n');
      const at = lines.findIndex((l) => TIMING.test(l));
      if (at < 0) continue;
      const m = TIMING.exec(lines[at]!)!;
      const start = time(m[1], m[2]!, m[3]!, m[4]!);
      const end = time(m[5], m[6]!, m[7]!, m[8]!);
      const text = lines.slice(at + 1).join('\n').replace(/<[^>]*>/g, '').trim();
      if (text && end > start) cues.push({ start, duration: end - start, text });
    }
    cues.sort((a, b) => a.start - b.start);
  } else {
    let start = from;
    for (const line of source.split('\n')) {
      const text = line.trim();
      if (!text) continue;
      const duration = Math.min(6_000_000, Math.max(1_200_000, [...text].length * 70_000));
      cues.push({ start, duration, text });
      start += duration;
    }
  }
  // a cue ends where the next one begins
  return cues
    .map((c, i) => ({ ...c, duration: Math.min(c.duration, (cues[i + 1]?.start ?? Infinity) - c.start) }))
    .filter((c) => c.duration > 0);
}
