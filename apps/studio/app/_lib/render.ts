import type { FramePlan, Id } from '@diamotion/engine';
import { renderPlan as render, type VideoSource } from '@diamotion/engine/host';
import { useStudio } from '../_state/studio';
import { effects } from './effects';
import { playbackFrame, pruneReaders, stopPlaybackReaders } from './playback';

// The renderer lives in the engine (@diamotion/engine/host). The studio tells it which effects exist, and where frames
// come from: random access for a paused frame or a scrub, continuous readers while playing.
export { fontOf, textBox } from '@diamotion/engine/host';

export const renderPlan = (ctx: CanvasRenderingContext2D, plan: FramePlan, sources: Record<Id, VideoSource>, isCurrent: () => boolean): Promise<void> => {
  // Renders run one at a time, so nothing is drawing while the readers are changed here.
  if (!useStudio.getState().playing) {
    stopPlaybackReaders();
    return render(ctx, plan, sources, isCurrent, effects);
  }
  pruneReaders(new Set(plan.layers.flatMap((l) => (l.kind === 'video' ? [l.clipId] : []))));
  return render(ctx, plan, sources, isCurrent, effects, playbackFrame);
};

/** m:ss.cc */
export function formatTime(us: number): string {
  const total = Math.max(0, us) / 1e6;
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const cs = Math.floor((total * 100) % 100);
  return `${m}:${String(s).padStart(2, '0')}:${String(cs).padStart(2, '0')}`;
}
