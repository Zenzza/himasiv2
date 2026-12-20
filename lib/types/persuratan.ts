/**
 * Kontrak Tipe Data & Data Awal Modul Persuratan HIMASI ISB Atma Luhur
 * Sesuai Spesifikasi Teknis: docs/superpowers/specs/2026-11-06-persuratan-design.md
 */

export type JenisSurat = "keluar" | "masuk";

export type KodeJenisSurat =
  | "SU"
  | "SPp"
  | "SPm"
  | "SM"
  | "MoU"
  | "SK"
  | "SKt"
  | "SPb"
  | "ST"
  | "LAIN";

/** Kode sebelum penggantian; surat lama di database masih memakainya. Penulisan huruf besar-kecil kode baru harus dijaga. */
export const KODE_SURAT_LAMA: Record<string, KodeJenisSurat> = {
  UND: "SU",
  PRM: "SPp",
  PDN: "SPm",
  DSP: "SM",
  PKS: "MoU",
  KPT: "SK",
  KTR: "SKt",
  PBM: "SPb",
};

export function kodeSuratBaru(kode?: string | null): KodeJenisSurat {
  const k = (kode || "").trim();
  return KODE_SURAT_LAMA[k.toUpperCase()] ?? ((k || "SU") as KodeJenisSurat);
}

export type StatusSuratKeluar = "draft" | "menunggu_ttd" | "terkirim";

export type StatusSuratMasuk = "belum_disposisi" | "didisposisi" | "selesai";

export type StatusSurat = StatusSuratKeluar | StatusSuratMasuk | "arsip";

export interface PenandatanganSurat {
  nama: string;
  jabatan: string;
  nim?: string;
  tanda_tangan_url?: string;
}

/**
 * Metadata kop surat terstruktur untuk persiapan Fase 2 (Kop Surat Builder & Generator PDF)
 */
export interface KontenKopSurat {
  nomor_lampiran?: string;
  perihal_detail?: string;
  tujuan_nama?: string;
  tujuan_jabatan?: string;
  tujuan_instansi?: string;
  tujuan_kota?: string;
  salam_pembuka?: string;
  isi_paragraf?: string[];
  waktu_acara?: string;
  tempat_acara?: string;
  salam_penutup?: string;
  penandatangan?: PenandatanganSurat[];
  tembusan?: string[];
}

export interface SuratArsipItem {
  id: string;
  kabinet_id: string; // kabinet pemilik surat
  jenis_surat: JenisSurat;
  kode_jenis: KodeJenisSurat | (string & {});
  nomor_urut: number | null; // NULL jika masih 'draft' atau surat masuk
  nomor_surat: string; // Format HIMASI untuk surat keluar, atau nomor asal untuk surat masuk, atau '—' jika draft
  perihal: string;
  kategori_label: string; // Misal: "Undangan", "Peminjaman Ruang", dll.
  tujuan_pengirim: string; // Pihak tujuan (surat keluar) atau asal pengirim (surat masuk)
  tanggal_surat: string; // Format YYYY-MM-DD
  tanggal_diterima?: string | null; // Khusus surat masuk (YYYY-MM-DD)
  status: StatusSurat | (string & {});
  file_url?: string | null;
  file_name?: string | null;
  file_size?: string | null;
  catatan_disposisi?: string | null;
  konten_kop?: KontenKopSurat | Record<string, unknown>;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface KlasifikasiJenisSurat {
  kode: KodeJenisSurat;
  label: string;
  deskripsi: string;
}

export const KODE_JENIS_SURAT_MAP: Record<KodeJenisSurat, { label: string; deskripsi: string }> = {
  SU: {
    label: "Undangan",
    deskripsi: "Undangan Rapat Pleno, Musyawarah Besar",
  },
  SPp: {
    label: "Peminjaman Ruang",
    deskripsi: "Peminjaman Aula Kampus, Lab Komputer, Sarpras",
  },
  SPm: {
    label: "Permohonan Dana",
    deskripsi: "Pengajuan Dana Delegasi Lomba, Bantuan Ormawa",
  },
  SM: {
    label: "Dispensasi",
    deskripsi: "Permohonan izin perkuliahan panitia & delegasi lomba",
  },
  MoU: {
    label: "Kerjasama / Kemitraan",
    deskripsi: "MoU/MoA dengan instansi luar, sponsor acara",
  },
  SK: {
    label: "Keputusan (SK)",
    deskripsi: "Surat Keputusan Kepanitiaan, Reshuffle Pengurus",
  },
  SKt: {
    label: "Keterangan",
    deskripsi: "Surat Keterangan Aktif Organisasi bagi Pengurus",
  },
  SPb: {
    label: "Pemberitahuan",
    deskripsi: "Pemberitahuan Izin Kegiatan ke Prodi/Rektorat",
  },
  ST: {
    label: "Surat Tugas",
    deskripsi: "Penugasan pengurus atau delegasi untuk kegiatan",
  },
  LAIN: {
    label: "Lainnya",
    deskripsi: "Keperluan persuratan umum lainnya",
  },
};

export const DAFTAR_KLASIFIKASI_SURAT: KlasifikasiJenisSurat[] = (
  Object.keys(KODE_JENIS_SURAT_MAP) as KodeJenisSurat[]
).map((kode) => ({
  kode,
  label: KODE_JENIS_SURAT_MAP[kode].label,
  deskripsi: KODE_JENIS_SURAT_MAP[kode].deskripsi,
}));

export const KLASIFIKASI_SURAT_LIST = DAFTAR_KLASIFIKASI_SURAT;
