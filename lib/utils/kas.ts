// Hitungan Kas tanpa database, agar bisa diuji.

export type JenisKas = "masuk" | "keluar";
export type MetodeKas = "tunai" | "transfer";

export interface KasTransaksi {
  id: string;
  nomor: string;
  jenis: JenisKas;
  tanggal: string; // YYYY-MM-DD
  kategori: string;
  uraian: string;
  jumlah: number;
  metode: MetodeKas;
  pihak: string | null;
  bukti_path: string | null;
  dibuat_nama: string;
  created_at: string;
  dibatalkan_pada: string | null;
  dibatalkan_nama: string | null;
  alasan_batal: string | null;
}

export interface KasIuran {
  id: string;
  transaksi_id: string | null;
  pengurus_id: string | null;
  nim: string;
  nama: string;
  periode: string; // YYYY-MM
  jumlah: number;
  batal: boolean;
}

export interface KasPengaturan {
  nominal_iuran: number;
  mulai_periode: string; // YYYY-MM
  dibuat_pada: string; // saat iuran pertama kali diatur
  bulan_libur: number[]; // 1-12, libur tiap tahun
}

export interface AnggotaKas {
  id: string;
  nim: string;
  nama: string;
  divisi: string;
  jabatan: string;
  created_at: string;
  keanggotaan: "lama" | "baru";
  mulai_iuran: string | null; // YYYY-MM, hanya anggota baru
  is_active: boolean;
  nonaktif_pada: string | null;
}

export const KATEGORI_KAS: Record<JenisKas, string[]> = {
  masuk: ["Saldo Awal", "Dana Kampus", "Sponsor", "Donasi", "Usaha", "Lainnya"],
  keluar: ["Kegiatan", "Konsumsi", "Perlengkapan", "Administrasi", "Transportasi", "Lainnya"],
};

