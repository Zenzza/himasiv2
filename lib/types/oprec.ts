export type DivisiOprec = "MEDKOMINFO" | "HUMAS" | "BISNIS KREATIF";

/** Semua tanggal YYYY-MM-DD menurut WIB. */
export interface JadwalPeriode {
  buka: string;
  tutup: string;
  berkas_mulai: string;
  berkas_selesai: string;
  wawancara_mulai: string;
  wawancara_selesai: string;
  pengumuman_mulai: string;
  pengumuman_selesai: string;
}

export interface PeriodeInfo extends JadwalPeriode {
  id: string;
  nama: string;
  angkatan: number[];
  lama_wawancara: number;
  kontak_panitia: string | null;
}

export interface InfoOprec {
  periode: PeriodeInfo | null;
  /** Tanggal WIB menurut database, bukan jam perangkat. */
  hari_ini: string;
  sekarang: string;
  /** Masa pendaftaran, dan hasil berkas belum diumumkan. */
  menerima: boolean;
}

export interface PendaftaranSaya {
  nomor: string;
  nama: string;
  nim: string;
  angkatan: number;
  wa: string;
  divisi_utama: DivisiOprec;
  divisi_cadangan: DivisiOprec | null;
  alasan: string;
  portofolio: string | null;
  dikirim_pada: string;
  diubah_pada: string;
  /** Hasil dan jadwal kosong sampai diumumkan. */
  hasil_berkas: "lolos" | "tidak" | null;
  wawancara_pada: string | null;
  wawancara_tempat: string | null;
  hasil_akhir: "diterima" | "tidak" | null;
  divisi_diterima: DivisiOprec | null;
  info_diterima: string | null;
  tautan_grup: string | null;
}

export interface SayaOprec extends InfoOprec {
  akun: { nama: string; nim: string | null; pengurus: boolean };
  pendaftaran: PendaftaranSaya | null;
}

export type KeadaanOprec =
  | "tanpa-periode"
  | "akun-pengurus"
  | "bukan-mahasiswa"
  | "belum-buka"
  | "belum-daftar"
  | "sudah-tutup"
  | "terkirim"
  | "diperiksa"
  | "tidak-lolos-berkas"
  | "jadwal-menyusul"
  | "wawancara"
  | "menunggu-hasil"
  | "diterima"
  | "tidak-diterima";

/** Isian formulir: semua teks. Cadangan "tidak-ada" = hanya satu divisi, "" = belum dipilih. */
export interface IsianOprec {
  nama: string;
  angkatan: string;
  wa: string;
  divisi_utama: string;
  divisi_cadangan: string;
  alasan: string;
  portofolio: string;
}

export type GalatIsian = Partial<Record<keyof IsianOprec, string>>;

export interface PeriodeOprec extends PeriodeInfo {
  aktif: boolean;
  info_diterima: string | null;
  tautan_grup: string | null;
  berkas_diumumkan_pada: string | null;
  akhir_diumumkan_pada: string | null;
}

/** Kolom periode yang boleh ditulis panitia. */
export type IsianPeriode = Omit<PeriodeOprec, "id" | "berkas_diumumkan_pada" | "akhir_diumumkan_pada">;

/** Baris pendaftar di dashboard. Berbeda dari PendaftaranSaya: hasilnya terisi sebelum diumumkan. */
export interface PendaftarOprec extends Omit<PendaftaranSaya, "info_diterima" | "tautan_grup"> {
  id: string;
  periode_id: string;
  catatan_panitia: string | null;
}

/** Kolom pendaftar yang boleh ditulis panitia. */
export type PenilaianOprec = Pick<
  PendaftarOprec,
  "hasil_berkas" | "wawancara_pada" | "wawancara_tempat" | "hasil_akhir" | "divisi_diterima" | "catatan_panitia"
>;
