import { describe, expect, it } from 'vitest';
import {
  adjustmentFor, adjustmentOf, applyCommand, BUILTIN_EFFECTS, combineAdjustments, createBuiltinRegistry, EffectRegistry, isNoAdjustment, migrateProject,
  NO_ADJUSTMENT, seconds, stagesOf, TIMED_EFFECTS, validateDefinition, type EffectInstance,
} from '../src';
import { build, media, vclip } from './helpers';

const registry = createBuiltinRegistry(new EffectRegistry());
const inst = (effect: string, params: Record<string, number | string | boolean> = {}, enabled = true, id = effect): EffectInstance => ({ id, effect, enabled, params });

describe('the timed effects', () => {
  it('are valid definitions, only for adjustment layers, with an intensity in percent', () => {
    expect(TIMED_EFFECTS.map((d) => d.id)).toEqual(['diamotion.zoom-in', 'diamotion.rgb-split', 'diamotion.shake', 'diamotion.flash', 'diamotion.fade']);
    for (const d of TIMED_EFFECTS) {
      expect(validateDefinition(d, { allowBuiltin: true }).ok, d.id).toBe(true);
      expect(d.targets).toEqual(['adjustment']);
      expect(d.params[0]).toMatchObject({ id: 'intensity', min: 0, max: 200, default: 100 });
    }
    expect(BUILTIN_EFFECTS.length).toBe(14);
  });
  it('cannot be claimed by an effect file from outside the catalogue', () => {
    expect(validateDefinition({ ...TIMED_EFFECTS[0], id: 'someone.zoom' }).ok).toBe(false);
  });
  it('are not offered code-backed renderers from a creator even when they ask for adjustment layers', () => {
    const own = { format: 1, id: 'someone.soft', version: '1.0.0', name: 'Soft', targets: ['adjustment'], params: [], render: { type: 'filter', passes: [{ fn: 'blur', amount: 2 }] } };
    expect(validateDefinition(own).ok).toBe(true);
  });
});

describe('adjustmentFor', () => {
  it('zoom grows smoothly from 1 and ends larger', () => {
    expect(adjustmentFor('zoom-in', 1, 0, 0).scale).toBe(1);
    const mid = adjustmentFor('zoom-in', 1, 0.5, 0).scale;
    const end = adjustmentFor('zoom-in', 1, 1, 0).scale;
    expect(mid).toBeGreaterThan(1);
    expect(end).toBeGreaterThan(mid);
    expect(end).toBeCloseTo(1.35, 6);
    expect(adjustmentFor('zoom-in', 2, 1, 0).scale).toBeCloseTo(1.7, 6); // intensity scales it
    expect(adjustmentFor('zoom-in', 0, 1, 0).scale).toBe(1);
  });
  it('fade and flash lay colour over the picture, in opposite directions', () => {
    expect(adjustmentFor('fade', 1, 0, 0).overlays[0]).toEqual({ color: '#000000', alpha: 0 });
    expect(adjustmentFor('fade', 1, 1, 0).overlays[0]!.alpha).toBe(1);
    expect(adjustmentFor('fade', 5, 0.5, 0).overlays[0]!.alpha).toBe(1); // never past opaque
    expect(adjustmentFor('flash', 1, 0, 0).overlays[0]).toEqual({ color: '#ffffff', alpha: 1 });
    expect(adjustmentFor('flash', 1, 1, 0).overlays[0]!.alpha).toBe(0);
  });
  it('shake is deterministic, moves, and grows the picture so no edge shows', () => {
    const a = adjustmentFor('shake', 1, 0.3, 1.234);
    expect(adjustmentFor('shake', 1, 0.9, 1.234)).toEqual(a); // depends on the time, not on how far through the clip
    expect(adjustmentFor('shake', 1, 0.3, 1.234)).toEqual(a);
    expect(adjustmentFor('shake', 1, 0, 5.1)).not.toEqual(adjustmentFor('shake', 1, 0, 5.2));
    expect(a.scale).toBeGreaterThan(1);
    expect(Math.abs(a.dx)).toBeLessThanOrEqual(0.012 + 1e-9);
  });
  it('rgb split opens and closes and is zero at the ends', () => {
    expect(adjustmentFor('rgb-split', 1, 0, 0).split).toBeCloseTo(0.0048, 6);
    expect(adjustmentFor('rgb-split', 1, 0.5, 0).split).toBeCloseTo(0.012, 6);
    expect(adjustmentFor('rgb-split', 0, 0.5, 0).split).toBe(0);
  });
  it('clamps progress that is out of range', () => {
    expect(adjustmentFor('fade', 1, 3, 0).overlays[0]!.alpha).toBe(1);
    expect(adjustmentFor('fade', 1, -3, 0).overlays[0]!.alpha).toBe(0);
  });
});

describe('combining and detecting no-ops', () => {
  it('multiplies size, adds shifts and stacks overlays', () => {
    const c = combineAdjustments([{ ...NO_ADJUSTMENT, scale: 1.2, dx: 0.01 }, { ...NO_ADJUSTMENT, scale: 1.5, dx: 0.02, overlays: [{ color: '#000000', alpha: 0.4 }] }]);
    expect(c.scale).toBeCloseTo(1.8, 6);
    expect(c.dx).toBeCloseTo(0.03, 6);
    expect(c.overlays.length).toBe(1);
    expect(combineAdjustments([])).toEqual(NO_ADJUSTMENT);
  });
  it('knows when nothing would change', () => {
    expect(isNoAdjustment(NO_ADJUSTMENT)).toBe(true);
    expect(isNoAdjustment({ ...NO_ADJUSTMENT, overlays: [{ color: '#000000', alpha: 0 }] })).toBe(true);
    expect(isNoAdjustment({ ...NO_ADJUSTMENT, scale: 1.01 })).toBe(false);
  });
});

