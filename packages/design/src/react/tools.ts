/** The raised tile, and the four tools fanned around the mark (24x24 stroke paths, left to right). */
export const tile =
  'flex shrink-0 items-center justify-center rounded-[28%] border border-[var(--tile-edge)] bg-linear-to-b from-[var(--tile-from)] to-[var(--tile-to)] shadow-[var(--tile-shadow)]';

export const TOOL_PATHS = {
  cut: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',
  text: 'M5 7V5h14v2M12 5v14M9 19h6',
  effect: 'm12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2 2-7Z',
  audio: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
} as const;
