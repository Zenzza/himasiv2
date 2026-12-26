"use client";

import { useLayoutEffect, useRef } from "react";
import { HERO_TILE_COUNT, OPENING_MS, getOpeningAlpha, getOpeningStart } from "@/lib/utils/hero-tiles";

/** The navy of the loading screen, fading away tile by tile over the page. */
export default function OpeningTiles() {
  const ref = useRef<HTMLCanvasElement>(null);

  // Layout effect: the first navy frame must be drawn before the loading screen drops its own background
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const width = (canvas.width = Math.round(canvas.clientWidth * dpr));
    const height = (canvas.height = Math.round(canvas.clientHeight * dpr));
    const cols = window.innerWidth < 768 ? 12 : 20;
    const rows = HERO_TILE_COUNT / cols;
    ctx.fillStyle = "#00296E";

    const startedAt = performance.now();
    let frame = 0;
    const draw = () => {
      const ms = performance.now() - startedAt;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < HERO_TILE_COUNT; i++) {
        const x = i % cols;
        const y = Math.floor(i / cols);
        // Neighbours share the same rounded edge, so no seam shows between tiles
        const left = Math.round((x * width) / cols);
        const top = Math.round((y * height) / rows);
        ctx.globalAlpha = getOpeningAlpha(ms, getOpeningStart(i, cols));
        ctx.fillRect(left, top, Math.round(((x + 1) * width) / cols) - left, Math.round(((y + 1) * height) / rows) - top);
      }
      if (ms < OPENING_MS) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  // 4px larger than the screen, which hides a hairline at the right and bottom edges
  return <canvas ref={ref} aria-hidden="true" className="absolute top-0 left-0 w-[calc(100%+4px)] h-[calc(100%+4px)] max-w-none" />;
}
