import { slugify } from "@/lib/utils/slug";
import type { BarisInformasi, Informasi, IsianInformasi, KategoriInformasi } from "@/lib/types/informasi";

export const KATEGORI_INFORMASI: readonly { id: KategoriInformasi; label: string }[] = [
  { id: "lomba", label: "Lomba" },
  { id: "beasiswa", label: "Beasiswa" },
  { id: "gratis", label: "Free Subscription" },
  { id: "workshop", label: "Workshop" },
  { id: "bootcamp", label: "Bootcamp" },
  { id: "lainnya", label: "Lainnya" },
];

export type StatusInfo = "buka" | "lewat";

const SEHARI = 86_400_000;
const POLA_TANGGAL = /^(\d{4})-(\d{2})-(\d{2})$/;

export function labelKategori(id: KategoriInformasi): string {
  return KATEGORI_INFORMASI.find((k) => k.id === id)?.label ?? "Lainnya";
}

/** Tanggal WIB, apa pun zona waktu server atau perangkat. */
export function hariIniWIB(sekarang: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(sekarang);
}

const keUTC = (tanggal: string) => Date.parse(`${tanggal}T00:00:00Z`);

export function sisaHari(tenggat: string | null, hariIni: string): number | null {
  return tenggat === null ? null : Math.round((keUTC(tenggat) - keUTC(hariIni)) / SEHARI);
}

export function teksSisa(sisa: number | null): string {
  if (sisa === null) return "Tanpa batas waktu";
  if (sisa > 0) return `${sisa} hari lagi`;
  if (sisa === 0) return "Hari terakhir";
  return sisa === -1 ? "Tutup kemarin" : `Tutup ${-sisa} hari lalu`;
}

/** Info masih buka sampai akhir hari tenggatnya. */
export function statusInfo(item: Pick<Informasi, "tenggat">, hariIni: string): StatusInfo {
  return item.tenggat !== null && item.tenggat < hariIni ? "lewat" : "buka";
}

function bandingkanTenggat(a: Informasi, b: Informasi): number {
  if (a.tenggat === b.tenggat) return 0;
  if (a.tenggat === null) return 1;
  if (b.tenggat === null) return -1;
  return a.tenggat < b.tenggat ? -1 : 1;
}

/** Buka: tenggat terdekat dulu. Lewat: yang terbaru tutup dulu. */
export function saringInformasi(
  daftar: Informasi[],
  s: { status: StatusInfo; kategori: KategoriInformasi | "semua"; cari: string; hariIni: string }
): Informasi[] {
  const cari = s.cari.trim().toLowerCase();
  return daftar
    .filter(
      (i) =>
        statusInfo(i, s.hariIni) === s.status &&
        (s.kategori === "semua" || i.kategori === s.kategori) &&
        cocokCari(i, cari)
    )
    .sort((a, b) => (s.status === "lewat" ? bandingkanTenggat(b, a) : bandingkanTenggat(a, b)));
}

export function cocokCari(item: Informasi, cari: string): boolean {
  return `${item.judul}\n${item.penyelenggara}\n${labelKategori(item.kategori)}`.toLowerCase().includes(cari.trim().toLowerCase());
}

export function segeraTutup(daftar: Informasi[], hariIni: string): Informasi[] {
  return daftar
    .filter((i) => {
      const sisa = sisaHari(i.tenggat, hariIni);
      return sisa !== null && sisa >= 0 && sisa <= 7;
    })
    .sort(bandingkanTenggat);
}

export function pecahSyarat(teks: string | null): string[] {
  return (teks ?? "").split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
}

/** "Tempat: Daring" menjadi label dan isi. Titik dua milik tautan (https://) dan jam (09:00) bukan pemisah. */
export function pecahRincian(teks: string | null): { label: string | null; isi: string }[] {
  return pecahSyarat(teks).map((baris) => {
    const cocok = /^((?:[^:]|(?<=\d):(?=\d))+)(?!(?<=\d):\d):(?!\/\/)\s*(\S.*)$/.exec(baris);
    return cocok ? { label: cocok[1].trim(), isi: cocok[2] } : { label: null, isi: baris };
  });
}

