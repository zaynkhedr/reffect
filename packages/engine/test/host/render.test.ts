import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EffectInstance, FramePlan } from '../../src';
import { createBuiltinRegistry, EffectRegistry } from '../../src';
import { renderPlan } from '../../src/host/render';

const registry = createBuiltinRegistry(new EffectRegistry());

interface Call { op: string; args: unknown[]; alpha: number; fill: unknown; composite: string; filter: string }

/** A canvas context that remembers what was drawn and with which settings. */
function fakeCtx(width: number, height: number, log: Call[] = []) {
  const ctx: Record<string, unknown> = { globalAlpha: 1, fillStyle: '', globalCompositeOperation: 'source-over', filter: 'none', canvas: { width, height } };
  const record = (op: string) => (...args: unknown[]) => { log.push({ op, args, alpha: ctx.globalAlpha as number, fill: ctx.fillStyle, composite: ctx.globalCompositeOperation as string, filter: ctx.filter as string }); };
  for (const op of ['fillRect', 'drawImage', 'translate', 'scale', 'rotate']) ctx[op] = record(op);
  ctx.save = () => undefined;
  ctx.restore = () => undefined;
  return { ctx: ctx as unknown as CanvasRenderingContext2D, log };
}

let scratchLogs: Call[][] = [];
beforeEach(() => {
  scratchLogs = [];
  vi.stubGlobal('document', {
    createElement: () => {
      const log: Call[] = [];
      scratchLogs.push(log);
      const { ctx } = fakeCtx(0, 0, log);
      return { width: 0, height: 0, getContext: () => ctx };
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

const inst = (effect: string, params: Record<string, number> = {}): EffectInstance => ({ id: effect, effect, enabled: true, params });
const plan = (effects: EffectInstance[], progress: number, time = 2_000_000): FramePlan => ({ time, width: 200, height: 100, layers: [{ kind: 'effect', clipId: 'fx', effects, progress }] });

const render = async (effects: EffectInstance[], progress: number) => {
  const { ctx, log } = fakeCtx(200, 100);
  await renderPlan(ctx, plan(effects, progress), {}, () => true, registry);
  return log;
};

describe('adjustment layers in renderPlan', () => {
  it('draw nothing but the black background when they change nothing', async () => {
    const log = await render([inst('diamotion.fade', { intensity: 100 })], 0); // fade at the start of its clip: transparent
    expect(log.filter((c) => c.op === 'fillRect').length).toBe(1);
    expect(log.some((c) => c.op === 'drawImage')).toBe(false);
  });

  it('lay black over the picture for a fade, as opaque as the progress', async () => {
    const log = await render([inst('diamotion.fade', { intensity: 100 })], 0.5);
    const overlay = log.filter((c) => c.op === 'fillRect')[1]!;
    expect(overlay.fill).toBe('#000000');
    expect(overlay.alpha).toBeCloseTo(0.5, 6);
    expect(log.some((c) => c.op === 'drawImage')).toBe(false); // an overlay needs no copy of the picture
  });

  it('lay white over it for a flash', async () => {
    const log = await render([inst('diamotion.flash', { intensity: 100 })], 0);
    expect(log.filter((c) => c.op === 'fillRect')[1]).toMatchObject({ fill: '#ffffff', alpha: 1 });
  });

  it('copy the picture and redraw it larger for a zoom', async () => {
    const log = await render([inst('diamotion.zoom-in', { intensity: 100 })], 1);
    const scale = log.find((c) => c.op === 'scale')!;
    expect(scale.args[0]).toBeCloseTo(1.35, 6);
    expect(log.filter((c) => c.op === 'drawImage').length).toBe(1);
    expect(scratchLogs.some((l) => l.some((c) => c.op === 'drawImage'))).toBe(true); // the composite was copied aside first
  });

  it('draw three colour copies added together for an RGB split', async () => {
    const log = await render([inst('diamotion.rgb-split', { intensity: 100 })], 0.5);
    const draws = log.filter((c) => c.op === 'drawImage');
    expect(draws.length).toBe(3);
    expect(draws.every((c) => c.composite === 'lighter')).toBe(true);
    const [left, mid, right] = draws.map((c) => c.args[1] as number);
    expect(left!).toBeLessThan(mid!);
    expect(right!).toBeGreaterThan(mid!);
  });

  it('shake the picture from the time on the timeline: the same time gives the same frame', async () => {
    const a = await render([inst('diamotion.shake', { intensity: 100 })], 0.2);
    const b = await render([inst('diamotion.shake', { intensity: 100 })], 0.9);
    expect(a.filter((c) => c.op === 'translate')).toEqual(b.filter((c) => c.op === 'translate'));
  });

  it('skip effects that do not exist', async () => {
    const log = await render([inst('nobody.missing')], 0.5);
    expect(log.filter((c) => c.op !== 'fillRect').length).toBe(0);
  });

  it('run filters over the whole picture when the canvas supports them, and skip them when it does not', async () => {
    const blur = [inst('diamotion.blur', { radius: 10 })];
    expect((await render(blur, 0)).some((c) => c.op === 'drawImage')).toBe(false); // no CSS filter support here: nothing to draw
    class FakeCanvas2D {}
    (FakeCanvas2D.prototype as unknown as { filter: string }).filter = '';
    vi.stubGlobal('CanvasRenderingContext2D', FakeCanvas2D);
    const log = await render(blur, 0);
    expect(log.find((c) => c.op === 'drawImage')!.filter).toBe('blur(0.93px)'); // 10px at 1080 high is 0.93px on a 100 high frame
  });
});
