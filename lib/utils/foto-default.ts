export const FOTO_DEFAULT = "/logo-himasi.png";

/** onError <img>: ganti sekali saja, supaya default yang rusak tidak dimuat ulang tanpa henti. */
export function pakaiFotoDefault(e: { currentTarget: HTMLImageElement }) {
  const img = e.currentTarget;
  if (img.getAttribute("src") !== FOTO_DEFAULT) img.src = FOTO_DEFAULT;
}
