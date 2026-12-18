// Pencocokan catatan presensi ke kegiatan tanpa database, agar bisa diuji.

/** Catatan milik satu kegiatan, lewat id. Catatan yatim (tanpa id kegiatan) tidak ikut: tidak bisa diubah lewat fungsi presensi. */
export function logUntukKegiatan<T extends { kegiatanId?: string }>(logs: T[], kegiatan: { id: string }): T[] {
  return logs.filter((l) => l.kegiatanId === kegiatan.id);
}
