/** Mengembalikan alamat hanya bila skemanya http/https; selain itu null (javascript:, data:, dsb.). */
export function urlWebAman(alamat?: string | null): string | null {
  if (!alamat) return null;
  try {
    const { protocol } = new URL(alamat);
    return protocol === "http:" || protocol === "https:" ? alamat : null;
  } catch {
    return null;
  }
}
