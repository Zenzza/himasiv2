import type { ContentPlanItem } from "@/lib/types/content-planner";
import { formatDateToYYYYMMDD, parseDateSafe } from "@/lib/utils/calendar-week";

// Semua tanggal di sini berupa string YYYY-MM-DD, sehingga urutan teks sama dengan urutan waktu.

export const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
] as const;

export const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export interface RingkasBulan {
  total: number;
  tayang: number;
  berikutnya: ContentPlanItem[];
}

export function geserTanggal(t: string, hari: number): string {
  const d = parseDateSafe(t);
  return formatDateToYYYYMMDD(new Date(d.getFullYear(), d.getMonth(), d.getDate() + hari));
}

export function geserBulan(t: string, n: number): string {
  const d = parseDateSafe(t);
  return formatDateToYYYYMMDD(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

export function mingguDari(t: string): string[] {
  const awal = geserTanggal(t, -parseDateSafe(t).getDay());
  return Array.from({ length: 7 }, (_, i) => geserTanggal(awal, i));
}

export function rentangTahun(tahun: number): { dari: string; sampai: string } {
  return { dari: mingguDari(`${tahun}-01-01`)[0], sampai: mingguDari(`${tahun}-12-31`)[6] };
}

export function judulMinggu(t: string): string {
  const minggu = mingguDari(t);
  const a = parseDateSafe(minggu[0]);
  const z = parseDateSafe(minggu[6]);
  const beda = {
    bulan: a.getMonth() !== z.getMonth() ? ` ${NAMA_BULAN[a.getMonth()]}` : "",
    tahun: a.getFullYear() !== z.getFullYear() ? ` ${a.getFullYear()}` : "",
  };
  return `${a.getDate()}${beda.bulan}${beda.tahun} sampai ${z.getDate()} ${NAMA_BULAN[z.getMonth()]} ${z.getFullYear()}`;
}

export const sudahTayang = (p: ContentPlanItem) => p.status === "Publish" || p.is_done;

export function saringKonten(plans: ContentPlanItem[], platform: string, cari: string): ContentPlanItem[] {
  const kata = cari.trim().toLowerCase();
  return plans.filter(
    (p) =>
      (platform === "All" || p.platform === platform) &&
      (!kata || [p.topik, p.tipe_konten, p.konsep, p.status, p.day_of_week].some((isi) => isi.toLowerCase().includes(kata)))
  );
}

export function kontenPerTanggal(plans: ContentPlanItem[]): Map<string, ContentPlanItem[]> {
  const hasil = new Map<string, ContentPlanItem[]>();
  for (const p of plans) hasil.set(p.tanggal, [...(hasil.get(p.tanggal) ?? []), p]);
  return hasil;
}

export function gabungKonten(daftar: ContentPlanItem[], item: ContentPlanItem): ContentPlanItem[] {
  const isi = daftar.some((p) => p.id === item.id) ? daftar.map((p) => (p.id === item.id ? item : p)) : [...daftar, item];
  return isi.sort(
    (a, b) => a.tanggal.localeCompare(b.tanggal) || (a.created_at ?? "").localeCompare(b.created_at ?? "")
  );
}

export function hitungAngka(plans: ContentPlanItem[], tahun: number, platform: string) {
  const isi = saringKonten(plans, platform, "").filter((p) => p.tanggal.startsWith(`${tahun}-`));
  return {
    total: isi.length,
    publish: isi.filter(sudahTayang).length,
    produksi: isi.filter((p) => p.status === "On Proses" || p.status === "Revisi").length,
    draf: isi.filter((p) => p.status === "Planning").length,
  };
}

export function ringkasBulan(plans: ContentPlanItem[], t: string, hariIni: string): RingkasBulan {
  const isi = plans.filter((p) => p.tanggal.startsWith(t.slice(0, 7)));
  const belum = isi.filter((p) => !sudahTayang(p));
  const mendatang = belum.filter((p) => p.tanggal >= hariIni);
  return {
    total: isi.length,
    tayang: isi.length - belum.length,
    berikutnya: (mendatang.length ? mendatang : belum).slice(0, 3),
  };
}
