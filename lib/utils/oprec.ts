import type {
  DivisiOprec,
  GalatIsian,
  InfoOprec,
  IsianOprec,
  IsianPeriode,
  JadwalPeriode,
  KeadaanOprec,
  PendaftarOprec,
  PenilaianOprec,
  PeriodeInfo,
  PeriodeOprec,
  SayaOprec,
} from "@/lib/types/oprec";

export const DIVISI_OPREC: readonly { id: DivisiOprec; label: string }[] = [
  { id: "MEDKOMINFO", label: "Medkominfo" },
  { id: "HUMAS", label: "Humas" },
  { id: "BISNIS KREATIF", label: "Bisnis Kreatif" },
];

export const DOMAIN_KAMPUS = "mahasiswa.atmaluhur.ac.id";

// Batas sama dengan CHECK di supabase/migrations/20270105_oprec.sql
export const BATAS_OPREC = { namaMin: 3, nama: 100, alasanMin: 50, alasan: 1000, portofolio: 500 };

const SEHARI = 86_400_000;
const SEMENIT = 60_000;

export function labelDivisi(id: DivisiOprec): string {
  return DIVISI_OPREC.find((d) => d.id === id)?.label ?? id;
}

export function nimSah(nim: string): boolean {
  return /^\d{8,12}$/.test(nim.trim());
}

export function emailDariNim(nim: string): string {
  return `${nim.trim()}@${DOMAIN_KAMPUS}`;
}

/** Nomor dengan awalan 62, atau null bila bukan nomor HP Indonesia. */
export function normalWa(wa: string): string | null {
  const cocok = /^(?:\+?62|0)(8\d{7,11})$/.exec(wa.replace(/[\s-]/g, ""));
  return cocok ? `62${cocok[1]}` : null;
}

export function tautanWa(nomor: string, teks: string): string {
  return `https://wa.me/${nomor}?text=${encodeURIComponent(teks)}`;
}

export function statusPublik(info: InfoOprec): "tanpa" | "belum" | "buka" | "tutup" {
  if (!info.periode) return "tanpa";
  if (info.menerima) return "buka";
  return info.hari_ini < info.periode.buka ? "belum" : "tutup";
}

/** Pendaftaran diperiksa sebelum role: yang diterima lalu diberi role tetap melihat hasilnya. */
export function keadaanOprec(saya: SayaOprec): KeadaanOprec {
  const { periode, pendaftaran: p, akun } = saya;
  if (!periode) return "tanpa-periode";
  if (p) {
    if (p.hasil_akhir) return p.hasil_akhir === "diterima" ? "diterima" : "tidak-diterima";
    if (p.hasil_berkas === "tidak") return "tidak-lolos-berkas";
    if (p.hasil_berkas === "lolos") {
      if (!p.wawancara_pada) return "jadwal-menyusul";
      const selesai = Date.parse(p.wawancara_pada) + periode.lama_wawancara * SEMENIT;
      return Date.parse(saya.sekarang) < selesai ? "wawancara" : "menunggu-hasil";
    }
    return saya.menerima ? "terkirim" : "diperiksa";
  }
  if (akun.pengurus) return "akun-pengurus";
  if (!akun.nim) return "bukan-mahasiswa";
  if (saya.menerima) return "belum-daftar";
  return saya.hari_ini < periode.buka ? "belum-buka" : "sudah-tutup";
}

/** Jumlah cap: Daftar, Seleksi berkas, Wawancara, Anggota. */
export function capKartu(k: KeadaanOprec): 0 | 1 | 2 | 3 | 4 {
  switch (k) {
    case "diterima":
      return 4;
    case "tidak-diterima":
      return 3;
    case "jadwal-menyusul":
    case "wawancara":
    case "menunggu-hasil":
      return 2;
    case "terkirim":
    case "diperiksa":
    case "tidak-lolos-berkas":
      return 1;
    default:
      return 0;
  }
}

