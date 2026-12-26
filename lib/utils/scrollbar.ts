const REST_AFTER_MS = 700;
const EDGE_PX = 36; // The 12px bar plus 24px of page next to it

/**
 * Top and bottom colour of the section in the middle of the screen, read at its right edge, next to the bar.
 * A section without a plain background colour names them itself: data-scrollbar-track="#top #bottom" (bottom optional).
 */
function getSectionTrack(): string[] {
  const stack = document.elementsFromPoint(document.documentElement.clientWidth - 2, window.innerHeight / 2);
  for (const el of stack as HTMLElement[]) {
    if (el.closest("#himasi-preloader-root")) continue;
    if (el.dataset.scrollbarTrack) return el.dataset.scrollbarTrack.split(" ");
    const color = getComputedStyle(el).backgroundColor;
    // "rgba(…)" and "… / 0.4)" are see-through: the section is further down
    if (!/^rgba|\//.test(color)) return [color];
  }
  return ["transparent"];
}

/**
 * Marks <body> while the page scrolls or the mouse is near the bar. globals.css animates the native bar from that,
 * because a scrollbar part cannot have its own transition. The track takes the colour of the section on screen.
 * Returns the cleanup.
 */
export function animateScrollbar(): () => void {
  let atEdge = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const setActive = (on: boolean) => document.body.toggleAttribute("data-scrollbar-active", on);
  const paintTrack = () => {
    const [top, bottom = top] = getSectionTrack();
    document.body.style.setProperty("--scrollbar-track-top", top);
    document.body.style.setProperty("--scrollbar-track-bottom", bottom);
  };
  const wake = () => {
    paintTrack();
    setActive(true);
    clearTimeout(timer);
    timer = setTimeout(() => setActive(atEdge), REST_AFTER_MS);
  };
  const setAtEdge = (next: boolean) => {
    if (next === atEdge) return;
    atEdge = next;
    wake();
  };
  const onMove = (event: PointerEvent) => setAtEdge(event.clientX >= window.innerWidth - EDGE_PX);
  const onLeave = () => setAtEdge(false);

  // Runs once at the start, then when a new page or late content changes the height
  const resize = new ResizeObserver(paintTrack);
  resize.observe(document.body);
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  return () => {
    clearTimeout(timer);
    resize.disconnect();
    setActive(false);
    window.removeEventListener("scroll", wake);
    window.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
  };
}
