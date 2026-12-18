export interface Kabinet {
  id: string;
  /** Penanda tetap, mis. "reksabudaya". */
  kode: string;
  nama: string;
  label_periode: string | null;
  /** Hanya satu kabinet yang tampil di halaman publik. */
  tampil_publik: boolean;
  /** Terisi bila kabinet sudah ditutup: tidak menerima perubahan anggota. */
  ditutup_pada: string | null;
}
