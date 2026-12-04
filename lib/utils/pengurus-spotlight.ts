export interface SpotlightPosition {
  /** Can go below 0 or past the last member, so cards never slide across the stage when looping. */
  position: number;
  id: string | null;
  index: number;
}

const MAX_SIDE_CARDS = 4;

export function wrapIndex(position: number, total: number): number {
  return total > 0 ? ((position % total) + total) % total : 0;
}

export function getVisibleOffsets(total: number): number[] {
  if (total <= 0) return [];
  const before = Math.min(MAX_SIDE_CARDS, Math.floor((total - 1) / 2));
  const after = Math.min(MAX_SIDE_CARDS, Math.floor(total / 2));
  return Array.from({ length: before + after + 1 }, (_, i) => i - before);
}

export function getDragStep(fraction: number): -1 | 0 | 1 {
  if (fraction < -0.2) return 1;
  if (fraction > 0.2) return -1;
  return 0;
}

export function resolvePosition(state: SpotlightPosition, ids: string[]): number {
  if (ids.length === 0) return 0;
  if (state.id !== null) {
    if (ids[wrapIndex(state.position, ids.length)] === state.id) return state.position;
    const index = ids.indexOf(state.id);
    if (index !== -1) return index;
  }
  return Math.min(state.index, ids.length - 1);
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join("") || "H";
}

const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ").toUpperCase();

/** Returns null when initials must be shown instead of someone else's or a stock photo. */
export function getMemberPhoto(image: string, name: string, portraitOwner: string): string | null {
  const photo = image.trim();
  if (!photo || photo === "/logo-himasi.png" || photo.includes("images.unsplash.com")) return null;
  // Live data can still point to the PNG that was replaced by this JPG
  if (/\/DSC01203\.(?:png|jpg)$/i.test(photo.split(/[?#]/)[0])) {
    const owner = normalizeName(portraitOwner);
    return owner && normalizeName(name) === owner ? "/DSC01203.jpg" : null;
  }
  return photo;
}

// shortcut: also hides a real 360x450 photo, replace when the dashboard can mark missing photos
export function isPlaceholderPhoto(width: number, height: number): boolean {
  return width === 360 && height === 450;
}
