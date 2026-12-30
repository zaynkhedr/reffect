import type { TextStyle, Transform } from '@reffect/engine';
import { DEFAULT_FONT } from './fonts';

// Ready-made text looks. The shadow is measured in pixels of the frame and stored as fractions of its height;
// background lengths are multiples of the font size.

/** The shadow of new text, and the one the shadow switch turns on: 64% opacity, blur 24, offset 6 and 6. */
export const defaultShadow = (frameH: number) => ({ color: '#000000', opacity: 0.64, blur: 24 / frameH, x: 6 / frameH, y: 6 / frameH });

export type TemplateId = 'plain' | 'title' | 'caption' | 'highlight' | 'pill' | 'outline';

interface Template {
  id: TemplateId;
  style: Partial<TextStyle>;
  /** Where the clip starts, when not at the centre. */
  place?: Partial<Transform>;
}

export const TEXT_TEMPLATES: Template[] = [
  { id: 'plain', style: {} },
  { id: 'title', style: { size: 0.09, weight: 900 } },
  { id: 'caption', style: { size: 0.042, weight: 500, shadow: null, background: '#000000', box: { radius: 0.35, padX: 0.6, padY: 0.25, x: 0, y: 0, opacity: 0.64 } }, place: { y: 0.32 } },
  { id: 'highlight', style: { color: '#111014', shadow: null, background: '#FFC000', box: { radius: 0.15, padX: 0.4, padY: 0.15, x: 0, y: 0, opacity: 1 } } },
  { id: 'pill', style: { size: 0.045, color: '#111014', shadow: null, background: '#FFFFFF', box: { radius: 1, padX: 0.9, padY: 0.3, x: 0, y: 0, opacity: 1 } } },
  { id: 'outline', style: { size: 0.075, weight: 900, shadow: null, stroke: { color: '#000000', width: 0.006 } } },
];

/** The full style of a new text clip in the given frame. */
export function templateStyle(id: TemplateId, frameH: number): TextStyle {
  const base: TextStyle = { fontFamily: DEFAULT_FONT, size: 0.06, weight: 700, color: '#FFFFFF', align: 'center', background: null, shadow: defaultShadow(frameH) };
  const style = { ...base, ...TEXT_TEMPLATES.find((t) => t.id === id)?.style };
  return style;
}
