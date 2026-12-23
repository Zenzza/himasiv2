/**
 * Lapisan data Tata Persuratan HIMASI. Surat milik satu kabinet; nomor surat keluar dan semua penulisan
 * dikerjakan fungsi database (surat_buat, surat_ubah, surat_hapus, surat_nomor_berikut), bukan klien.
 * Galat database dilempar apa adanya supaya tampil di layar; tidak ada cadangan lokal.
 * Rancangan: docs/superpowers/specs/2026-12-20-persuratan-per-kabinet-design.md
 */

import { supabase } from "@/lib/supabase/client";
import {
  type SuratArsipItem,
  type JenisSurat,
  type StatusSurat,
  KODE_JENIS_SURAT_MAP,
  kodeSuratBaru,
} from "@/lib/types/persuratan";
import { adalahDocx, isiNomorDocx } from "@/lib/utils/nomor-docx";

/**
 * Mengubah ukuran byte menjadi format terukur (KB/MB)
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// Kunci yang boleh dikirim ke fungsi database. nomor_urut tidak ada di sini: nomor surat keluar hanya diisi
// database (nomor_surat hanya dipakai untuk surat masuk, diabaikan untuk surat keluar).
const KUNCI_SURAT = [
  "kode_jenis",
  "nomor_surat",
  "perihal",
  "kategori_label",
  "tujuan_pengirim",
  "tanggal_surat",
  "tanggal_diterima",
  "status",
  "file_url",
  "file_name",
  "file_size",
  "catatan_disposisi",
  "konten_kop",
] as const;

function dataSurat(sumber: Partial<SuratArsipItem>): Record<string, unknown> {
  const hasil: Record<string, unknown> = {};
  for (const kunci of KUNCI_SURAT) {
    if (sumber[kunci] !== undefined) hasil[kunci] = sumber[kunci];
  }
  return hasil;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function dariBaris(row: any): SuratArsipItem {
  return {
    id: String(row.id),
    kabinet_id: String(row.kabinet_id),
    jenis_surat: (row.jenis_surat as JenisSurat) || "keluar",
    kode_jenis: kodeSuratBaru(row.kode_jenis),
    nomor_urut: row.nomor_urut !== null && row.nomor_urut !== undefined ? Number(row.nomor_urut) : null,
    nomor_surat: row.nomor_surat || "—",
    perihal: row.perihal || "",
    kategori_label: row.kategori_label || "Undangan",
    tujuan_pengirim: row.tujuan_pengirim || "",
    tanggal_surat: row.tanggal_surat || new Date().toISOString().slice(0, 10),
    tanggal_diterima: row.tanggal_diterima || null,
    status: (row.status as StatusSurat) || "draft",
    file_url: row.file_url || null,
    file_name: row.file_name || null,
    file_size: row.file_size || null,
    catatan_disposisi: row.catatan_disposisi || null,
    konten_kop: row.konten_kop || {},
    created_by: row.created_by || null,
    created_at: row.created_at || new Date().toISOString(),
    updated_at: row.updated_at || new Date().toISOString(),
  };
}

/**
 * 1. Mengambil arsip surat satu kabinet
 */
export async function getDaftarSurat(kabinetId: string): Promise<SuratArsipItem[]> {
  const { data, error } = await supabase
    .from("surat_arsip")
    .select("*")
    .eq("kabinet_id", kabinetId)
    .order("tanggal_surat", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(dariBaris);
}

/**
 * 2. Pratinjau nomor surat keluar berikutnya di kabinet itu pada tahun surat. Nomor resmi diberikan database
 * saat surat dibuat atau naik status, dan nomor yang kembali ke draf dipakai lagi tanpa celah.
 */
export async function getNextNomorUrut(
  kabinetId: string,
  kodeJenis: string,
  tanggal: string = new Date().toISOString().slice(0, 10)
): Promise<{ nomor_urut: number; nomor_surat: string }> {
  const { data, error } = await supabase.rpc("surat_nomor_berikut", {
    p_kabinet: kabinetId,
    p_kode: kodeSuratBaru(kodeJenis),
    p_tanggal: (tanggal || new Date().toISOString()).slice(0, 10),
  });
  if (error) throw new Error(error.message);
  return { nomor_urut: Number(data.nomor_urut), nomor_surat: String(data.nomor_surat) };
}

/**
 * 3. Membuat surat baru (draf, bernomor, atau surat masuk) di satu kabinet
 */
export async function createSurat(
  kabinetId: string,
  item: Partial<SuratArsipItem>
): Promise<SuratArsipItem> {
  const jenis: JenisSurat = item.jenis_surat === "masuk" ? "masuk" : "keluar";
  const kodeJenis = kodeSuratBaru(item.kode_jenis);
  const tanggal = item.tanggal_surat || new Date().toISOString().slice(0, 10);
  const data = {
    ...dataSurat(item),
    ...(item.id ? { id: item.id } : {}),
    jenis_surat: jenis,
    kode_jenis: kodeJenis,
    kategori_label: item.kategori_label || KODE_JENIS_SURAT_MAP[kodeJenis]?.label || "Lainnya",
    tanggal_surat: tanggal,
    tanggal_diterima: jenis === "masuk" ? item.tanggal_diterima || tanggal : null,
  };
  const { data: baris, error } = await supabase.rpc("surat_buat", { p_kabinet: kabinetId, p_data: data });
  if (error) throw new Error(error.message);
  return dariBaris(baris);
}

/**
 * 4. Memperbarui surat. Status draf melepas nomor, naik ke menunggu_ttd atau terkirim memberi nomor (di database).
 */
export async function updateSurat(
  id: string,
  updates: Partial<SuratArsipItem>
): Promise<SuratArsipItem> {
  const { data, error } = await supabase.rpc("surat_ubah", { p_id: id, p_data: dataSurat(updates) });
  if (error) throw new Error(error.message);
  return dariBaris(data);
}

/**
 * 5. Mengubah status surat
 */
export async function updateStatusSurat(
  id: string,
  status: string,
  catatanDisposisi?: string
): Promise<SuratArsipItem> {
  const updates: Partial<SuratArsipItem> = { status: status as StatusSurat };
  if (catatanDisposisi !== undefined) updates.catatan_disposisi = catatanDisposisi;

  if (status === "menunggu_ttd" || status === "terkirim") {
    // kode lama (UND, PRM) dipetakan ke kode baru, seperti saat daftar dibaca, sebelum nomor dibentuk
    const { data, error } = await supabase.from("surat_arsip").select("kode_jenis").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) updates.kode_jenis = kodeSuratBaru(data.kode_jenis);
  }
  return updateSurat(id, updates);
}

