/** Sent on window once the loading screen is gone and the page is usable. */
export const OPENING_DONE_EVENT = "himasi:intro-selesai";

/** Runs `run` once the page is usable: now, or when the loading screen goes. Returns a cancel function. */
export function afterOpening(run: () => void): () => void {
  if (!document.getElementById("himasi-preloader-root")) {
    run();
    return () => {};
  }
  window.addEventListener(OPENING_DONE_EVENT, run, { once: true });
  return () => window.removeEventListener(OPENING_DONE_EVENT, run);
}
