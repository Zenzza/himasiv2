import type { CSSProperties } from "react";
import { getHeroTiles } from "@/lib/utils/hero-tiles";

const TILES = getHeroTiles();

export default function HeroTiles() {
  return (
    <div className="hero-tiles absolute inset-0 z-[25]" aria-hidden="true">
      {TILES.map((tile, i) => (
        <span
          key={i}
          className="hero-tile"
          style={{ "--exit-d": tile.exitDesktop, "--exit-m": tile.exitMobile } as CSSProperties}
        />
      ))}
    </div>
  );
}
