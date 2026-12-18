// Pemilihan kabinet tanpa database, agar bisa diuji.
import type { Kabinet } from "../types/kabinet";

/** Modul yang belum per kabinet (tahap 2 dan 3): selalu memakai Reksabudaya. */
export const TAB_KUNCI_REKSABUDAYA: readonly string[] = ["kas", "absensi", "rekap-absensi"];

export function kabinetEfektif(tab: string, pilihan: Kabinet | null, daftar: Kabinet[]): Kabinet | null {
  if (TAB_KUNCI_REKSABUDAYA.includes(tab)) return daftar.find((k) => k.kode === "reksabudaya") ?? null;
  return pilihan;
}

export function pilihKabinetAwal(
  daftar: Kabinet[],
  opsi: { superAdmin: boolean; kabinetAkunId: string | null; tersimpanId: string | null }
): Kabinet | null {
  if (!opsi.superAdmin) return daftar.find((k) => k.id === opsi.kabinetAkunId) ?? null;
  return (
    daftar.find((k) => k.id === opsi.tersimpanId) ??
    daftar.find((k) => k.tampil_publik) ??
    daftar[0] ??
    null
  );
}
