export type KategoriInformasi = "lomba" | "beasiswa" | "gratis" | "workshop" | "bootcamp" | "lainnya";

export interface BarisInformasi {
  kategori: KategoriInformasi;
  judul: string;
  penyelenggara: string;
  ringkasan: string;
  biaya: string;
  /** YYYY-MM-DD; null = tanpa batas waktu. */
  tenggat: string | null;
  /** Satu baris satu keterangan, mis. "Tempat: Daring". */
  rincian: string | null;
  /** Satu baris satu syarat. */
  syarat: string | null;
  tautan: string;
}

export interface Informasi extends BarisInformasi {
  id: string;
  slug: string;
  poster_path: string | null;
  terbit: boolean;
  dicek_pada: string;
  created_at: string;
}

/** Isian formulir: semua teks. */
export type IsianInformasi = Record<keyof BarisInformasi, string> & { tanpaBatas: boolean };
