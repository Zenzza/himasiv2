import type { PengurusMember } from "@/lib/data/pengurus";

/** Presensi hanya sah dengan token persis. NIM dan nama diketahui banyak orang. */
export function cariPengurusDariQr(teks: string, daftar: PengurusMember[]): PengurusMember | undefined {
  let token = teks.trim();
  try {
    const isi = JSON.parse(token);
    token = typeof isi?.token === "string" ? isi.token.trim() : "";
  } catch {
    // bukan JSON: seluruh teks dianggap token
  }
  if (!token) return undefined;
  const dicari = token.toLowerCase();
  return daftar.find((p) => (p.qrToken || "").trim().toLowerCase() === dicari);
}
