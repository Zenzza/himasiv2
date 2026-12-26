export const HERO_TILE_COUNT = 240;

// Integer hash, not Math.random or Math.sin: the server and every browser must get the same values
const scatter = (index: number) => {
  let h = Math.imul(index + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 0x100000000;
};

/** How long the loading screen takes to clear, tile by tile. */
export const OPENING_MS = 2200;
const OPENING_FADE_MS = 900;
// The loader text gets this head start, so it is mostly gone before the tiles behind it clear
const OPENING_LEAD_MS = 200;

/** When a tile of the loading screen starts to fade, in ms. The bottom rows go first. */
export function getOpeningStart(index: number, cols: number): number {
  const rows = HERO_TILE_COUNT / cols;
  const fromBottom = 1 - Math.floor(index / cols) / (rows - 1);
  // Little randomness: neighbours stay close in tone, so the tiles clear as one wave
  return OPENING_LEAD_MS + (fromBottom * 0.82 + scatter(index) * 0.18) * (OPENING_MS - OPENING_FADE_MS - OPENING_LEAD_MS);
}

/** 1 = solid navy, 0 = gone. Eases in and out, so no tile starts or stops abruptly. */
export function getOpeningAlpha(ms: number, start: number): number {
  const q = (ms - start) / OPENING_FADE_MS;
  if (q <= 0) return 1;
  if (q >= 1) return 0;
  return 1 - q * q * q * (q * (q * 6 - 15) + 10);
}
