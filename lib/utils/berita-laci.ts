/** The drawer fits one open story plus five maps; older news lives on /berita. */
export const HOME_NEWS_LIMIT = 6;

/** 0 = the active card in front, then 1, 2, ... behind it. Wraps, so a stale index stays valid. */
export function getStackDepth(index: number, active: number, total: number): number {
  // Same math as wrapIndex in pengurus-spotlight; importing it breaks `node --test` (no "@/" alias there)
  return total > 0 ? (((index - active) % total) + total) % total : 0;
}
