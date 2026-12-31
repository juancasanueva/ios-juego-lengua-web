/** Pure geometry of the voyage: which stop the reader is at, and where every stop is. */
export interface Voyage {
  stop: number;
  /** 0 while resting on `stop`, up to 1 on arrival at the next one. */
  travel: number;
  /** How much of the resting part of `stop` has been read. */
  hold: number;
}

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

/** The camera rests while a section fills the viewport and travels while the next one slides in. */
export function voyageAt(scrollY: number, viewport: number, tops: number[], end: number): Voyage {
  let stop = 0;
  while (stop + 1 < tops.length && scrollY >= tops[stop + 1]) stop++;
  const last = stop === tops.length - 1;
  const leave = (last ? end : tops[stop + 1]) - viewport;
  const hold = clamp01((scrollY - tops[stop]) / Math.max(leave - tops[stop], 1));
  return { stop, travel: last ? 0 : clamp01((scrollY - leave) / viewport), hold };
}

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const smooth = (t: number) => clamp01(t) ** 2 * (3 - 2 * clamp01(t));

/** Home, nine islands and the lair, along a zigzag that fades into the distance. */
export const PLACES = ['home', 'thunder', 'dojo', 'factory', 'clock', 'bridge', 'harbor', 'lighthouse', 'customs', 'theater', 'blot'] as const;

/** Which half of a wide screen the island takes: 1 = right, -1 = left. The text gets the other one. */
export const sideOf = (index: number) => (index === 0 || index === PLACES.length - 1 || index % 2 ? 1 : -1);

export function stopPosition(index: number) {
  // The zigzag leans towards the island's side, so the next one never hides behind the text.
  const lean = (index % 2 ? -1 : 1) * (1.7 + Math.sin(index * 2.3) * 0.5);
  return { x: index === 0 ? -4.8 : lean, y: Math.sin(index * 1.3) * 1.1, z: -index * 17 };
}

/** Ink over an island while the Borrón arrives: it comes from the far end, so near islands fall last. */
export function inkLevel(index: number, flood: number) {
  const start = 0.6 * (1 - index / (PLACES.length - 1));
  return smooth((flood - start) / 0.4);
}
