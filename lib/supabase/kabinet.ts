import { supabase } from "./client";
import { FOTO_DEFAULT } from "../utils/foto-default";
import type { Kabinet } from "../types/kabinet";
import type { PengurusMember } from "../data/pengurus";

async function panggil<T = unknown>(nama: string, isian: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(nama, isian);
  if (error) throw new Error(error.message);
  return data as T;
}

export async function ambilKabinet(): Promise<Kabinet[]> {
  const { data, error } = await supabase.from("kabinet").select("*").order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Kabinet[];
}

/** Anggota satu kabinet; baca lewat tampilan, jadi database sendiri yang membatasi kabinet mana yang terlihat. */
export async function ambilAnggota(kabinetId: string): Promise<PengurusMember[]> {
  const { data, error } = await supabase.from("anggota_kabinet").select("*").eq("kabinet_id", kabinetId).order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    nim: row.nim,
    nama: row.nama,
    jabatan: row.jabatan,
    divisi: String(row.divisi ?? "").trim().toUpperCase(),
    qrToken: row.qr_token || "",
    image: row.foto_url || FOTO_DEFAULT,
    email: row.email || `${row.nim}@mahasiswa.atmaluhur.ac.id`,
    urutan: row.urutan != null ? Number(row.urutan) : undefined,
    keanggotaan: row.status === "baru" ? ("baru" as const) : ("lama" as const),
    aktif: row.is_active !== false,
    keanggotaanId: row.keanggotaan_id,
    kabinetId: row.kabinet_id,
  }));
}

export interface DataAnggota {
  nim: string;
  nama: string;
  email: string;
  fotoUrl: string;
  qrToken: string;
  jabatan: string;
  divisi: string;
  urutan: number;
  status: "lama" | "baru";
}

export interface BarisImporRpc {
  nim: string;
  nama: string;
  divisi: string;
  jabatan: string;
  email: string;
  keanggotaan: "lama" | "baru";
  qr_token: string;
}

export interface HasilImporAnggota {
  dibuat: number;
  ditambahkan: number;
  dilewati: number;
}

/** Mengembalikan id keanggotaan. NIM yang sudah ada hanya ditambahkan ke kabinet ini, identitasnya tidak diubah. */
export async function tambahAnggota(kabinetId: string, d: DataAnggota): Promise<string> {
  return panggil<string>("kabinet_tambah_anggota", {
    p_kabinet: kabinetId, p_nim: d.nim, p_nama: d.nama, p_email: d.email, p_foto_url: d.fotoUrl,
    p_qr_token: d.qrToken, p_jabatan: d.jabatan, p_divisi: d.divisi, p_urutan: d.urutan, p_status: d.status,
  });
}

/** Semua atau tidak sama sekali: satu baris yang ditolak database membatalkan seluruh impor. */
export async function imporAnggota(kabinetId: string, baris: BarisImporRpc[]): Promise<HasilImporAnggota> {
  return panggil<HasilImporAnggota>("kabinet_impor_anggota", { p_kabinet: kabinetId, p_baris: baris });
}

export async function ubahIdentitas(pengurusId: string, d: { nama: string; email: string; fotoUrl: string; qrToken: string }): Promise<void> {
  await panggil("kabinet_ubah_identitas", {
    p_pengurus: pengurusId, p_nama: d.nama, p_email: d.email, p_foto_url: d.fotoUrl, p_qr_token: d.qrToken,
  });
}

export async function ubahKeanggotaan(
  keanggotaanId: string,
  d: { jabatan: string; divisi: string; urutan: number; status: "lama" | "baru" }
): Promise<void> {
  await panggil("kabinet_ubah_keanggotaan", {
    p_keanggotaan: keanggotaanId, p_jabatan: d.jabatan, p_divisi: d.divisi, p_urutan: d.urutan, p_status: d.status,
  });
}

export async function setAktif(keanggotaanId: string, aktif: boolean): Promise<void> {
  await panggil("kabinet_set_aktif", { p_keanggotaan: keanggotaanId, p_aktif: aktif });
}

export async function hapusAnggota(keanggotaanId: string): Promise<void> {
  await panggil("kabinet_hapus_anggota", { p_keanggotaan: keanggotaanId });
}

export async function tampilkanPublik(kabinetId: string): Promise<void> {
  await panggil("kabinet_tampilkan_publik", { p_kabinet: kabinetId });
}

export async function tutupKabinet(kabinetId: string, tutup: boolean): Promise<void> {
  await panggil("kabinet_tutup", { p_kabinet: kabinetId, p_tutup: tutup });
}
