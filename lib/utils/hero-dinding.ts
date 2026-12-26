/**
 * When the pinned scroll runs. globals.css repeats this condition. In em, so enlarged text stacks the sections too.
 * device-height keeps small phones out: hiding their address bar would cross 600px in the middle of a scroll.
 */
export const DINDING_MEDIA =
  "(prefers-reduced-motion: no-preference) and (forced-colors: none) and (max-width: 37.49em) and (min-height: 37.5em) and (min-device-height: 46.25em), (prefers-reduced-motion: no-preference) and (forced-colors: none) and (min-width: 37.5em) and (min-height: 43.75em), (prefers-reduced-motion: no-preference) and (forced-colors: none) and (min-width: 56.25em) and (min-height: 37.5em)";
/** Extra scroll while pinned, in screens. globals.css adds the first screen to it. */
export const DINDING_SCREENS = 2.25;
/** Tentang is complete here, in screens. The rest of the scroll holds it. */
export const TENTANG_END = 2.12;
const WALL_SCREENS = 1.3 * 0.94;
const TENTANG_START = 1.02;

/** x and y are the centre. */
export interface Box {
  x: number;
  y: number;
  width: number;
}

export interface PhotoLayout {
  left: number;
  top: number;
  width: number;
  height: number;
  /** The point on the wall that the camera moves to. */
  focus: { x: number; y: number };
  /** Place and width of the wall text. */
  wall: Box;
}

export interface DindingLayout {
  width: number;
  height: number;
  photo: PhotoLayout;
  heading: Box;
}

export interface DindingFrame {
  shift: { x: number; y: number };
  photoScale: number;
  groundScale: number;
  groundTilt: number;
  sky: number;
  white: number;
  marquee: { y: number; scale: number; opacity: number };
  /** Offset from the heading's own place. tint: 0 = wall black, 1 = heading navy. */
  words: { x: number; y: number; scale: number; tint: number };
}

export interface Rise {
  y: number;
  opacity: number;
}

export interface TentangFrame {
  /** hidden: the share of the card that is still cut off, from the top. */
  card: Rise & { tilt: number; hidden: number };
  sentence: number;
  action: Rise;
}

/** Where the cabinet line belongs, next to the heading. */
export interface CabinetPlace {
  /** From the centre of the heading to the centre of the line. */
  dx: number;
  dy: number;
  /** Distance below the heading on the wall, at the heading's own size. */
  wallGap: number;
  /** Size on the wall divided by the line's own size, at the heading's own size. */
  wallScale: number;
}

const PHOTO = { width: 2000, height: 1085 };
// Pixels in hero-banner.jpg
const WALL_TEXT = { x: 1002, y: 349, width: 646 };
const FOCUS_Y = 385;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const part = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** The photo box, the same as object-fit: cover at the centre. */
export function getPhotoLayout(width: number, height: number): PhotoLayout {
  const s = Math.max(width / PHOTO.width, height / PHOTO.height);
  const left = (width - PHOTO.width * s) / 2;
  const top = (height - PHOTO.height * s) / 2;
  const x = left + WALL_TEXT.x * s;
  return {
    left,
    top,
    width: PHOTO.width * s,
    height: PHOTO.height * s,
    focus: { x, y: top + FOCUS_Y * s },
    // On a narrow screen the wall is cut off, so the text shrinks to fit
    wall: { x, y: top + WALL_TEXT.y * s, width: Math.min(WALL_TEXT.width * s, width - 40) },
  };
}

/** The wall transition. scrolled = pixels scrolled since the pin caught. */
export function getProgress(scrolled: number, height: number): number {
  return clamp01(scrolled / (height * WALL_SCREENS));
}

export function getDindingFrame(p: number, { width, height, photo, heading }: DindingLayout): DindingFrame {
  const { focus, wall } = photo;
  const zoom = ease(part(p, 0, 0.72));
  const k = 3.3 ** zoom;
  const shift = { x: (width / 2 - focus.x) * zoom, y: (height * 0.47 - focus.y) * zoom };
  const settle = ease(part(p, 0.46, 0.8));
  // The words are closer to the camera than their wall, but never wider than the screen
  const size = wall.width * Math.min(k * mix(1, 1.12, zoom), Math.max(1, (width * 0.9) / wall.width));

  return {
    shift,
    photoScale: k,
    groundScale: k ** 1.45,
    groundTilt: -16 * zoom,
    sky: 1 - part(p, 0.1, 0.5),
    white: part(p, 0.34, 0.74),
    marquee: { y: zoom * height * 1.1, scale: k ** 1.5, opacity: 1 - part(p, 0.06, 0.24) },
    words: {
      x: mix(focus.x + shift.x + (wall.x - focus.x) * k, heading.x, settle) - heading.x,
      y: mix(focus.y + shift.y + (wall.y - focus.y) * k, heading.y, settle) - heading.y,
      scale: Math.exp(mix(Math.log(size / heading.width), 0, settle)),
      tint: settle,
    },
  };
}

/** "Kabinet REKSABUDAYA": centred below the words on the wall, aligned left below the heading when it lands. */
export function getCabinet(
  p: number,
  words: DindingFrame["words"],
  { dx, dy, wallGap, wallScale }: CabinetPlace,
): { x: number; y: number; scale: number } {
  const land = ease(part(p, 0.45, 1));
  return {
    x: words.x + (words.scale * land - 1) * dx,
    y: words.y + words.scale * mix(wallGap, dy, land) - dy,
    scale: words.scale * mix(wallScale, 1, land),
  };
}

const rise = (t: number, distance: number): Rise => ({ y: (1 - t) * distance, opacity: t });

/** "Mengenal HIMASI" appears when the heading has landed. */
export const getLabel = (p: number): Rise => rise(easeOut(part(p, 0.9, 1)), 14);

/** The rest of Tentang, after the wall. scrolled as in getProgress. */
export function getTentangProgress(scrolled: number, height: number): number {
  return part(scrolled / height, TENTANG_START, TENTANG_END);
}

export function getTentangFrame(q: number): TentangFrame {
  const open = easeOut(part(q, 0, 0.36));
  return {
    card: { y: (1 - open) * 70, opacity: open > 0 ? 1 : 0, tilt: (1 - open) * 9, hidden: 1 - open },
    sentence: easeOut(part(q, 0.1, 0.22)),
    action: rise(easeOut(part(q, 0.8, 0.92)), 28),
  };
}

/** How far a word of the sentence has turned from grey to its own colour. Four words turn at a time. */
export function getWordRead(q: number, index: number, count: number): number {
  return clamp01((part(q, 0.16, 0.92) * (count + 4) - index) / 4);
}
