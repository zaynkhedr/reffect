import type { FramePlan, Id } from '@reffect/engine';
import { renderPlan as render, type VideoSource } from '@reffect/engine/host';
import { effects } from './effects';

// The renderer lives in the engine (@reffect/engine/host). The studio only tells it which effects exist.
export { fontOf, textBox } from '@reffect/engine/host';

export const renderPlan = (ctx: CanvasRenderingContext2D, plan: FramePlan, sources: Record<Id, VideoSource>, isCurrent: () => boolean): Promise<void> =>
  render(ctx, plan, sources, isCurrent, effects);

/** m:ss.cc */
export function formatTime(us: number): string {
  const total = Math.max(0, us) / 1e6;
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const cs = Math.floor((total * 100) % 100);
  return `${m}:${String(s).padStart(2, '0')}:${String(cs).padStart(2, '0')}`;
}
