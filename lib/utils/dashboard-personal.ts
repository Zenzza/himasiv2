// Hitungan murni untuk Blok Personal dan section Jobdesk di Dasbor Ringkasan
import type { PengurusMember } from "../data/pengurus";
import type { AbsensiRecord } from "../../components/absensi/admin-qr-scanner";
import type { BeritaItem } from "../types/berita";
import type { ContentStatus } from "../types/auth";

export interface KehadiranSaya {
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  persen: number | null;
}

const normalisasiEmail = (email?: string | null) => (email ?? "").trim().toLowerCase();

export function findPengurusByEmail(list: PengurusMember[], email?: string | null): PengurusMember | null {
  const target = normalisasiEmail(email);
  if (!target) return null;
  return list.find((p) => normalisasiEmail(p.email) === target) ?? null;
}

export function hitungKehadiranSaya(logs: AbsensiRecord[], nim: string, totalKegiatan: number): KehadiranSaya {
  const hasil: KehadiranSaya = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, persen: null };
  const sudah = new Set<string>();
  // Log diurutkan terbaru dulu, jadi scan ganda untuk kegiatan yang sama hanya dihitung sekali
  for (const log of logs) {
    const kunci = log.kegiatanId ?? log.kegiatan;
    if (log.nim !== nim || sudah.has(kunci)) continue;
    sudah.add(kunci);
    if (log.status === "Hadir") hasil.hadir++;
    else if (log.status === "Terlambat") hasil.terlambat++;
    else if (log.status === "Izin") hasil.izin++;
    else if (log.status === "Sakit") hasil.sakit++;
  }
  if (totalKegiatan > 0) {
    hasil.persen = Math.min(100, Math.round(((hasil.hadir + hasil.terlambat) / totalKegiatan) * 100));
  }
  return hasil;
}

export function hitungRasioKabinet(logs: AbsensiRecord[], jumlahPengurus: number, jumlahKegiatan: number): number | null {
  if (jumlahPengurus <= 0 || jumlahKegiatan <= 0) return null;
  const hadir = new Set(
    logs.filter((l) => l.status === "Hadir" || l.status === "Terlambat").map((l) => `${l.nim}|${l.kegiatanId ?? l.kegiatan}`)
  );
  return Math.min(100, Math.round((hadir.size / (jumlahPengurus * jumlahKegiatan)) * 100));
}

const keTanggal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Minggu s.d. Sabtu, sama dengan minggu Content Planner (lib/utils/calendar-week.ts)
export function isInCurrentWeek(tanggal: string, today: Date): boolean {
  const minggu = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
  const sabtu = new Date(minggu.getFullYear(), minggu.getMonth(), minggu.getDate() + 6);
  const t = tanggal.slice(0, 10);
  return t >= keTanggal(minggu) && t <= keTanggal(sabtu);
}

export function kelompokkanBeritaSaya(
  list: BeritaItem[],
  userId?: string | null
): Record<ContentStatus, BeritaItem[]> {
  const grup: Record<ContentStatus, BeritaItem[]> = { draft: [], pending_review: [], rejected: [], published: [] };
  if (!userId) return grup;
  for (const b of list) {
    if (b.created_by !== userId) continue;
    const status: ContentStatus = b.status || (b.is_published ? "published" : "draft");
    grup[status]?.push(b);
  }
  return grup;
}
