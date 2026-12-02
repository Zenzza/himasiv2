export const HERO_TILE_COUNT = 60;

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

/** Fixed shuffle (37 shares no factor with 60), so the server and browser render the same values. */
export function getHeroTiles(): HeroTile[] {
  return Array.from({ length: HERO_TILE_COUNT }, (_, i) => {
    const random = ((i * 37) % HERO_TILE_COUNT) / (HERO_TILE_COUNT - 1);
    return { exitDesktop: exitAt(i, random, 10), exitMobile: exitAt(i, random, 6) };
  });
}
