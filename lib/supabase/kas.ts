import { supabase } from "./client";
import type {
  AnggotaKas,
  BarisImpor,
  BarisTransaksi,
  JenisKas,
  KasIuran,
  KasPengaturan,
  KasTransaksi,
  MetodeKas,
} from "../utils/kas";
import type { Kabinet } from "../types/kabinet";

export const SQL_BELUM_ADA =
  "SQL Kas belum diterapkan. Jalankan supabase/migrations/20261215_kas.sql di SQL Editor Supabase, lalu muat ulang.";
const BUCKET = "kas-bukti";
const EKSTENSI: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

type Galat = { code?: string; message: string };

// Migrasi belum dijalankan: jangan tampil seperti data kosong
const belumAda = (e: Galat) => ["42P01", "42883", "42703", "PGRST202", "PGRST205"].includes(e.code ?? "");
const jadiGalat = (e: Galat) => new Error(belumAda(e) ? SQL_BELUM_ADA : e.message);

/** PostgREST memotong di 1000 baris; saldo butuh semua. */
async function semua<T>(ambil: (dari: number, sampai: number) => PromiseLike<{ data: unknown; error: Galat | null }>): Promise<T[]> {
  const hasil: T[] = [];
  for (let dari = 0; ; dari += 1000) {
    const { data, error } = await ambil(dari, dari + 999);
    if (error) throw jadiGalat(error);
    const baris = (data ?? []) as T[];
    hasil.push(...baris);
    if (baris.length < 1000) return hasil;
  }
}

export interface DataKas {
  transaksi: KasTransaksi[];
  iuran: KasIuran[];
  pengaturan: KasPengaturan | null;
  anggota: AnggotaKas[];
}

export async function ambilKas(kabinet: Kabinet): Promise<DataKas> {
  // Tanpa hak, RLS menjawab 0 baris: tampak seperti kas kosong
  const hak = await supabase.rpc("can_access_tab", { tab: "kas" });
  if (hak.error) throw jadiGalat(hak.error);
  if (hak.data === false) {
    throw new Error(`Database belum memberi hak Kas ke akun ini. ${SQL_BELUM_ADA} Jalankan lagi setelah 20261203 atau 20261214 diulang.`);
  }

  const [transaksi, iuran, pengaturan, anggota] = await Promise.all([
    semua<KasTransaksi>((d, s) =>
      supabase.from("kas_transaksi").select("*").eq("kabinet_id", kabinet.id).order("tanggal", { ascending: false }).order("nomor", { ascending: false }).range(d, s)
    ),
    semua<KasIuran>((d, s) => supabase.from("kas_iuran").select("*").eq("kabinet_id", kabinet.id).order("periode").order("id").range(d, s)),
    supabase.from("kas_pengaturan").select("*").eq("kabinet_id", kabinet.id).maybeSingle(),
    supabase.from("anggota_kabinet").select("id, nim, nama, divisi, jabatan, created_at, is_active, status, mulai_iuran, nonaktif_pada").eq("kabinet_id", kabinet.id).order("nama"),
  ]);
  if (pengaturan.error) throw jadiGalat(pengaturan.error);
  if (anggota.error) throw jadiGalat(anggota.error);

  return {
    transaksi,
    iuran: iuran.map((i) => ({ ...i, periode: i.periode.slice(0, 7) })),
    pengaturan: pengaturan.data
      ? { nominal_iuran: pengaturan.data.nominal_iuran, mulai_periode: String(pengaturan.data.mulai_periode).slice(0, 7), dibuat_pada: String(pengaturan.data.dibuat_pada), bulan_libur: (pengaturan.data.bulan_libur ?? []) as number[] }
      : null,
    // demisioner tetap ikut: mereka masih wajib melunasi iuran
    anggota: (anggota.data ?? [])
      .filter((a) => String(a.divisi ?? "").trim().toUpperCase() !== "PEMBINA")
      .map((a) => ({
        ...a,
        is_active: a.is_active !== false,
        keanggotaan: a.status === "baru" ? "baru" : "lama",
        mulai_iuran: a.mulai_iuran ? String(a.mulai_iuran).slice(0, 7) : null,
        nonaktif_pada: a.nonaktif_pada ?? null,
      })) as AnggotaKas[],
  };
}

async function panggil<T = unknown>(nama: string, isian: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(nama, isian);
  if (error) throw jadiGalat(error);
  return data as T;
}

export interface IsianTransaksi {
  jenis: JenisKas;
  tanggal: string;
  kategori: string;
  uraian: string;
  jumlah: number;
  metode: MetodeKas;
  pihak: string;
  buktiPath: string | null;
}

