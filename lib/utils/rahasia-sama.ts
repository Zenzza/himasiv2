import crypto from "node:crypto";

/** Bandingkan secret tanpa membocorkan panjang atau posisi beda lewat waktu respons. */
export function rahasiaSama(a: string, b: string): boolean {
  const sidik = (teks: string) => crypto.createHash("sha256").update(teks).digest();
  return crypto.timingSafeEqual(sidik(a), sidik(b));
}
