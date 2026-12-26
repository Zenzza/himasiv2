export const HERO_TILE_COUNT = 240;

export interface HeroTile {
  /** When the white tile covers the hero on scroll, 0 = first. Rows differ per layout. */
  exitDesktop: number;
  exitMobile: number;
}

// Row weight 0.6 + random 0.4 keeps every bottom-row tile ahead of every top-row tile
const exitAt = (index: number, random: number, cols: number) => {
  const rows = HERO_TILE_COUNT / cols;
  return (1 - Math.floor(index / cols) / (rows - 1)) * 0.6 + random * 0.4;
};

// Integer hash, not Math.random or Math.sin: the server and every browser must get the same values
const scatter = (index: number) => {
  let h = Math.imul(index + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 0x100000000;
};

export function getHeroTiles(): HeroTile[] {
  return Array.from({ length: HERO_TILE_COUNT }, (_, i) => {
    const random = scatter(i);
    return { exitDesktop: exitAt(i, random, 20), exitMobile: exitAt(i, random, 12) };
  });
}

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
