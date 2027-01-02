/** A finger cannot double-click comfortably or drag out of a panel: one tap does it instead. */
export const isTouch = () => window.matchMedia('(pointer: coarse)').matches;

/** Drag payload from the Media panel to the timeline. */
export const MEDIA_MIME = 'application/x-diamotion-media';
