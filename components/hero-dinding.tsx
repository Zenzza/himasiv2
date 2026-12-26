"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useHeroBanner } from "@/components/hero-banner-image";
import {
  DINDING_MEDIA,
  TENTANG_END,
  getCabinet,
  getDindingFrame,
  getLabel,
  getPhotoLayout,
  getProgress,
  getTentangFrame,
  getTentangProgress,
  getWordRead,
  type Box,
  type CabinetPlace,
  type DindingLayout,
} from "@/lib/utils/hero-dinding";

/** Every style that the transition writes, so that stacking the sections can undo it. */
const WRITTEN = [
  "transform", "transform-origin", "opacity", "visibility", "color", "font-size", "pointer-events",
  "left", "top", "width", "height", "clip-path",
];

// offset*, not getBoundingClientRect: the opening scales the whole screen while this may run
function boxIn(el: HTMLElement, screen: HTMLElement): Box {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  for (let node: HTMLElement | null = el; node && node !== screen; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y, width: el.offsetWidth };
}

/**
 * Pins the hero and Tentang to one screen: the camera enters the white wall, the text on it becomes the heading,
 * and the rest of Tentang follows. globals.css holds the layout. Both sections stack when DINDING_MEDIA does not match,
 * the banner was replaced, or Tentang is taller than the screen.
 */