export const NAMA_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function formatRupiah(nilai: number): string {
  const angka = String(Math.abs(Math.round(nilai))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${nilai < 0 ? "-" : ""}Rp ${angka}`;
}

/** "Rp 25.000" jadi angka; ekor ",00" dibuang. */
export function angkaDariTeks(teks: string): number {
  return Number(teks.trim().replace(/[.,]\d{1,2}$/, "").replace(/\D/g, "") || 0);
}

/** null bila bukan rupiah utuh positif. */
export function bacaJumlah(teks: string): number | null {
  const bersih = teks.trim().replace(/^rp\.?\s*/i, "").replace(/[.,]0{1,2}$/, "");
  if (!/^(\d+|\d{1,3}([.,]\d{3})+)$/.test(bersih)) return null;
  const angka = Number(bersih.replace(/[.,]/g, ""));
  return angka > 0 ? angka : null;
}

/** Tanggal WIB (UTC+7). */
export function tanggalHariIni(sekarang: Date = new Date()): string {
  return new Date(sekarang.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

export function geserBulan(bulan: string, n: number): string {
  const [t, b] = bulan.split("-").map(Number);
  return new Date(Date.UTC(t, b - 1 + n, 1)).toISOString().slice(0, 7);
}

export function daftarBulan(dari: string, sampai: string): string[] {
  const hasil: string[] = [];
  for (let b = dari; b <= sampai; b = geserBulan(b, 1)) hasil.push(b);
  return hasil;
}

export function labelBulan(bulan: string): string {
  const [t, b] = bulan.split("-").map(Number);
  return `${NAMA_BULAN[b - 1]} ${t}`;
}

export function labelTanggal(tanggal: string): string {
  return `${Number(tanggal.slice(8, 10))} ${labelBulan(tanggal.slice(0, 7))}`;
}

/** Anggota lama sejak bulan mulai pengaturan; anggota baru sejak `mulai_iuran`. Sama dengan kas_mulai_pengurus(). */
export function mulaiAnggota(pengaturan: KasPengaturan, a: Pick<AnggotaKas, "mulai_iuran">): string {
  return a.mulai_iuran && a.mulai_iuran > pengaturan.mulai_periode ? a.mulai_iuran : pengaturan.mulai_periode;
}

/** Bulan terakhir ditagih; null bila masih aktif. Demisioner berhenti sejak bulan dinonaktifkan. Sama dengan kas_akhir_pengurus(). */
export function akhirTagih(a: Pick<AnggotaKas, "is_active" | "nonaktif_pada">, ditutupPada: string | null = null, sekarang: Date = new Date()): string | null {
  const henti = a.is_active ? null : geserBulan(tanggalHariIni(a.nonaktif_pada ? new Date(a.nonaktif_pada) : sekarang).slice(0, 7), -1);
  if (!ditutupPada) return henti;
  // kabinet ditutup: tagihan berhenti di bulan penutupan (WIB), kecuali sudah berhenti lebih awal
  const tutup = tanggalHariIni(new Date(ditutupPada)).slice(0, 7);
  return henti && henti < tutup ? henti : tutup;
}

/** Bulan mulai tagih anggota baru: input Januari sampai Mei menagih Januari tahun itu, selain itu Januari tahun depan. */
export function mulaiIuranBaru(tanggal: Date = new Date()): string {
  const [t, b] = tanggalHariIni(tanggal).slice(0, 7).split("-").map(Number);
  return `${b <= 5 ? t : t + 1}-01`;
}

export const bulanLibur = (bulan: string, libur: number[]) => libur.includes(Number(bulan.slice(5, 7)));

export function tunggakan(mulai: string, lunas: Iterable<string>, bulanIni: string, libur: number[] = [], akhir: string | null = null): string[] {
  const sudah = new Set(lunas);
  return daftarBulan(mulai, akhir && akhir < bulanIni ? akhir : bulanIni).filter((b) => !sudah.has(b) && !bulanLibur(b, libur));
}

/** `blok`: bulan libur tanpa pembayaran, digambar menyatu. */
export function rekapLaporan(bulan: string[], bayaran: Map<string, { jumlah: number }>[], libur: number[]) {
  return bulan.map((b) => {
    const total = bayaran.reduce((n, m) => n + (m.get(b)?.jumlah ?? 0), 0);
    return { bulan: b, total, blok: bulanLibur(b, libur) && total === 0 };
  });
}

const bertanda = (t: Pick<KasTransaksi, "jenis" | "jumlah">) => (t.jenis === "masuk" ? t.jumlah : -t.jumlah);

export function saldoKas(data: KasTransaksi[]): number {
  return data.filter((t) => !t.dibatalkan_pada).reduce((n, t) => n + bertanda(t), 0);
}

export function ringkasKas(data: KasTransaksi[], dari: string, sampai: string) {
  const sah = data.filter((t) => !t.dibatalkan_pada);
  // Saldo Awal bukan pemasukan periode
  const bawaan = (t: KasTransaksi) => t.kategori === "Saldo Awal" && t.tanggal.slice(0, 7) <= sampai;
  const saldoAwal = sah.filter((t) => t.tanggal.slice(0, 7) < dari || bawaan(t)).reduce((n, t) => n + bertanda(t), 0);
  const baris = sah
    .filter((t) => t.tanggal.slice(0, 7) >= dari && t.tanggal.slice(0, 7) <= sampai && !bawaan(t))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.nomor.localeCompare(b.nomor));

  const jumlahJenis = (jenis: JenisKas) => baris.filter((t) => t.jenis === jenis).reduce((n, t) => n + t.jumlah, 0);
  const masuk = jumlahJenis("masuk");
  const keluar = jumlahJenis("keluar");

  const kategori = new Map<string, { jenis: JenisKas; kategori: string; total: number }>();
  for (const t of baris) {
    const kunci = `${t.jenis}|${t.kategori}`;
    const ada = kategori.get(kunci) ?? { jenis: t.jenis, kategori: t.kategori, total: 0 };
    ada.total += t.jumlah;
    kategori.set(kunci, ada);
  }
  const perKategori = [...kategori.values()].sort((a, b) => (a.jenis === b.jenis ? b.total - a.total : a.jenis === "masuk" ? -1 : 1));

  return { saldoAwal, masuk, keluar, saldoAkhir: saldoAwal + masuk - keluar, perKategori, baris };
}

/** Cegah rumus CSV: teks berawalan = + - @ diberi petik. */
export function buatCsv(baris: (string | number)[][]): string {
  const sel = (v: string | number) => {
    const teks = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
    return `"${teks.replace(/"/g, '""')}"`;
  };
  return baris.map((b) => b.map(sel).join(",")).join("\n");
}

