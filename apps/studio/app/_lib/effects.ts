'use client';

import { createBuiltinRegistry, EffectRegistry, localize, type EffectClip } from '@diamotion/engine';
import { useSyncExternalStore } from 'react';
import { T } from './strings';

/**
 * Every effect that can be used in this session: the shipped catalogue now, and later whatever is loaded from a
 * CDN or a creator's file with `effects.register(json)`. The project only stores an effect's id and settings.
 */
export const effects = createBuiltinRegistry(new EffectRegistry());

/** The registry, re-rendering the component whenever a definition is added. */
export function useEffects(): EffectRegistry {
  useSyncExternalStore(effects.subscribe, () => effects.revision, () => effects.revision);
  return effects;
}

/** What an adjustment layer is called on the timeline: its first effect, and how many more it has. */
export function effectClipLabel(clip: EffectClip, locale: string): string {
  const first = clip.effects[0];
  const def = first && effects.get(first.effect);
  if (!def) return T.nodeEffect;
  const name = clip.effects.length > 1 ? `${localize(def.name, locale)} +${clip.effects.length - 1}` : localize(def.name, locale);
  const off = clip.effects.filter((e) => !e.enabled).length;
  return off ? `${name} ${T.effectsOff.replace('{n}', String(off))}` : name;
}
