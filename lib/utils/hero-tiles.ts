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