describe('adjustmentOf', () => {
  it('merges filters of any effect with the timed ones, and ignores what is missing (the plan hands over enabled effects only)', () => {
    const list = [inst('diamotion.blur', { radius: 10 }), inst('diamotion.fade', { intensity: 100 }), inst('nobody.missing')];
    const plan = adjustmentOf(registry, list, 0.5, 2, 1080, true);
    expect(plan.css).toBe('blur(10px)');
    expect(plan.adjustment.overlays[0]!.alpha).toBeCloseTo(0.5, 6);
    expect(plan.adjustment.scale).toBe(1);
  });
  it('leaves filters out where the canvas cannot run them', () => {
    expect(adjustmentOf(registry, [inst('diamotion.blur', { radius: 10 })], 0, 0, 1080, false).css).toBe('');
  });
  it('does not take video-only effects', () => {
    const p = adjustmentOf(registry, [inst('diamotion.chroma-key')], 0, 0, 1080, true);
    expect(p.css).toBe('');
    expect(isNoAdjustment(p.adjustment)).toBe(true);
  });
});

describe('stagesOf', () => {
  it('skips adjustment-only effects on a clip, merges neighbouring filters and keeps a key between them', () => {
    const list = [inst('diamotion.blur', { radius: 5 }), inst('diamotion.contrast', { amount: 150 }), inst('diamotion.chroma-key', { color: '#00ff00', similarity: 40, smoothness: 10 }), inst('diamotion.grayscale', { amount: 100 }), inst('diamotion.zoom-in')];
    const stages = stagesOf(registry, list, 'video', 1080, true);
    expect(stages.map((s) => s.kind)).toEqual(['filter', 'key', 'filter']);
    expect(stages[0]).toEqual({ kind: 'filter', css: 'blur(5px) contrast(1.5)' });
    expect(stages[1]).toMatchObject({ kind: 'key', key: { color: '#00FF00', similarity: 0.4, smoothness: 0.1 } });
  });
  it('keeps chroma key off text clips and drops filters when unsupported', () => {
    expect(stagesOf(registry, [inst('diamotion.chroma-key')], 'text', 1080, true)).toEqual([]);
    expect(stagesOf(registry, [inst('diamotion.blur', { radius: 5 })], 'video', 1080, false)).toEqual([]);
  });
});

describe('effect clips hold effects like any other clip', () => {
  const withLayer = () => build(
    { type: 'addMedia', media: media() },
    { type: 'addTrack', trackId: 'v1', kind: 'video' },
    { type: 'addClip', trackId: 'v1', clip: vclip('a', 0, 4) },
    { type: 'addTrack', trackId: 'e1', kind: 'effect' },
    { type: 'addClip', trackId: 'e1', clip: { id: 'fx', kind: 'effect', start: seconds(1), duration: seconds(2), effects: [] } },
  );
  it('accepts, orders and removes effects on an adjustment layer', () => {
    let p = withLayer();
    const run = (cmd: Parameters<typeof applyCommand>[1]) => { const r = applyCommand(p, cmd); if (!r.ok) throw new Error(r.error.message); p = r.value; };
    run({ type: 'addEffect', clipId: 'fx', effect: inst('diamotion.zoom-in', { intensity: 80 }, true, 'e1') });
    run({ type: 'addEffect', clipId: 'fx', effect: inst('diamotion.fade', {}, true, 'e2'), index: 0 });
    run({ type: 'updateEffect', clipId: 'fx', effectId: 'e1', patch: { params: { intensity: 120 } } });
    const layer = p.tracks[1]!.clips[0] as { effects: EffectInstance[] };
    expect(layer.effects.map((e) => e.id)).toEqual(['e2', 'e1']);
    expect(layer.effects[1]!.params.intensity).toBe(120);
    run({ type: 'removeEffect', clipId: 'fx', effectId: 'e2' });
    expect((p.tracks[1]!.clips[0] as { effects: EffectInstance[] }).effects.length).toBe(1);
  });
  it('no longer takes the old single-effect fields', () => {
    const r = applyCommand(withLayer(), { type: 'updateClip', clipId: 'fx', patch: { intensity: 2 } } as never);
    expect(r.ok).toBe(true); // unknown fields are ignored, not applied
    expect((r.ok && (r.value.tracks[1]!.clips[0] as unknown as Record<string, unknown>).intensity)).toBeUndefined();
  });
});

describe('migration 2 -> 3', () => {
  const v2 = (effect: string, intensity: number) => ({
    schemaVersion: 2, id: 'p', name: 'x', settings: { width: 1080, height: 1920, fps: 30 }, media: {},
    tracks: [{ id: 'e1', kind: 'effect', muted: false, hidden: false, clips: [{ id: 'fx', kind: 'effect', start: 0, duration: seconds(2), effect, intensity }] }],
  });
  it('turns the single effect and its intensity into a list of one, in percent', () => {
    const r = migrateProject(v2('flash', 1.5));
    expect(r.ok).toBe(true);
    const clip = r.ok ? (r.value.tracks[0]!.clips[0] as unknown as Record<string, unknown>) : {};
    expect(clip.effect).toBeUndefined();
    expect(clip.intensity).toBeUndefined();
    expect(clip.effects).toEqual([{ id: 'fx-fx', effect: 'diamotion.flash', enabled: true, params: { intensity: 150 } }]);
    expect(r.ok && r.value.schemaVersion).toBe(3);
  });
  it('runs after the chroma migration for a project from schema 1', () => {
    const p = { ...v2('shake', 1), schemaVersion: 1 };
    expect(migrateProject(p).ok).toBe(true);
  });
});
