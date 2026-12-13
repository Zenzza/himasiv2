export interface BarisSertifikat {
  nomor: string;
  nama: string;
  prestasi: string;
  keterangan: string | null;
  tanggal_terbit: string; // YYYY-MM-DD
}

export interface Sertifikat extends BarisSertifikat {
  id: string;
  gambar_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface SertifikatPublik extends BarisSertifikat {
  gambarUrl: string | null;
}

export type HasilCek =
  | { status: "ok"; daftar: SertifikatPublik[] }
  | { status: "tidak_ditemukan" | "dibatasi" | "gagal" };

/** Yang dicari pengunjung: salah satu, tidak keduanya. */
export type Pencarian = { nomor: string } | { nama: string };

export interface IsianSertifikat {
  nomor: string;
  nama: string;
  prestasi: string;
  keterangan: string;
  tanggal: string;
}
