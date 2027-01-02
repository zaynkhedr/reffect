import type { TextStyle, Transform } from '@diamotion/engine';
import { useSyncExternalStore } from 'react';
import { DEFAULT_FONT } from './fonts';
import { newId } from './id';

// Ready-made text looks, and the ones the person saves. Shadow and outline lengths are fractions of the frame height
// (so a saved look fits any canvas); background lengths are multiples of the font size.

/** The shadow of new text, and the one the shadow switch turns on: 64% opacity, blur 24, offset 6 and 6. */
export const defaultShadow = (frameH: number) => ({ color: '#000000', opacity: 0.64, blur: 24 / frameH, x: 6 / frameH, y: 6 / frameH });

export type BuiltInId = 'plain' | 'title' | 'caption' | 'highlight' | 'pill' | 'outline';

export interface Template {
  id: string;
  style: Partial<TextStyle>;
  /** Where the clip is placed, when not at the centre. */
  place?: Partial<Pick<Transform, 'x' | 'y'>>;
  /** Set on saved templates. */
  name?: string;
}

export const TEXT_TEMPLATES: (Template & { id: BuiltInId })[] = [
  { id: 'plain', style: {} },
  { id: 'title', style: { size: 0.09, weight: 900 } },
  { id: 'caption', style: { size: 0.042, weight: 500, shadow: null, background: '#000000', box: { radius: 0.35, padX: 0.6, padY: 0.25, x: 0, y: 0, opacity: 0.64 } }, place: { y: 0.32 } },
  { id: 'highlight', style: { color: '#111014', shadow: null, background: '#FFC000', box: { radius: 0.15, padX: 0.4, padY: 0.15, x: 0, y: 0, opacity: 1 } } },
  { id: 'pill', style: { size: 0.045, color: '#111014', shadow: null, background: '#FFFFFF', box: { radius: 1, padX: 0.9, padY: 0.3, x: 0, y: 0, opacity: 1 } } },
  { id: 'outline', style: { size: 0.075, weight: 900, shadow: null, stroke: { color: '#000000', width: 0.006 } } },
];

const KEY = 'diamotion.studio.text-templates';
const NONE: Template[] = [];
let cache: Template[] | null = null;
const listeners = new Set<() => void>();

function read(): Template[] {
  if (cache) return cache;
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(list) ? (list as Template[]).filter((t) => typeof t?.id === 'string' && typeof t.style === 'object') : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(list: Template[]) {
  cache = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* kept for this visit only */ }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  const fromOtherTab = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { cache = null; l(); } };
  listeners.add(l);
  window.addEventListener('storage', fromOtherTab);
  return () => { listeners.delete(l); window.removeEventListener('storage', fromOtherTab); };
};

export const useSavedTemplates = () => useSyncExternalStore(subscribe, read, () => NONE);

/** Saves a look under a new id, or over the template with `id`. Returns the id. */
export function saveTemplate(t: Omit<Template, 'id'> & { id?: string }): string {
  const id = t.id ?? `user-${newId()}`;
  const next = { ...t, id };
  const list = read();
  write(list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? next : x)) : [...list, next]);
  return id;
}

export const removeTemplate = (id: string) => write(read().filter((t) => t.id !== id));

/**
 * The full style and placement a template gives in a frame. Every optional part is set, so that applying it to
 * existing text replaces that text's look and keeps nothing of the old one.
 */
export function resolveTemplate(id: string, frameH: number): { style: TextStyle; place: Partial<Pick<Transform, 'x' | 'y'>> } {
  const found = TEXT_TEMPLATES.find((t) => t.id === id) ?? read().find((t) => t.id === id);
  const base: TextStyle = { fontFamily: DEFAULT_FONT, size: 0.06, weight: 700, color: '#FFFFFF', align: 'center', italic: false, background: null, box: null, stroke: null, shadow: defaultShadow(frameH) };
  return { style: { ...base, ...found?.style }, place: found?.place ?? {} };
}
