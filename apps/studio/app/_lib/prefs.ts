import { create } from 'zustand';

export const SEEK_STEPS = [1, 2, 5, 10];
const KEY = 'reffect.studio.seek-step';

/** How far the arrow buttons under the preview jump, in seconds. */
export const usePrefs = create<{ seekStep: number; setSeekStep(n: number): void; load(): void }>((set) => ({
  seekStep: 1,
  setSeekStep(n) {
    set({ seekStep: n });
    try { localStorage.setItem(KEY, String(n)); } catch { /* holds for this visit */ }
  },
  load() {
    try { const n = Number(localStorage.getItem(KEY)); if (SEEK_STEPS.includes(n)) set({ seekStep: n }); } catch { /* keep the default */ }
  },
}));
