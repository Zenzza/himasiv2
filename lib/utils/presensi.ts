// Pencocokan catatan presensi ke kegiatan tanpa database, agar bisa diuji.
import type { PengurusMember } from "../data/pengurus";
import type { AbsensiRecord } from "../../components/absensi/admin-qr-scanner";

export interface BarisLog {
  id: string;
  nim: string;
  nama_pengurus: string;
  divisi: string | null;
  nama_kegiatan: string;
  kegiatan_id: string | null;
  kabinet_id: string | null;
  waktu_scan: string;
  status: AbsensiRecord["status"] | null;
  catatan: string | null;
}

export type PerubahanLog = { eventType: "INSERT" | "UPDATE" | "DELETE"; new: Partial<BarisLog>; old: Partial<BarisLog> };

/** Foto dan jabatan belum terisi; lengkapi dengan lengkapiLog sebelum ditampilkan. */
export function jadiLog(row: BarisLog): AbsensiRecord {
  const waktu = new Date(row.waktu_scan);
  return {
    id: row.id,
    pengurusId: `pengurus-${row.nim}`,
    nama: row.nama_pengurus,
    nim: row.nim,
    divisi: row.divisi || "",
    jabatan: "",
    image: "",
    kegiatan: row.nama_kegiatan,
    kegiatanId: row.kegiatan_id ?? undefined,
    waktu: isNaN(waktu.getTime()) ? "-" : waktu.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    status: row.status || "Hadir",
    catatan: row.catatan || undefined,
  };
}

/** Foto dan jabatan diambil dari anggota kabinet itu. */
export function lengkapiLog(logs: AbsensiRecord[], anggota: PengurusMember[], fotoDefault: string): AbsensiRecord[] {
  const perNim = new Map(anggota.map((p) => [p.nim, p]));
  return logs.map((l) => {
    const orang = perNim.get(l.nim);
    return {
      ...l,
      pengurusId: orang?.id || l.pengurusId,
      divisi: l.divisi || orang?.divisi || "HIMASI",
      jabatan: orang?.jabatan || l.jabatan || "Pengurus HIMASI",
      image: orang?.image || l.image || fotoDefault,
    };
  });
}

const samaOrang = (a: AbsensiRecord, b: AbsensiRecord) => a.kegiatanId === b.kegiatanId && a.nim === b.nim;

/** Hasil scan sendiri. Bila realtime lebih dulu tiba, baris itu dipertahankan: id aslinya dipakai untuk penghapusan. */
export const tambahLog = (logs: AbsensiRecord[], baru: AbsensiRecord) => (logs.some((l) => samaOrang(l, baru)) ? logs : [baru, ...logs]);

/** Menerapkan satu perubahan realtime. Saat DELETE, Supabase hanya mengirim id. */
export function terapkanPerubahanLog(logs: AbsensiRecord[], perubahan: PerubahanLog, kabinetId: string): AbsensiRecord[] {
  if (perubahan.eventType === "DELETE") return logs.filter((l) => l.id !== perubahan.old.id);
  const row = perubahan.new as BarisLog;
  if (row.kabinet_id !== kabinetId || !row.kegiatan_id) return logs;
  const baru = jadiLog(row);
  return logs.some((l) => samaOrang(l, baru)) ? logs.map((l) => (samaOrang(l, baru) ? baru : l)) : [baru, ...logs];
}

/** Catatan milik satu kegiatan, lewat id. Catatan yatim (tanpa id kegiatan) tidak ikut: tidak bisa diubah lewat fungsi presensi. */
export function logUntukKegiatan<T extends { kegiatanId?: string }>(logs: T[], kegiatan: { id: string }): T[] {
  return logs.filter((l) => l.kegiatanId === kegiatan.id);
}