const AWALAN_BULAN: Record<string, number> = {
  jan: 1, feb: 2, peb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7,
  agu: 8, agt: 8, ags: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12,
};

/** Terima "2026-09", "09/2026", "Sep 2026"; dengan `tahun` juga "SEP". */
function bacaBulan(teks: string, tahunBawaan?: number): string | null {
  const t = teks.trim().toLowerCase();
  let m = t.match(/^(\d{4})[-/](\d{1,2})(?:-01)?$/);
  let tahun = 0;
  let bulan = 0;
  if (m) [tahun, bulan] = [Number(m[1]), Number(m[2])];
  else if ((m = t.match(/^(\d{1,2})[-/](\d{4})$/))) [tahun, bulan] = [Number(m[2]), Number(m[1])];
  else if ((m = t.match(/^([a-z]{3,})[\s-]+(\d{4})$/))) [tahun, bulan] = [Number(m[2]), AWALAN_BULAN[m[1].slice(0, 3)] ?? 0];
  else if (tahunBawaan && /^[a-z]{3,9}$/.test(t)) [tahun, bulan] = [tahunBawaan, AWALAN_BULAN[t.slice(0, 3)] ?? 0];
  if (tahun < 2020 || tahun > 2100 || bulan < 1 || bulan > 12) return null;
  return `${tahun}-${String(bulan).padStart(2, "0")}`;
}

export interface BarisImpor {
  pengurus_id: string;
  nim: string;
  nama: string;
  periode: string; // YYYY-MM
  jumlah: number;
}

export interface BarisImporSalah {
  baris: number;
  isi: string;
  alasan: string;
}

/** Koma di dalam petik tetap bagian teks. */
function pecahBaris(baris: string, pemisah: string): string[] {
  const sel: string[] = [];
  let teks = "";
  let petik = false;
  for (let i = 0; i < baris.length; i++) {
    const c = baris[i];
    if (c === '"') {
      if (petik && baris[i + 1] === '"') teks += baris[++i];
      else petik = !petik;
    } else if (c === pemisah && !petik) {
      sel.push(teks.trim());
      teks = "";
    } else teks += c;
  }
  sel.push(teks.trim());
  return sel;
}

const pemisahBaris = (s: string) => (s.includes("\t") ? "\t" : s.includes(";") ? ";" : ",");

/** Baris tidak kosong beserta nomor aslinya. */
function barisBerisi(teks: string) {
  return teks
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((isi, i) => ({ isi, nomor: i + 1 }))
    .filter((b) => b.isi.replace(/[\t;,\s]/g, ""));
}

const kataNama = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);

/** Sama persis, atau satu-satunya yang semua katanya cocok ("M. Irfan" = "Muhammad Irfan"). */
export function cocokkanNama<T extends { nama: string }>(nama: string, anggota: T[]): T | null {
  const cari = kataNama(nama);
  if (!cari.length) return null;
  const persis = anggota.filter((a) => kataNama(a.nama).join(" ") === cari.join(" "));
  if (persis.length === 1) return persis[0];

  const sama = (x: string, y: string) => x === y || (x.length === 1 && y.startsWith(x)) || (y.length === 1 && x.startsWith(y));
  const mirip = anggota.filter((a) => {
    const lain = kataNama(a.nama);
    const [pendek, panjang] = cari.length <= lain.length ? [cari, lain] : [lain, cari];
    // Inisial saja tidak cukup
    return pendek.every((k) => panjang.some((p) => sama(k, p))) && pendek.some((k) => k.length > 1 && panjang.includes(k));
  });
  return mirip.length === 1 ? mirip[0] : null;
}