/**
 * 6. Mengembalikan surat keluar ke draf; nomornya dilepas dan dipakai lagi oleh surat berikutnya.
 */
export async function revertSuratToDraft(id: string): Promise<SuratArsipItem> {
  return updateSurat(id, { status: "draft" });
}

/**
 * 7. Menghapus surat
 */
export async function deleteSurat(id: string): Promise<void> {
  const { error } = await supabase.rpc("surat_hapus", { p_id: id });
  if (error) throw new Error(error.message);
}

/**
 * 8. Mengunggah berkas surat ke bucket privat surat-arsip di folder kabinet (<kode>/...).
 */
export async function uploadBerkasSurat(
  file: File,
  kodeKabinet: string
): Promise<{ url: string; fileName: string; fileSize?: string }> {
  const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const filePath = `${kodeKabinet}/surat_${Date.now()}_${cleanName}`;
  const formattedSize = formatFileSize(file.size);
  const opsi = { contentType: file.type || "application/pdf", cacheControl: "3600" };

  // Surat disimpan di bucket privat; dibuka lewat signed URL
  const privat = await supabase.storage.from("surat-arsip").upload(filePath, file, opsi);
  if (!privat.error) {
    return { url: `storage://surat-arsip/${filePath}`, fileName: file.name, fileSize: formattedSize };
  }

  // Bucket publik lama hanya dipakai selama bucket privat belum dibuat (20261211).
  // Galat lain (tidak berhak, jaringan) dilempar, tidak membuat surat jatuh ke bucket publik.
  if (!/bucket not found/i.test(privat.error.message)) {
    throw new Error(privat.error.message);
  }
  for (const bucket of ["dokumen_organisasi", "dokumen-organisasi"]) {
    const { data, error } = await supabase.storage.from(bucket).upload(filePath, file, { ...opsi, upsert: true });
    if (error || !data) continue;
    const { data: publik } = supabase.storage.from(bucket).getPublicUrl(filePath);
    if (publik?.publicUrl) return { url: publik.publicUrl, fileName: file.name, fileSize: formattedSize };
  }
  throw new Error("Berkas surat tidak dapat diunggah. Bucket penyimpanan surat belum tersedia.");
}

const BUCKET_PRIVAT = "storage://surat-arsip/";

/**
 * 9. Mengambil berkas surat untuk dilihat atau diunduh. Yang tersimpan adalah berkas asli tanpa nomor; nomor yang
 * sedang tercatat di arsip diisikan di sini, jadi nomor di berkas tidak bisa berbeda dari arsip.
 */
export async function siapkanBerkasSurat(
  surat: Pick<SuratArsipItem, "jenis_surat" | "nomor_urut" | "nomor_surat" | "file_url" | "file_name">
): Promise<Blob> {
  if (!surat.file_url) throw new Error("Surat ini belum punya berkas.");
  let berkas: Blob;
  if (surat.file_url.startsWith(BUCKET_PRIVAT)) {
    const { data, error } = await supabase.storage.from("surat-arsip").download(surat.file_url.slice(BUCKET_PRIVAT.length));
    if (error) throw new Error(`Berkas tidak bisa diambil. ${error.message}`);
    berkas = data;
  } else {
    const respons = await fetch(surat.file_url);
    if (!respons.ok) throw new Error(`Berkas tidak bisa diambil (${respons.status}).`);
    berkas = await respons.blob();
  }

  if (surat.jenis_surat === "keluar" && surat.nomor_urut !== null && adalahDocx(surat.file_name)) {
    return isiNomorDocx(await berkas.arrayBuffer(), surat.nomor_surat);
  }
  return berkas;
}
