import { supabase } from "@/lib/supabase/client";
import { hariIniWIB, slugUnik } from "@/lib/utils/informasi";
import { kompresFotoProfil, validasiFoto } from "@/lib/utils/profil-saya";
import type { BarisInformasi, Informasi } from "@/lib/types/informasi";

// Tanpa data cadangan lokal: info lama atau contoh tidak boleh tampil seolah-olah masih berlaku.
const TABEL = "informasi";
const BUCKET = "foto-berita";
const DITOLAK = "Tidak ada data yang berubah. Periksa hak akses Anda lalu muat ulang halaman.";

function galat(aksi: string, error: { code?: string; message: string }): Error {
  if (error.code === "23505") return new Error("Judul ini baru saja dipakai. Coba simpan lagi.");
  if (error.code === "PGRST116") return new Error(DITOLAK);
  // supabase-js memberi kode kosong bila permintaannya tidak dijawab
  if (error.code === "") return new Error(`${aksi}. Periksa koneksi internet, lalu coba lagi.`);
  return new Error(`${aksi}: ${error.message}`);
}

export async function getInformasiTerbit(): Promise<Informasi[]> {
  // Disaring di sini juga: RLS mengizinkan pengurus yang sedang login membaca draf
  const { data, error } = await supabase.from(TABEL).select("*").eq("terbit", true);
  if (error) throw galat("Gagal memuat info", error);
  return data as Informasi[];
}

/** null hanya bila info memang tidak ada atau belum terbit; gangguan database dilempar. */
export async function getInformasiBySlug(slug: string): Promise<Informasi | null> {
  const { data, error } = await supabase.from(TABEL).select("*").eq("terbit", true).eq("slug", slug).maybeSingle();
  if (error) throw galat("Gagal memuat info", error);
  return data as Informasi | null;
}

export async function getSemuaInformasi(): Promise<Informasi[]> {
  const { data, error } = await supabase.from(TABEL).select("*").order("created_at", { ascending: false });
  if (error) throw galat("Gagal memuat info", error);
  return data as Informasi[];
}

export function urlPoster(path: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function buangPoster(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).remove([path]);
  if (!error && data?.length) return null;
  return `Berkas poster ${path} belum terhapus. Hapus manual di Storage Supabase.`;
}

async function unggahPoster(file: File): Promise<string> {
  const pesan = validasiFoto(file);
  if (pesan) throw new Error(pesan);
  const path = `informasi/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, await kompresFotoProfil(file, 1350), { contentType: "image/jpeg", cacheControl: "3600" });
  if (error) throw new Error(`Gagal mengunggah poster: ${error.message}`);
  return path;
}

async function slugBaru(judul: string): Promise<string> {
  const dasar = slugUnik(judul, []);
  const { data, error } = await supabase.from(TABEL).select("slug").like("slug", `${dasar}%`);
  if (error) throw galat("Gagal menyimpan", error);
  return slugUnik(judul, data.map((b) => b.slug as string));
}

/** Baris yang sudah tersimpan oleh percobaan sebelumnya, walau jawabannya tidak pernah sampai ke browser. */
async function barisTerkirim(id: string): Promise<Informasi | undefined> {
  const { data, error } = await supabase.from(TABEL).select("*").eq("id", id).maybeSingle();
  if (error) throw galat("Gagal menyimpan", error);
  return (data as Informasi | null) ?? undefined;
}

/**
 * Poster diunggah lebih dulu, jadi info tidak pernah terbit tanpa poster yang sudah dipilih.
 * `idBaru` tetap sama selama formulirnya terbuka, jadi menyimpan ulang tidak membuat info ganda.
 */
export async function simpanInformasi(
  isi: BarisInformasi,
  opsi: { terbit: boolean; lama?: Informasi; poster?: File | null; idBaru?: string }
): Promise<{ data: Informasi; peringatan: string | null }> {
  const { terbit, poster, idBaru } = opsi;
  const lama = opsi.lama ?? (idBaru ? await barisTerkirim(idBaru) : undefined);
  // slug hanya dibuat sekali, supaya tautan yang sudah dibagikan tetap hidup
  const slug = lama ? null : await slugBaru(isi.judul);
  const posterBaru = poster ? await unggahPoster(poster) : null;
  const baris = { ...isi, terbit, dicek_pada: hariIniWIB(), ...(posterBaru ? { poster_path: posterBaru } : {}) };

  const kueri = lama ? supabase.from(TABEL).update(baris).eq("id", lama.id) : supabase.from(TABEL).insert({ ...baris, slug, ...(idBaru ? { id: idBaru } : {}) });
  const { data, error, status } = await kueri.select().single();
  if (error) {
    // Browser bisa mengirim ulang POST sendiri: 409 sementara id ini sudah ada berarti kiriman pertama tersimpan
    const tersimpan = !lama && idBaru && status === 409 ? await barisTerkirim(idBaru) : undefined;
    if (tersimpan) return { data: tersimpan, peringatan: null };
    // Hanya 4xx yang memastikan baris tidak tersimpan. Bila koneksi putus, poster ini mungkin sudah dipakai.
    if (posterBaru && status >= 400 && status < 500) await buangPoster(posterBaru);
    throw galat("Gagal menyimpan", error);
  }
  return {
    data: data as Informasi,
    peringatan: posterBaru && lama?.poster_path ? await buangPoster(lama.poster_path) : null,
  };
}

/** Mengembalikan peringatan bila hanya posternya yang tertinggal. */
export async function hapusInformasi(item: Informasi): Promise<string | null> {
  // poster_path diambil dari database: daftar di layar bisa basi
  const { data, error } = await supabase.from(TABEL).delete().eq("id", item.id).select("id, poster_path");
  if (error) throw galat("Gagal menghapus", error);
  if (!data.length) throw new Error(DITOLAK);
  return data[0].poster_path ? buangPoster(data[0].poster_path) : null;
}
