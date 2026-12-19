import type { EffectInstance } from '../core/types';
import { combineAdjustments, adjustmentFor, type Adjustment, type AdjustmentName } from './adjust';
import { effectTargets, resolveParams, type EffectTarget } from './definition';
import { filterString } from './filter';
import type { EffectRegistry } from './registry';

export interface Key { color: string; similarity: number; smoothness: number }

/** What the effects of a clip come down to when drawing it: runs of CSS filters, and pixel passes between them. */
export type Stage = { kind: 'filter'; css: string } | { kind: 'key'; key: Key };

const TIME_BASED = new Set<string>(['zoom-in', 'rgb-split', 'shake', 'flash', 'fade']);

/**
 * Turns the effects of a video or text clip into drawing stages, in order. Effects whose definition is missing, that do
 * not fit this kind of clip, that change nothing, or that belong to adjustment layers are left out; neighbouring filters
 * merge into one. `filtersSupported` says whether the canvas can run CSS filters (Safari cannot).
 */
export function stagesOf(registry: EffectRegistry, list: readonly EffectInstance[], target: Exclude<EffectTarget, 'adjustment'>, frameHeight: number, filtersSupported: boolean): Stage[] {
  const out: Stage[] = [];
  for (const inst of list) {
    const def = registry.get(inst.effect);
    if (!def || !effectTargets(def).includes(target)) continue;
    const params = resolveParams(def, inst.params);
    if (def.render.type === 'filter') {
      const css = filtersSupported ? filterString(def, params, frameHeight) : '';
      if (!css) continue;
      const last = out[out.length - 1];
      if (last?.kind === 'filter') last.css += ` ${css}`;
      else out.push({ kind: 'filter', css });
    } else if (def.render.name === 'chroma-key') {
      out.push({ kind: 'key', key: { color: params.color as string, similarity: (params.similarity as number) / 100, smoothness: (params.smoothness as number) / 100 } });
    }
  }
  return out;
}

export interface AdjustmentPlan {
  /** CSS filter for the whole picture, '' for none. */
  css: string;
  adjustment: Adjustment;
}

/** What an adjustment layer does at this moment: the filters of its effects, and the combined movement and overlays of the time-based ones. */
export function adjustmentOf(registry: EffectRegistry, list: readonly EffectInstance[], progress: number, seconds: number, frameHeight: number, filtersSupported: boolean): AdjustmentPlan {
  const filters: string[] = [];
  const steps: Adjustment[] = [];
  for (const inst of list) {
    const def = registry.get(inst.effect);
    if (!def || !effectTargets(def).includes('adjustment')) continue;
    const params = resolveParams(def, inst.params);
    if (def.render.type === 'filter') {
      const css = filtersSupported ? filterString(def, params, frameHeight) : '';
      if (css) filters.push(css);
    } else if (TIME_BASED.has(def.render.name)) {
      steps.push(adjustmentFor(def.render.name as AdjustmentName, ((params.intensity as number) ?? 100) / 100, progress, seconds));
    }
  }
  return { css: filters.join(' '), adjustment: combineAdjustments(steps) };
}