export const catatKas = (kabinetId: string, x: IsianTransaksi) =>
  panggil<KasTransaksi>("kas_catat", {
    p_kabinet: kabinetId,
    p_jenis: x.jenis,
    p_tanggal: x.tanggal,
    p_kategori: x.kategori,
    p_uraian: x.uraian,
    p_jumlah: x.jumlah,
    p_metode: x.metode,
    p_pihak: x.pihak || null,
    p_bukti_path: x.buktiPath,
  });

export const bayarIuran = (kabinetId: string, pengurusId: string, periode: string[], tanggal: string, metode: MetodeKas, buktiPath: string | null) =>
  panggil<KasTransaksi>("kas_bayar_iuran", {
    p_kabinet: kabinetId,
    p_pengurus_id: pengurusId,
    p_periode: periode.map((b) => `${b}-01`),
    p_tanggal: tanggal,
    p_metode: metode,
    p_bukti_path: buktiPath,
  });

export const batalkanKas = (id: string, alasan: string) => panggil("kas_batalkan", { p_id: id, p_alasan: alasan });
export const batalkanRiwayat = (id: string, alasan: string) => panggil("kas_batalkan_riwayat", { p_iuran_id: id, p_alasan: alasan });
export async function aturIuran(kabinetId: string, nominal: number, mulai: string, libur: number[], liburLama: number[]) {
  await panggil("kas_atur_iuran", { p_kabinet: kabinetId, p_nominal: nominal, p_mulai: `${mulai}-01` });
  // Hanya bila berubah, agar tetap bisa disimpan sebelum 20261216
  if (libur.join() === liburLama.join()) return;
  const { error } = await supabase.rpc("kas_atur_libur", { p_kabinet: kabinetId, p_libur: libur });
  if (error) {
    if (belumAda(error)) {
      throw new Error("Nominal tersimpan, bulan libur belum. Jalankan supabase/migrations/20261216_kas_impor.sql, lalu simpan lagi.");
    }
    throw new Error(error.message);
  }
}

export const imporRiwayat = (kabinetId: string, baris: BarisImpor[]) =>
  panggil<{ tersimpan: number; dilewati: number }>("kas_impor_riwayat", {
    p_kabinet: kabinetId,
    p_baris: baris.map((b) => ({ nim: b.nim, periode: `${b.periode}-01`, jumlah: b.jumlah })),
  });

export async function imporTransaksi(kabinetId: string, baris: BarisTransaksi[]): Promise<{ tersimpan: number; dilewati: number }> {
  const { data, error } = await supabase.rpc("kas_impor_transaksi", { p_kabinet: kabinetId, p_baris: baris });
  if (error) {
    if (belumAda(error)) {
      throw new Error("Jalankan supabase/migrations/20261216_kas_impor.sql di SQL Editor Supabase, lalu coba lagi.");
    }
    throw new Error(error.message);
  }
  return data as { tersimpan: number; dilewati: number };
}

export type IuranSaya =
  | { status: "belum_tertaut" | "tidak_ditagih" | "belum_diatur" }
  | { status: "belum_mulai"; mulai: string }
  | { status: "ok"; nominal: number; mulai: string; akhir?: string | null; lunas: string[]; libur?: number[] };

export type IuranKabinet = IuranSaya & { kabinetId: string | null; kabinetNama: string | null };

/** Satu entri per kabinet yang diikuti akun; null bila migrasi belum diterapkan. */
export async function ambilIuranSaya(): Promise<IuranKabinet[] | null> {
  const { data, error } = await supabase.rpc("kas_iuran_saya_semua");
  if (error) {
    if (belumAda(error)) return null;
    throw new Error(error.message);
  }
  return ((data ?? []) as Array<IuranSaya & { kabinet_id?: string | null; kabinet_nama?: string | null }>).map(({ kabinet_id, kabinet_nama, ...sisa }) => ({
    ...(sisa as IuranSaya),
    kabinetId: kabinet_id ?? null,
    kabinetNama: kabinet_nama ?? null,
  }));
}

export async function unggahBukti(kabinetKode: string, file: File): Promise<string> {
  const ekstensi = EKSTENSI[file.type];
  if (!ekstensi) throw new Error("Bukti harus JPG, PNG, WEBP, atau PDF.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran bukti maksimal 5 MB.");
  const path = `${kabinetKode}/${new Date().getFullYear()}/${crypto.randomUUID()}.${ekstensi}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error(`Gagal mengunggah bukti: ${error.message}`);
  return path;
}

export async function urlBukti(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60);
  if (error || !data) throw new Error("Bukti tidak bisa dibuka.");
  return data.signedUrl;
}