export default function HeroDinding({ children }: { children: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const { isDefault } = useHeroBanner();

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const anchor = anchorRef.current;
    const screen = screenRef.current;
    if (!stage || !anchor || !screen) return;

    const find = (selector: string) => screen.querySelector<HTMLElement>(selector)!;
    const hero = find(".dinding-hero");
    const photo = find(".hero-parallax-photo");
    const ground = find(".dinding-tanah");
    const sky = find(".dinding-langit");
    const marquee = find(".hero-parallax-text");
    const white = find(".dinding-putih");
    const arrow = find(".dinding-panah");
    const content = find(".dinding-isi");
    const words = find(".dinding-judul");
    const cabinet = find(".dinding-kabinet");
    const label = find(".tentang-kenal");
    const card = find(".tentang-kartu");
    const sentence = find(".tentang-kata");
    const spoken = [...sentence.children] as HTMLElement[];
    const action = find(".tentang-aksi");
    const inner = find(".tentang-isi");
    const cleanPhoto = photo.querySelector("source[data-kosong]");
    const moving = [
      photo, ground, sky, marquee, white, arrow, content, words, cabinet, label, card, sentence, ...spoken, action,
    ];

    const media = window.matchMedia(DINDING_MEDIA);
    let layout: DindingLayout | null = null; // null while the sections are stacked
    let place: CabinetPlace = { dx: 0, dy: 0, wallGap: 0, wallScale: 1 };
    let last = -1;
    let frame = 0;

    // Enlarged text can still be too tall. The padding holds the part behind the phone address bar
    const fits = () => {
      const { paddingTop, paddingBottom } = getComputedStyle(content);
      return inner.offsetHeight <= content.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
    };

    const measure = () => {
      last = -1;
      stage.toggleAttribute("data-statis", !isDefault);
      if (isDefault && media.matches) {
        const tooTall = !fits();
        stage.toggleAttribute("data-statis", tooTall);
        cleanPhoto?.setAttribute("media", tooTall ? "not all" : DINDING_MEDIA);
      }
      if (!media.matches || stage.hasAttribute("data-statis")) {
        layout = null;
        for (const el of moving) for (const name of WRITTEN) el.style.removeProperty(name);
        hero.dataset.scrollbarTrack = "#00296e";
        anchor.style.top = `${content.offsetTop}px`;
        stage.style.marginBottom = "";
        return;
      }

      const width = screen.clientWidth;
      const height = screen.clientHeight;
      const spot = getPhotoLayout(width, height);
      const heading = boxIn(words, screen);
      layout = { width, height, photo: spot, heading };
      anchor.style.top = `${height * TENTANG_END}px`;
      // The next section slides over the empty part below Tentang, up to 16px from it
      stage.style.marginBottom = `${Math.min(0, inner.offsetTop + inner.offsetHeight + 16 - height)}px`;

      const { left, top, focus } = spot;
      Object.assign(ground.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${spot.width}px`,
        height: `${spot.height}px`,
        transformOrigin: `${focus.x - left}px ${focus.y - top}px`,
      });
      photo.style.transformOrigin = `${focus.x}px ${focus.y}px`;

      const line = boxIn(cabinet, screen);
      const size = parseFloat(getComputedStyle(words).fontSize);
      place = {
        dx: line.x - heading.x,
        dy: line.y - heading.y,
        wallGap: size * 0.86,
        wallScale: (size * 0.58) / parseFloat(getComputedStyle(cabinet).fontSize),
      };
    };

    const draw = () => {
      if (!layout) return;
      // The screen is as far down the stage as the visitor has scrolled into it
      const scrolled = Math.min(screen.offsetTop, layout.height * TENTANG_END);
      if (scrolled === last) return;
      last = scrolled;
      const p = getProgress(scrolled, layout.height);
      const q = getTentangProgress(scrolled, layout.height);

      const f = getDindingFrame(p, layout);
      const shift = `translate(${f.shift.x}px, ${f.shift.y}px)`;
      photo.style.transform = `${shift} scale(${f.photoScale})`;
      ground.style.transform = `perspective(1400px) ${shift} scale(${f.groundScale}) rotateX(${f.groundTilt}deg)`;
      ground.style.opacity = p > 0 ? "1" : "0"; // at rest the photo below shows the same ground
      sky.style.opacity = `${f.sky}`;

      marquee.style.transform = `translateY(${f.marquee.y}px) scale(${f.marquee.scale})`;
      marquee.style.opacity = `${f.marquee.opacity}`;
      marquee.style.visibility = f.marquee.opacity ? "" : "hidden";
      arrow.style.opacity = `${Math.max(0, 1 - p / 0.08)}`;
      arrow.style.visibility = p < 0.08 ? "" : "hidden";

      const solid = -60 + 160 * f.white;
      white.style.opacity = f.white ? "1" : "0";
      white.style.background = `radial-gradient(ellipse 100% 80% at 50% 47%, #fff ${solid}%, rgba(255,255,255,0) ${210 * f.white}%)`;
      hero.dataset.scrollbarTrack = f.white > 0.5 ? "#ffffff" : "#00296e";

      words.style.opacity = "1";
      words.style.transform = `translate(${f.words.x}px, ${f.words.y}px) scale(${f.words.scale})`;
      words.style.color = `color-mix(in oklab, #00296E ${f.words.tint * 100}%, #0a0a0a)`;
      const c = getCabinet(p, f.words, place);
      cabinet.style.opacity = "1";
      cabinet.style.transform = `translate(${c.x}px, ${c.y}px) scale(${c.scale})`;
      cabinet.style.color = `color-mix(in oklab, #0077b6 ${f.words.tint * 100}%, #0a0a0a)`;
      const l = getLabel(p);
      label.style.opacity = `${l.opacity}`;
      label.style.transform = `translateY(${l.y}px)`;

      const t = getTentangFrame(q);
      card.style.opacity = `${t.card.opacity}`;
      card.style.transform = `perspective(1400px) translateY(${t.card.y}px) rotateX(${t.card.tilt}deg)`;
      card.style.clipPath = t.card.hidden ? `inset(${t.card.hidden * 100}% 0 0 0 round 18px)` : "";
      card.style.pointerEvents = t.card.opacity ? "" : "none";
      sentence.style.opacity = `${t.sentence}`;
      spoken.forEach((word, i) => {
        const read = getWordRead(q, i, spoken.length) * 100;
        word.style.color = `color-mix(in oklab, ${word.className ? "#0077b6" : "#00296E"} ${read}%, #64748b)`;
      });
      action.style.opacity = `${t.action.opacity}`;
      action.style.transform = `translateY(${t.action.y}px)`;
      action.style.pointerEvents = t.action.opacity < 0.5 ? "none" : "";
      content.style.pointerEvents = p > 0.9 ? "auto" : "";
    };

    const refresh = () => {
      measure();
      draw();
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    // Tab reaches Tentang before it is complete: bring all of it on screen
    const onFocus = (e: FocusEvent) => {
      // focus-visible: the browser also gives a clicked video its focus back when the visitor returns to the tab
      if (!layout || last >= layout.height * TENTANG_END - 2 || !(e.target as Element).matches(":focus-visible")) return;
      anchor.scrollIntoView({ behavior: "instant" });
      draw(); // now, so the scrollbar reads the new track colour
    };

    refresh();
    let mounted = true;
    document.fonts.ready.then(() => mounted && refresh());
    const resize = new ResizeObserver(refresh);
    resize.observe(screen);
    resize.observe(content);
    media.addEventListener("change", refresh);
    window.addEventListener("scroll", onScroll, { passive: true });
    content.addEventListener("focusin", onFocus);
    return () => {
      mounted = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      media.removeEventListener("change", refresh);
      window.removeEventListener("scroll", onScroll);
      content.removeEventListener("focusin", onFocus);
    };
  }, [isDefault]);

  return (
    <div ref={stageRef} className="hero-dinding">
      {/* Links to #ikhtisar stop here: scrolling to a pinned section itself does nothing */}
      <div ref={anchorRef} id="ikhtisar" aria-hidden="true" className="absolute scroll-mt-16" />
      <div ref={screenRef} className="hero-dinding-layar">
        {children}
      </div>
    </div>
  );
}

/** The white of the wall. */
export function DindingLayers() {
  return <div className="dinding-putih z-[15] pointer-events-none" />;
}
