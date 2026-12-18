// Pemilihan kabinet tanpa database, agar bisa diuji.
import type { Kabinet } from "../types/kabinet";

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
