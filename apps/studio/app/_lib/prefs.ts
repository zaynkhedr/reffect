import { create } from 'zustand';

export const SEEK_STEPS = [1, 2, 5, 10];
const KEY = 'reffect.studio.seek-step';

/** How far the arrow buttons under the preview jump, in seconds. */
const TRACKS_KEY = 'reffect.studio.track-buttons';

export const usePrefs = create<{ trackButtons: boolean; setTrackButtons(on: boolean): void; seekStep: number; setSeekStep(n: number): void; load(): void }>((set) => ({
  seekStep: 1,
  trackButtons: true,
  setTrackButtons(on) {
    set({ trackButtons: on });
    try { localStorage.setItem(TRACKS_KEY, on ? '1' : '0'); } catch { /* holds for this visit */ }
  },
  setSeekStep(n) {
    set({ seekStep: n });
    try { localStorage.setItem(KEY, String(n)); } catch { /* holds for this visit */ }
  },
  load() {
    try { set({ trackButtons: localStorage.getItem(TRACKS_KEY) !== '0' }); const n = Number(localStorage.getItem(KEY)); if (SEEK_STEPS.includes(n)) set({ seekStep: n }); } catch { /* keep the default */ }
  },
}));
