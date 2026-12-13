import { supabase } from "@/lib/supabase/client";
import { filterCari, validasiGambar } from "@/lib/utils/cek-sertifikat";
import type { BarisSertifikat, Sertifikat } from "@/lib/types/sertifikat";

// Tanpa data cadangan lokal: database satu-satunya sumber kebenaran keaslian sertifikat.
const TABEL = "sertifikat";
const BUCKET = "sertifikat";
const DITOLAK = "Tidak ada data yang berubah. Periksa hak akses Anda lalu muat ulang halaman.";
const EKSTENSI: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function galat(aksi: string, error: { code?: string; message: string }): Error {
  if (error.code === "23505") return new Error("Nomor sertifikat sudah terdaftar.");
  if (error.code === "PGRST116") return new Error(DITOLAK);
  return new Error(`${aksi}: ${error.message}`);
}

export async function daftarSertifikat({ cari, tanpaGambar }: { cari: string; tanpaGambar: boolean }): Promise<Sertifikat[]> {
  let kueri = supabase.from(TABEL).select("*").order("created_at", { ascending: false }).limit(100);
  const filter = filterCari(cari);
  if (filter) kueri = kueri.or(filter);
  if (tanpaGambar) kueri = kueri.is("gambar_path", null);
  const { data, error } = await kueri;
  if (error) throw galat("Gagal memuat sertifikat", error);
  return (data ?? []) as Sertifikat[];
}

export async function simpanSertifikat(isi: BarisSertifikat, id?: string): Promise<Sertifikat> {
  const kueri = id ? supabase.from(TABEL).update(isi).eq("id", id) : supabase.from(TABEL).insert(isi);
  const { data, error } = await kueri.select().single();
  if (error) throw galat("Gagal menyimpan", error);
  return data as Sertifikat;
}

export async function imporSertifikat(baris: BarisSertifikat[]): Promise<{ tersimpan: number; dilewati: number }> {
  let tersimpan = 0;
  for (let i = 0; i < baris.length; i += 500) {
    // nomor yang sudah ada dilewati, jadi impor yang terputus aman diulang
    const { data, error } = await supabase
      .from(TABEL)
      .upsert(baris.slice(i, i + 500), { onConflict: "nomor_kunci", ignoreDuplicates: true })
      .select("id");
    if (error) throw galat(`Impor berhenti setelah ${tersimpan} data tersimpan`, error);
    tersimpan += data?.length ?? 0;
  }
  return { tersimpan, dilewati: baris.length - tersimpan };
}

/** Alamat gambar bersifat publik, jadi file yang gagal terhapus harus diketahui admin. */
async function buangBerkas(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).remove([path]);
  if (!error && data?.length) return null;
  return `File gambar ${path} belum terhapus. Hapus manual di Storage Supabase.`;
}

/** Mengembalikan peringatan bila gambar lama tertinggal di storage. */
export async function gantiGambar(item: Sertifikat, file: File): Promise<string | null> {
  const pesan = validasiGambar(file);
  if (pesan) throw new Error(pesan);

  // nama acak: alamat gambar tidak bisa ditebak dari nomor sertifikat
  const path = `${crypto.randomUUID()}.${EKSTENSI[file.type]}`;
  const berkas = supabase.storage.from(BUCKET);
  const unggah = await berkas.upload(path, file, { contentType: file.type, cacheControl: "3600" });
  if (unggah.error) throw new Error(`Gagal mengunggah gambar: ${unggah.error.message}`);

  const { data, error } = await supabase.from(TABEL).update({ gambar_path: path }).eq("id", item.id).select().single();
  if (error || !data) {
    await berkas.remove([path]);
    throw error ? galat("Gagal menyimpan gambar", error) : new Error(DITOLAK);
  }
  return item.gambar_path ? buangBerkas(item.gambar_path) : null;
}

/** Melempar bila barisnya tidak terhapus; mengembalikan peringatan bila hanya gambarnya yang tertinggal. */
export async function hapusSertifikat(item: Sertifikat): Promise<string | null> {
  // gambar_path diambil dari database: daftar di layar bisa basi
  const { data, error } = await supabase.from(TABEL).delete().eq("id", item.id).select("id, gambar_path");
  if (error) throw galat("Gagal menghapus", error);
  if (!data?.length) throw new Error(DITOLAK);
  return data[0].gambar_path ? buangBerkas(data[0].gambar_path) : null;
}

export function urlGambar(path: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