export function slugUnik(judul: string, terpakai: string[]): string {
  const dasar = slugify(judul) || "info";
  let slug = dasar;
  for (let n = 2; terpakai.includes(slug); n++) slug = `${dasar}-${n}`;
  return slug;
}

/** Acara seharian di Google Calendar; tanggal akhirnya eksklusif. */
export function tautanKalender(item: Informasi, alamatInfo: string): string {
  const mulai = item.tenggat ?? "";
  const akhir = new Date(keUTC(mulai) + SEHARI).toISOString().slice(0, 10);
  const isi = new URLSearchParams({
    action: "TEMPLATE",
    text: `Tenggat: ${item.judul}`,
    dates: `${mulai}/${akhir}`.replaceAll("-", ""),
    details: `${item.penyelenggara}\n${alamatInfo}`,
  });
  return `https://calendar.google.com/calendar/render?${isi}`;
}

export function formatTanggalInfo(tanggal: string, denganHari = false): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(denganHari ? { weekday: "long" as const } : {}),
  }).format(new Date(keUTC(tanggal)));
}

function tanggalSah(tanggal: string): boolean {
  if (!POLA_TANGGAL.test(tanggal)) return false;
  const waktu = keUTC(tanggal);
  // 30 Februari digeser JavaScript ke Maret, jadi hasilnya dibandingkan lagi
  return !Number.isNaN(waktu) && new Date(waktu).toISOString().slice(0, 10) === tanggal;
}

function tautanSah(tautan: string): boolean {
  return /^https?:\/\/\S+$/i.test(tautan) && URL.canParse(tautan);
}

/** Batas panjang sama dengan CHECK di tabel informasi. */
export const BATAS_INFORMASI = {
  judul: 150,
  penyelenggara: 120,
  ringkasan: 1500,
  biaya: 80,
  rincian: 1500,
  syarat: 1500,
  tautan: 2000,
} as const;

const NAMA_ISIAN: Record<keyof typeof BATAS_INFORMASI, string> = {
  judul: "Judul",
  penyelenggara: "Penyelenggara",
  ringkasan: "Ringkasan",
  biaya: "Biaya",
  rincian: "Rincian",
  syarat: "Syarat",
  tautan: "Tautan",
};

export function periksaInformasi(isian: IsianInformasi): { ok: true; data: BarisInformasi } | { ok: false; alasan: string } {
  const gagal = (alasan: string) => ({ ok: false as const, alasan });
  const kategori = KATEGORI_INFORMASI.find((k) => k.id === isian.kategori)?.id;
  if (!kategori) return gagal("Pilih kategori.");

  const bersih = {} as Record<keyof typeof BATAS_INFORMASI, string>;
  for (const kunci of Object.keys(BATAS_INFORMASI) as (keyof typeof BATAS_INFORMASI)[]) {
    bersih[kunci] = isian[kunci].trim();
    if (!bersih[kunci] && kunci !== "rincian" && kunci !== "syarat") {
      return gagal(kunci === "tautan" ? "Tautan wajib diisi, diawali https://." : `${NAMA_ISIAN[kunci]} wajib diisi.`);
    }
    if (bersih[kunci].length > BATAS_INFORMASI[kunci]) return gagal(`${NAMA_ISIAN[kunci]} maksimal ${BATAS_INFORMASI[kunci]} karakter.`);
  }
  if (!tautanSah(bersih.tautan)) return gagal("Tautan harus lengkap dan diawali https:// atau http://.");
  if (!isian.tanpaBatas && !tanggalSah(isian.tenggat)) return gagal('Isi tenggat, atau centang "Tanpa batas waktu".');

  return {
    ok: true,
    data: {
      kategori,
      ...bersih,
      rincian: bersih.rincian || null,
      syarat: bersih.syarat || null,
      tenggat: isian.tanpaBatas ? null : isian.tenggat,
    },
  };
}