const BELUM_BAYAR = ["", "-", "0", "belum"];
const SUDAH_BAYAR = ["lunas", "sudah", "v", "x", "✓", "✔", "1"];
const BARIS_JUMLAH = ["total", "jumlah", "total keseluruhan"];

export interface HasilImporRiwayat {
  valid: BarisImpor[];
  salah: BarisImporSalah[];
  /** Belum dipilih anggotanya. */
  takCocok: { nama: string; bulan: number }[];
  /** Cocok tapi tidak sama persis; perlu diperiksa. */
  mirip: { dari: string; ke: string }[];
  /** Dibayar sebagian; tidak ditandai lunas. */
  kurang: { nama: string; periode: string; jumlah: number }[];
  /** null bila berkas sudah bertahun. */
  tahun: number | null;
}

/** Dua bentuk: tabel (NIM/Nama + bulan) atau per baris (nim, bulan, jumlah). `petaNama`: id anggota atau "lewati". */
export function parseImporRiwayat(
  teks: string,
  anggota: Pick<AnggotaKas, "id" | "nim" | "nama">[],
  nominal: number,
  { tahun, petaNama = {} }: { tahun?: number; petaNama?: Record<string, string> } = {}
): HasilImporRiwayat {
  const hasil: HasilImporRiwayat = { valid: [], salah: [], takCocok: [], mirip: [], kurang: [], tahun: null };
  const baris = barisBerisi(teks).map((b) => ({ ...b, sel: pecahBaris(b.isi, pemisahBaris(b.isi)) }));
  if (!baris.length) return hasil;

  const namaBulan = (s: string) => bacaBulan(s, 2020) !== null;
  const iJudul = baris.findIndex((b) => {
    const kecil = b.sel.map((s) => s.toLowerCase());
    return (kecil.includes("nim") || kecil.includes("nama")) && b.sel.some(namaBulan);
  });

  const petaNim = new Map(anggota.map((a) => [a.nim.trim().toLowerCase(), a]));
  const terpakai = new Set<string>();
  const tambah = (orang: { id: string; nim: string; nama: string }, periode: string, jumlah: number, b: { nomor: number; isi: string }) => {
    const kunci = `${orang.id}|${periode}`;
    if (terpakai.has(kunci)) {
      hasil.salah.push({ baris: b.nomor, isi: b.isi, alasan: `Data ganda ${orang.nama} untuk ${labelBulan(periode)}` });
      return;
    }
    terpakai.add(kunci);
    hasil.valid.push({ pengurus_id: orang.id, nim: orang.nim, nama: orang.nama, periode, jumlah });
  };

  if (iJudul < 0) {
    for (const b of baris) {
      if (b.sel[0]?.toLowerCase() === "nim") continue;
      const tolak = (alasan: string) => hasil.salah.push({ baris: b.nomor, isi: b.isi, alasan });
      const orang = petaNim.get((b.sel[0] ?? "").toLowerCase());
      const periode = bacaBulan(b.sel[1] ?? "");
      if (!orang) tolak(`NIM "${b.sel[0] ?? ""}" tidak ada di data pengurus`);
      else if (!periode) tolak(`Bulan "${b.sel[1] ?? ""}" tidak dikenali`);
      else tambah(orang, periode, bacaJumlah(b.sel[2] ?? "") ?? nominal, b);
    }
    return hasil;
  }

  const judul = baris[iJudul].sel;
  // Tahun: pilihan pengguna, judul laporan, lalu tahun berjalan
  const tahunJudul = baris.slice(0, iJudul).map((b) => b.isi.match(/\b20\d{2}\b/)?.[0]).find(Boolean);
  const tahunPakai = tahun ?? Number(tahunJudul ?? tanggalHariIni().slice(0, 4));
  if (judul.some((j) => bacaBulan(j) === null && namaBulan(j))) hasil.tahun = tahunPakai;
  const kolomBulan = judul.map((j, i) => ({ i, bulan: bacaBulan(j, tahunPakai) })).filter((k) => k.bulan);
  const kecil = judul.map((j) => j.toLowerCase());
  const kolomNim = kecil.indexOf("nim");
  const kolomNama = kecil.indexOf("nama");
  const takCocok = new Map<string, number>();

  for (const b of baris.slice(iJudul + 1)) {
    const nim = kolomNim >= 0 ? (b.sel[kolomNim] ?? "") : "";
    const nama = kolomNama >= 0 ? (b.sel[kolomNama] ?? "") : "";
    if (BARIS_JUMLAH.includes(nama.toLowerCase()) || BARIS_JUMLAH.includes((b.sel[0] ?? "").toLowerCase()) || (!nim && !nama)) continue;

    let orang = nim ? petaNim.get(nim.toLowerCase()) : undefined;
    const jumlahBulan = kolomBulan.filter(({ i }) => !BELUM_BAYAR.includes((b.sel[i] ?? "").toLowerCase())).length;
    if (!orang && nim) {
      hasil.salah.push({ baris: b.nomor, isi: b.isi, alasan: `NIM "${nim}" tidak ada di data pengurus` });
      continue;
    }
    if (!orang) {
      const pilihan = petaNama[nama];
      if (pilihan === "lewati") continue;
      orang = anggota.find((a) => a.id === pilihan) ?? cocokkanNama(nama, anggota) ?? undefined;
      if (!orang) {
        // Tanpa pembayaran: tidak perlu dicocokkan
        if (jumlahBulan) takCocok.set(nama, jumlahBulan);
        continue;
      }
      if (!pilihan && jumlahBulan && kataNama(orang.nama).join(" ") !== kataNama(nama).join(" ")) {
        hasil.mirip.push({ dari: nama, ke: orang.nama });
      }
    }

    for (const { i, bulan } of kolomBulan) {
      const periode = bulan as string;
      const nilai = (b.sel[i] ?? "").toLowerCase();
      if (BELUM_BAYAR.includes(nilai)) continue;
      const angka = bacaJumlah(nilai);
      if (SUDAH_BAYAR.includes(nilai)) tambah(orang, periode, nominal, b);
      else if (angka === null) hasil.salah.push({ baris: b.nomor, isi: b.isi, alasan: `Isi "${b.sel[i]}" pada ${labelBulan(periode)} tidak dikenali` });
      else if (angka < nominal) hasil.kurang.push({ nama: orang.nama, periode, jumlah: angka });
      else tambah(orang, periode, angka, b);
    }
  }
  hasil.takCocok = [...takCocok].map(([nama, bulan]) => ({ nama, bulan }));
  return hasil;
}

