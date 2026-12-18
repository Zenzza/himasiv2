import { supabase } from "./client";
import { FOTO_DEFAULT } from "../utils/foto-default";
import type { PengurusMember } from "../data/pengurus";
import type { AbsensiRecord } from "../../components/absensi/admin-qr-scanner";
import type { KegiatanItem } from "../../components/absensi/rekap-absensi-view";

async function panggil<T = unknown>(nama: string, isian: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(nama, isian);
  if (error) throw new Error(error.message);
  return data as T;
}

/** Semua kegiatan satu kabinet; kegiatan kembar (nama dan tanggal sama) tetap tampil agar catatannya tidak tersembunyi. */
export async function ambilKegiatan(kabinetId: string): Promise<KegiatanItem[]> {
  const { data, error } = await supabase
    .from("kegiatan_absensi")
    .select("*")
    .eq("kabinet_id", kabinetId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    nama: row.nama_kegiatan,
    tanggal: row.tanggal,
    jam: row.jam || row.keterangan || "09:00 WIB",
    kabinetId: row.kabinet_id,
  }));
}

/** Catatan presensi satu kabinet; foto dan jabatan diambil dari anggota kabinet itu. */
export async function ambilLogAbsensi(kabinetId: string, anggota: PengurusMember[]): Promise<AbsensiRecord[]> {
  const { data, error } = await supabase
    .from("absensi_log")
    .select("*")
    .eq("kabinet_id", kabinetId)
    // yatim (kegiatannya sudah tiada) tetap di database, tidak ditampilkan
    .not("kegiatan_id", "is", null)
    .order("waktu_scan", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const orang = anggota.find((p) => p.nim === row.nim);
    const waktu = new Date(row.waktu_scan);
    return {
      id: row.id,
      pengurusId: orang?.id || `pengurus-${row.nim}`,
      nama: row.nama_pengurus,
      nim: row.nim,
      divisi: row.divisi || orang?.divisi || "HIMASI",
      jabatan: orang?.jabatan || "Pengurus HIMASI",
      image: orang?.image || FOTO_DEFAULT,
      kegiatan: row.nama_kegiatan,
      kegiatanId: row.kegiatan_id ?? undefined,
      waktu: isNaN(waktu.getTime()) ? "-" : waktu.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      status: (row.status as AbsensiRecord["status"]) || "Hadir",
      catatan: row.catatan || undefined,
    };
  });
}

interface BarisKegiatan {
  id: string;
  nama_kegiatan: string;
  tanggal: string;
  jam: string | null;
  keterangan: string | null;
  kabinet_id: string;
}

export async function buatKegiatan(
  kabinetId: string,
  d: { nama: string; tanggal: string; jam: string; keterangan?: string }
): Promise<KegiatanItem> {
  const row = await panggil<BarisKegiatan>("absensi_buat_kegiatan", {
    p_kabinet: kabinetId, p_nama: d.nama, p_tanggal: d.tanggal, p_jam: d.jam, p_keterangan: d.keterangan ?? null,
  });
  return { id: row.id, nama: row.nama_kegiatan, tanggal: row.tanggal, jam: row.jam || row.keterangan || "09:00 WIB", kabinetId: row.kabinet_id };
}

export const hapusKegiatan = (kegiatanId: string) => panggil("absensi_hapus_kegiatan", { p_kegiatan: kegiatanId });

export interface BarisPresensi {
  id: string;
  nim: string;
  status: AbsensiRecord["status"];
  catatan: string | null;
  waktu_scan: string;
}

/** Scan (manual = false): hanya anggota aktif, sekali per kegiatan. Koreksi (manual = true): semua anggota, memperbarui yang ada. */
export const catatAbsensi = (
  kegiatanId: string,
  nim: string,
  status: AbsensiRecord["status"],
  opsi?: { manual?: boolean; catatan?: string }
) =>
  panggil<BarisPresensi>("absensi_catat", {
    p_kegiatan: kegiatanId,
    p_nim: nim,
    p_status: status,
    p_manual: opsi?.manual ?? false,
    p_catatan: opsi?.catatan ?? null,
  });

export const hapusLogAbsensi = (kegiatanId: string, nim: string) => panggil("absensi_hapus_log", { p_kegiatan: kegiatanId, p_nim: nim });
export const resetKegiatan = (kegiatanId: string) => panggil("absensi_reset_kegiatan", { p_kegiatan: kegiatanId });
