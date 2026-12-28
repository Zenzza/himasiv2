import { supabase } from "@/lib/supabase/client";
import type { IsianPeriode, PendaftarOprec, PenilaianOprec, PeriodeOprec } from "@/lib/types/oprec";

const DITOLAK = "Tidak ada data yang berubah. Periksa hak akses Anda lalu muat ulang halaman.";

function galat(aksi: string, error: { code?: string; message: string }): Error {
  // P0001: penolakan yang ditulis sendiri di 20270105_oprec.sql
  if (error.code === "P0001") return new Error(error.message);
  if (error.code === "") return new Error(`${aksi}. Periksa koneksi internet, lalu coba lagi.`);
  if (error.code === "42501" || error.code?.startsWith("PGRST3")) return new Error(`${aksi}. Sesi Anda berakhir atau akun ini tidak berhak. Masuk lagi.`);
  if (error.code === "23505") return new Error(`${aksi}. Nama periode ini sudah dipakai.`);
  // Pesan 23514 bisa memuat isi baris pendaftar, jadi hanya kodenya yang ditampilkan
  return new Error(`${aksi} (kode ${error.code}). Muat ulang, lalu coba lagi.`);
}

export async function getPeriodeOprec(): Promise<PeriodeOprec[]> {
  const { data, error } = await supabase.from("oprec_periode").select("*").order("buka", { ascending: false });
  if (error) throw galat("Gagal memuat periode", error);
  return data as PeriodeOprec[];
}

/** Tanpa id: periode baru. Dengan id: hanya kolom yang diberikan yang berubah. */
export async function simpanPeriode(id: string | null, isian: Partial<IsianPeriode>): Promise<void> {
  const tabel = supabase.from("oprec_periode");
  const { data, error } = await (id ? tabel.update(isian).eq("id", id) : tabel.insert(isian)).select("id");
  if (error) throw galat("Gagal menyimpan periode", error);
  if (!data.length) throw new Error(DITOLAK);
}

export async function getPendaftar(periodeId: string): Promise<PendaftarOprec[]> {
  const { data, error, count } = await supabase
    .from("oprec_pendaftar")
    .select("*", { count: "exact" })
    .eq("periode_id", periodeId)
    .order("dikirim_pada")
    .order("id");
  if (error) throw galat("Gagal memuat pendaftar", error);
  // shortcut: satu permintaan paling banyak 1000 baris, ambil per halaman bila pendaftar mendekati itu
  if (count !== null && data.length < count) throw new Error(`Hanya ${data.length} dari ${count} pendaftar yang termuat. Muat ulang.`);
  return data as PendaftarOprec[];
}

export async function nilaiPendaftar(id: string, perubahan: Partial<PenilaianOprec>): Promise<void> {
  const { data, error } = await supabase.from("oprec_pendaftar").update(perubahan).eq("id", id).select("id");
  if (error) throw galat("Gagal menyimpan penilaian", error);
  if (!data.length) throw new Error(DITOLAK);
}

/** Mengembalikan jumlah profil baru untuk yang diterima. Aman diulang. */
export async function umumkan(periodeId: string, tahap: "berkas" | "akhir"): Promise<number> {
  const { data, error } = await supabase.rpc("oprec_umumkan", { p_periode: periodeId, p_tahap: tahap });
  if (error) throw galat("Gagal mengumumkan hasil", error);
  return data as number;
}