export interface BarisTransaksi {
  tanggal: string;
  jenis: JenisKas;
  kategori: string;
  uraian: string;
  jumlah: number;
  metode: MetodeKas;
  pihak: string;
}

const tanggalSah = (tahun: number, bulan: number, hari: number): string | null => {
  const d = new Date(Date.UTC(tahun, bulan - 1, hari));
  return tahun >= 2020 && d.getUTCMonth() === bulan - 1 && d.getUTCDate() === hari ? d.toISOString().slice(0, 10) : null;
};
const selisihHari = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;

/** Hari lebih dulu; bila ambigu, ambil yang terdekat dengan baris sebelumnya dan tandai `diubah`. */
function bacaTanggal(teks: string, sebelum: string | null): { tanggal: string; diubah: boolean } | null {
  const t = teks.trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    const [, th, bl, hr] = m.map(Number);
    const asli = tanggalSah(th, bl, hr);
    const balik = tanggalSah(th, hr, bl);
    // Sel tanggal Excel dengan hari dan bulan tertukar
    if (asli && balik && sebelum && selisihHari(asli, sebelum) > 45 && selisihHari(balik, sebelum) <= 31) return { tanggal: balik, diubah: true };
    return asli ? { tanggal: asli, diubah: false } : null;
  }
  if (!(m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) return null;
  const [, a, b, th] = m.map(Number);
  const hariDulu = tanggalSah(th, b, a);
  const bulanDulu = tanggalSah(th, a, b);
  if (hariDulu && bulanDulu && hariDulu !== bulanDulu && sebelum && selisihHari(bulanDulu, sebelum) < selisihHari(hariDulu, sebelum)) {
    return { tanggal: bulanDulu, diubah: true };
  }
  const tanggal = hariDulu ?? bulanDulu;
  return tanggal ? { tanggal, diubah: false } : null;
}