export function periksaLangkah(langkah: 1 | 2, isian: IsianOprec, periode: PeriodeInfo): GalatIsian {
  const galat: GalatIsian = {};
  if (langkah === 1) {
    const nama = isian.nama.trim();
    if (nama.length < BATAS_OPREC.namaMin) galat.nama = "Tulis nama lengkapmu.";
    else if (nama.length > BATAS_OPREC.nama) galat.nama = `Nama paling panjang ${BATAS_OPREC.nama} karakter.`;
    if (!periode.angkatan.some((a) => String(a) === isian.angkatan)) galat.angkatan = "Pilih angkatanmu.";
    if (!normalWa(isian.wa)) galat.wa = "Tulis nomor WhatsApp yang diawali 08 atau +62.";
    return galat;
  }

  const divisiSah = (d: string) => DIVISI_OPREC.some((x) => x.id === d);
  if (!divisiSah(isian.divisi_utama)) galat.divisi_utama = "Pilih satu divisi utama.";
  if (isian.divisi_cadangan !== "tidak-ada" && !divisiSah(isian.divisi_cadangan))
    galat.divisi_cadangan = "Pilih divisi cadangan, atau Tidak ada.";
  else if (isian.divisi_cadangan === isian.divisi_utama)
    galat.divisi_cadangan = "Pilihan cadangan harus berbeda dari pilihan utama.";

  const alasan = isian.alasan.trim().length;
  if (alasan < BATAS_OPREC.alasanMin) galat.alasan = `Tambah ${BATAS_OPREC.alasanMin - alasan} karakter lagi.`;
  else if (alasan > BATAS_OPREC.alasan) galat.alasan = `Kurangi ${alasan - BATAS_OPREC.alasan} karakter.`;

  const porto = isian.portofolio.trim();
  if (porto && !/^https?:\/\/[^\s.]+\.\S+$/i.test(porto)) galat.portofolio = "Tautan harus lengkap dan diawali https://";
  else if (porto.length > BATAS_OPREC.portofolio) galat.portofolio = `Tautan paling panjang ${BATAS_OPREC.portofolio} karakter.`;
  return galat;
}

/** Langkah dari alamat halaman, mundur ke langkah pertama yang isiannya belum benar. */
export function langkahBoleh(diminta: string | null, isian: IsianOprec, periode: PeriodeInfo): 1 | 2 | 3 {
  if (diminta !== "2" && diminta !== "3") return 1;
  if (Object.keys(periksaLangkah(1, isian, periode)).length) return 1;
  if (diminta === "2" || Object.keys(periksaLangkah(2, isian, periode)).length) return 2;
  return 3;
}

const keUTC = (tanggal: string) => Date.parse(`${tanggal}T00:00:00Z`);

/** Hari dari pembukaan sampai pengumuman; label dijarangkan supaya paling banyak 31. */
export function rentangJadwal(p: JadwalPeriode): { hari: string[]; label: boolean[] } {
  const awal = keUTC(p.buka);
  const jumlah = Math.round((keUTC(p.pengumuman_selesai) - awal) / SEHARI) + 1;
  const jarak = Math.ceil(jumlah / 31);
  const hari = Array.from({ length: jumlah }, (_, i) => new Date(awal + i * SEHARI).toISOString().slice(0, 10));
  return { hari, label: hari.map((_, i) => i % jarak === 0) };
}