/** Tanggal Saldo Awal bila ada baris lebih lama (terhitung dua kali), selain itu null. */
export function sebelumSaldoAwal(
  baru: Pick<BarisTransaksi, "tanggal" | "kategori">[],
  ada: Pick<KasTransaksi, "tanggal" | "kategori" | "dibatalkan_pada">[]
): string | null {
  const awal = [...ada.filter((t) => !t.dibatalkan_pada), ...baru].find((t) => t.kategori === "Saldo Awal")?.tanggal;
  return awal && baru.some((t) => t.tanggal < awal) ? awal : null;
}

// Baris ringkasan dari unduhan Laporan atau buku kas
const RINGKASAN = ["saldo awal periode", "total", "saldo akhir", "jumlah"];
const NAMA_KOLOM: Record<string, string> = { "uang masuk": "masuk", "uang keluar": "keluar", "kas masuk": "masuk", "kas keluar": "keluar", total: "saldo" };

export interface HasilImporTransaksi {
  valid: BarisTransaksi[];
  salah: BarisImporSalah[];
  peringatan: string[];
  /** Dari kolom TOTAL, bila ada. */
  saldoAwal: number | null;
  saldoBerkas: number | null;
}

/** Judul wajib tanggal + uraian, lalu jenis + jumlah atau masuk + keluar. Tanggal kosong (sel gabungan) ikut di atasnya. */
export function parseImporTransaksi(teks: string, hariIni: string): HasilImporTransaksi {
  const hasil: HasilImporTransaksi = { valid: [], salah: [], peringatan: [], saldoAwal: null, saldoBerkas: null };
  const baris = barisBerisi(teks);
  if (!baris.length) return hasil;

  const kepala = (s: string) => pecahBaris(s, pemisahBaris(s)).map((j) => NAMA_KOLOM[j.toLowerCase()] ?? j.toLowerCase());
  const iJudul = baris.findIndex((b) => {
    const j = kepala(b.isi);
    return j.includes("tanggal") && j.includes("uraian") && ((j.includes("masuk") && j.includes("keluar")) || (j.includes("jenis") && j.includes("jumlah")));
  });
  if (iJudul < 0) {
    hasil.salah.push({ baris: baris[0].nomor, isi: baris[0].isi, alasan: "Baris judul harus berisi tanggal, uraian, dan (jenis, jumlah) atau (masuk, keluar)" });
    return hasil;
  }

  const pemisah = pemisahBaris(baris[iJudul].isi);
  const judul = kepala(baris[iJudul].isi);
  const k = (nama: string) => judul.indexOf(nama);
  const duaKolom = k("masuk") >= 0 && k("keluar") >= 0;
  let sebelum: string | null = null;
  let saldo: number | null = null;

  for (const b of baris.slice(iJudul + 1)) {
    const sel = pecahBaris(b.isi, pemisah);
    const ambil = (nama: string) => sel[k(nama)] ?? "";
    const tolak = (alasan: string) => hasil.salah.push({ baris: b.nomor, isi: b.isi, alasan });
    const uraian = ambil("uraian");
    if (!ambil("tanggal") && (RINGKASAN.includes(uraian.toLowerCase()) || !uraian)) continue;

    let tanggal: string | null = sebelum;
    if (ambil("tanggal")) {
      const baca = bacaTanggal(ambil("tanggal"), sebelum);
      if (!baca) { tolak(`Tanggal "${ambil("tanggal")}" tidak dikenali`); continue; }
      tanggal = baca.tanggal;
      if (baca.diubah) hasil.peringatan.push(`Baris ${b.nomor}: tanggal "${ambil("tanggal")}" dibaca sebagai ${labelTanggal(tanggal)}`);
    }
    if (!tanggal) { tolak("Tanggal kosong dan tidak ada tanggal di atasnya"); continue; }
    sebelum = tanggal;

    let jenis: JenisKas;
    let jumlah: number | null;
    const kolomJenis = ambil("jenis").toLowerCase().replace("kas ", "");
    if (duaKolom) {
      const isiMasuk = !["", "-", "0"].includes(ambil("masuk"));
      const isiKeluar = !["", "-", "0"].includes(ambil("keluar"));
      if (isiMasuk === isiKeluar) { tolak("Isi tepat salah satu: masuk atau keluar"); continue; }
      jenis = isiMasuk ? "masuk" : "keluar";
      jumlah = bacaJumlah(ambil(jenis));
    } else {
      if (kolomJenis !== "masuk" && kolomJenis !== "keluar") { tolak(`Jenis "${ambil("jenis")}" harus masuk atau keluar`); continue; }
      jenis = kolomJenis;
      jumlah = bacaJumlah(ambil("jumlah"));
    }
    if (jumlah === null || jumlah > 1_000_000_000) { tolak("Jumlah bukan rupiah utuh antara 1 dan 1.000.000.000"); continue; }

    // Sebelum validasi: baris yang ditolak pun memindahkan uang
    const tertulis = bacaJumlah(ambil("saldo"));
    const gerak = jenis === "masuk" ? jumlah : -jumlah;
    if (tertulis !== null) {
      if (saldo === null) hasil.saldoAwal = tertulis - gerak;
      else if (saldo + gerak !== tertulis) {
        hasil.peringatan.push(
          `Baris ${b.nomor} (${labelTanggal(tanggal)}, ${uraian}): saldo tertulis ${formatRupiah(tertulis)}, seharusnya ${formatRupiah(saldo + gerak)}, selisih ${formatRupiah(tertulis - saldo - gerak)}`
        );
      }
      // Lanjut dari angka tertulis agar satu kesalahan dilaporkan sekali
      saldo = tertulis;
      hasil.saldoBerkas = tertulis;
    } else if (saldo !== null) saldo += gerak;

    if (tanggal > hariIni) { tolak("Tanggal berada di masa depan"); continue; }
    if (uraian.length < 3 || uraian.length > 300) { tolak(`Uraian "${uraian}" harus 3 sampai 300 karakter`); continue; }

    const daftar = jenis === "masuk" ? [...KATEGORI_KAS.masuk, "Iuran"] : KATEGORI_KAS.keluar;
    const teksKategori = ambil("kategori");
    let kategori = teksKategori ? daftar.find((x) => x.toLowerCase() === teksKategori.toLowerCase()) : "Lainnya";
    // "Uang Kas" = setoran iuran
    if (!teksKategori && jenis === "masuk" && /^(uang )?kas$/i.test(uraian)) kategori = "Iuran";
    if (!kategori) { tolak(`Kategori "${teksKategori}" tidak ada untuk kas ${jenis}`); continue; }
    const metode = ambil("metode").toLowerCase() || "tunai";
    if (metode !== "tunai" && metode !== "transfer") { tolak(`Metode "${ambil("metode")}" harus tunai atau transfer`); continue; }

    hasil.valid.push({ tanggal, jenis, kategori, uraian, jumlah, metode, pihak: ambil("pihak").slice(0, 120) });
  }
  return hasil;
}