const bagian = (d: Date, zona: "UTC" | "Asia/Jakarta") => {
  const f = new Intl.DateTimeFormat("id-ID", { timeZone: zona, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { hari: p.weekday, tanggal: p.day, bulan: p.month, tahun: p.year };
};

export function formatTanggal(tanggal: string): string {
  const t = bagian(new Date(keUTC(tanggal)), "UTC");
  return `${t.tanggal} ${t.bulan} ${t.tahun}`;
}

export function formatRentang(a: string, b: string): string {
  if (a === b) return formatTanggal(a);
  const x = bagian(new Date(keUTC(a)), "UTC");
  const y = bagian(new Date(keUTC(b)), "UTC");
  const awal = x.tahun !== y.tahun ? formatTanggal(a) : x.bulan !== y.bulan ? `${x.tanggal} ${x.bulan}` : x.tanggal;
  return `${awal}–${formatTanggal(b)}`;
}

/** "2027-02-23T03:00:00Z" menjadi "2027-02-23T10:00", untuk <input type="datetime-local">. */
export function dariWIB(iso: string): string {
  return new Date(Date.parse(iso) + 7 * 60 * SEMENIT).toISOString().slice(0, 16);
}

export function keWIB(isian: string): string {
  return `${isian}:00+07:00`;
}

const jamWIB = (ms: number) => dariWIB(new Date(ms).toISOString()).slice(11).replace(":", ".");

export function jamWawancara(mulai: string, lama: number): { hari: string; tanggal: string; bulan: string; jam: string } {
  const awal = Date.parse(mulai);
  const { hari, tanggal, bulan } = bagian(new Date(awal), "Asia/Jakarta");
  return { hari, tanggal, bulan, jam: `${jamWIB(awal)}–${jamWIB(awal + lama * SEMENIT)} WIB` };
}

export function isiKalender({ nomor, mulai, lama, tempat }: { nomor: string; mulai: string; lama: number; tempat: string }): string {
  const cap = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");
  const aman = (t: string) => t.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const awal = Date.parse(mulai);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HIMASI//Open Recruitment//ID",
    "BEGIN:VEVENT",
    `UID:${nomor.toLowerCase()}@himasi.web.id`,
    `DTSTAMP:${cap(Date.now())}`,
    `DTSTART:${cap(awal)}`,
    `DTEND:${cap(awal + lama * SEMENIT)}`,
    "SUMMARY:Wawancara Open Recruitment HIMASI",
    `LOCATION:${aman(tempat)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/** Isian yang belum dikirim, di sessionStorage tab ini. Per NIM: satu tab bisa dipakai dua akun bergantian. */
export const AWALAN_DRAF = "oprec-isian-";

export function kunciDraf(nim: string): string {
  return AWALAN_DRAF + nim;
}

/** Isian formulir saat dibuka: draf di perangkat ini, lalu pendaftaran yang tersimpan, lalu nama akun. */
export function isianAwal(saya: SayaOprec, draf: string | null, divisi: string | null): IsianOprec {
  const p = saya.pendaftaran;
  const isian: IsianOprec = {
    nama: p?.nama ?? saya.akun.nama,
    angkatan: p ? String(p.angkatan) : "",
    wa: p ? `0${p.wa.slice(2)}` : "",
    divisi_utama: p?.divisi_utama ?? "",
    divisi_cadangan: p ? (p.divisi_cadangan ?? "tidak-ada") : "",
    alasan: p?.alasan ?? "",
    portofolio: p?.portofolio ?? "",
  };
  try {
    const isi = JSON.parse(draf ?? "null");
    for (const k of Object.keys(isian) as (keyof IsianOprec)[]) if (typeof isi?.[k] === "string") isian[k] = isi[k];
  } catch {}
  if (DIVISI_OPREC.some((d) => d.id === divisi)) {
    isian.divisi_utama = divisi!;
    if (isian.divisi_cadangan === divisi) isian.divisi_cadangan = "";
  }
  return isian;
}

/**
 * Supabase mempertahankan sesi lama bila tautan emailnya gagal. Hash yang tersisa harus menang, supaya halaman
 * kata sandi tidak mengubah akun lain yang kebetulan sedang masuk.
 */
export function keadaanTautan(hash: string, adaSesi: boolean): "siap" | "kedaluwarsa" | "gagal" {
  const isi = new URLSearchParams(hash.replace(/^#/, ""));
  if (isi.has("error")) return "kedaluwarsa";
  if (isi.has("access_token")) return "gagal"; // tautannya sah, tetapi server belum menjawab
  return adaSesi ? "siap" : "kedaluwarsa";
}

/** Hanya halaman oprec yang perlu login; selain itu ke Pendaftaran Saya. */
export function tujuanAman(lanjut: string | null): string {
  return lanjut && /^\/oprec\/(formulir|saya)(\?[^\\]*)?$/.test(lanjut) ? lanjut : "/oprec/saya";
}

// ---- Panitia ----

/** Hanya kolom yang berubah, supaya dua panitia yang membuka orang yang sama tidak saling menimpa. */
export function perubahan(lama: PenilaianOprec, baru: PenilaianOprec): Partial<PenilaianOprec> {
  const sama = (k: keyof PenilaianOprec) =>
    k === "wawancara_pada" && lama[k] && baru[k] ? Date.parse(lama[k]) === Date.parse(baru[k]) : lama[k] === baru[k];
  return Object.fromEntries((Object.keys(baru) as (keyof PenilaianOprec)[]).filter((k) => !sama(k)).map((k) => [k, baru[k]]));
}

/** Kolom periode yang berbeda dari yang dibuka, supaya suntingan panitia lain tidak tertimpa. */
export function perubahanPeriode(lama: PeriodeOprec, baru: Omit<IsianPeriode, "aktif">): Partial<IsianPeriode> {
  return Object.fromEntries(Object.entries(baru).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(lama[k as keyof PeriodeOprec])));
}

export function periksaPenilaian(n: PenilaianOprec): string | null {
  if (n.wawancara_pada && !n.wawancara_tempat) return "Isi tempat wawancaranya juga.";
  if (n.wawancara_tempat && !n.wawancara_pada) return "Isi waktu wawancaranya juga.";
  if (n.hasil_akhir === "diterima" && !n.divisi_diterima) return "Pilih divisi yang menerima.";
  return null;
}

/** Untuk Audit Log: tanpa isi catatan panitia. */
export function detailPenilaian(p: Partial<PenilaianOprec>): string {
  const isi: string[] = [];
  if (p.hasil_berkas !== undefined) isi.push(`Hasil berkas: ${p.hasil_berkas ? { lolos: "Lolos", tidak: "Tidak lolos" }[p.hasil_berkas] : "dikosongkan"}`);
  if (p.wawancara_pada !== undefined) isi.push(`Wawancara: ${p.wawancara_pada ? `${dariWIB(p.wawancara_pada).replace("T", " ")} WIB` : "dikosongkan"}`);
  if (p.wawancara_tempat !== undefined) isi.push(`Tempat: ${p.wawancara_tempat ?? "dikosongkan"}`);
  if (p.hasil_akhir !== undefined) isi.push(`Hasil akhir: ${p.hasil_akhir ? { diterima: "Diterima", tidak: "Tidak diterima" }[p.hasil_akhir] : "dikosongkan"}`);
  if (p.divisi_diterima) isi.push(`Divisi: ${labelDivisi(p.divisi_diterima)}`);
  if (p.catatan_panitia !== undefined) isi.push("Catatan panitia diubah");
  return isi.join(", ");
}

export function ringkasHasil(daftar: PendaftarOprec[], tahap: "berkas" | "akhir"): { ya: number; tidak: number; belum: number } {
  const hasil = tahap === "berkas" ? daftar.map((p) => p.hasil_berkas) : daftar.filter((p) => p.hasil_berkas === "lolos").map((p) => p.hasil_akhir);
  const tidak = hasil.filter((h) => h === "tidak").length;
  const belum = hasil.filter((h) => !h).length;
  return { ya: hasil.length - tidak - belum, tidak, belum };
}

/** id pendaftar yang wawancaranya bertumpuk di tempat yang sama. */
export function bentrokJadwal(daftar: PendaftarOprec[], lama: number): Set<string> {
  const jadwal = daftar
    .filter((p) => p.wawancara_pada && p.wawancara_tempat)
    .map((p) => ({ id: p.id, mulai: Date.parse(p.wawancara_pada!), tempat: p.wawancara_tempat!.trim().toLowerCase() }));
  return new Set(
    jadwal
      .filter((a) => jadwal.some((b) => a.id !== b.id && a.tempat === b.tempat && Math.abs(a.mulai - b.mulai) < lama * SEMENIT))
      .map((a) => a.id),
  );
}

/** Yang lolos berkas: tanpa jadwal di atas, lalu urut waktu. */
export function urutWawancara(daftar: PendaftarOprec[]): PendaftarOprec[] {
  const waktu = (p: PendaftarOprec) => (p.wawancara_pada ? Date.parse(p.wawancara_pada) : 0);
  return daftar.filter((p) => p.hasil_berkas === "lolos").sort((a, b) => waktu(a) - waktu(b));
}

// Batas sama dengan CHECK di supabase/migrations/20270105_oprec.sql
export const TAHAP_PERIODE: readonly { label: string; mulai: keyof JadwalPeriode; selesai: keyof JadwalPeriode }[] = [
  { label: "Pendaftaran", mulai: "buka", selesai: "tutup" },
  { label: "Seleksi berkas", mulai: "berkas_mulai", selesai: "berkas_selesai" },
  { label: "Wawancara", mulai: "wawancara_mulai", selesai: "wawancara_selesai" },
  { label: "Pengumuman", mulai: "pengumuman_mulai", selesai: "pengumuman_selesai" },
];

export function periksaPeriode(p: IsianPeriode): string | null {
  const nama = p.nama.trim();
  if (!nama || nama.length > 40) return "Isi nama periode, paling panjang 40 karakter.";
  for (const [i, t] of TAHAP_PERIODE.entries()) {
    if (!p[t.mulai] || !p[t.selesai]) return `Isi kedua tanggal ${t.label}.`;
    if (p[t.selesai] < p[t.mulai]) return `${t.label}: tanggal selesai lebih awal dari tanggal mulai.`;
    const lalu = TAHAP_PERIODE[i - 1];
    if (lalu && p[t.mulai] <= p[lalu.selesai]) return `${t.label} harus dimulai setelah ${lalu.label} selesai.`;
  }
  if (keUTC(p.pengumuman_selesai) - keUTC(p.buka) > 366 * SEHARI) return "Satu periode paling lama 366 hari.";
  if (!p.angkatan.length || p.angkatan.length > 6 || p.angkatan.some((a) => !Number.isInteger(a) || a < 2000 || a > 2100))
    return "Isi 1 sampai 6 angkatan, misalnya 2025, 2026.";
  if (!Number.isInteger(p.lama_wawancara) || p.lama_wawancara < 5 || p.lama_wawancara > 240) return "Lama wawancara antara 5 dan 240 menit.";
  if (p.kontak_panitia && normalWa(p.kontak_panitia) !== p.kontak_panitia) return "Nomor WhatsApp panitia tidak dikenali. Contoh: 0812 0000 0000.";
  if ((p.info_diterima ?? "").length > 500) return "Info untuk yang diterima paling panjang 500 karakter.";
  if (p.tautan_grup && (!/^https:\/\/\S+$/i.test(p.tautan_grup) || p.tautan_grup.length > 500)) return "Tautan grup harus diawali https:// dan tanpa spasi.";
  return null;
}

/** null = boleh diumumkan, teks = alasan belum boleh. Database memeriksa hal yang sama. */
export function bisaUmumkan(periode: PeriodeOprec, daftar: PendaftarOprec[], tahap: "berkas" | "akhir", hariIni: string): string | null {
  if (hariIni <= periode.tutup) return `Pendaftaran belum ditutup (sampai ${formatTanggal(periode.tutup)}).`;
  if (tahap === "akhir" && !periode.berkas_diumumkan_pada) return "Umumkan hasil berkas lebih dulu.";
  if (!daftar.length) return "Belum ada pendaftar.";
  const { belum } = ringkasHasil(daftar, tahap);
  return belum ? `${belum} pendaftar belum dinilai.` : null;
}
