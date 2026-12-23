// Membaca data surat masuk dari baris teksnya. Murni teks, tanpa berkas atau browser, supaya bisa diuji di Node.
import type { KodeJenisSurat } from "../types/persuratan";

/** Potongan teks yang dipisah celah lebar pada satu baris; x adalah jarak dari tepi kiri. */
export interface Potongan {
  teks: string;
  x: number;
}
export type Baris = Potongan[];

export interface DataSurat {
  pengirim: string | null;
  nomor: string | null;
  perihal: string | null;
  /** YYYY-MM-DD */
  tanggal: string | null;
  kodeJenis: KodeJenisSurat | null;
}

export interface PotonganHalaman {
  teks: string;
  x: number;
  y: number;
  lebar: number;
  tinggi: number;
}

/** Menyusun potongan teks berposisi menjadi baris; celah lebih dari dua tinggi huruf memisahkan kolom. */
export function susunBaris(potongan: PotonganHalaman[]): Baris[] {
  const kelompok: PotonganHalaman[][] = [];
  for (const p of potongan.filter((p) => p.teks.trim()).sort((a, b) => a.y - b.y)) {
    const baris = kelompok.at(-1);
    if (baris && Math.abs(p.y - baris[0].y) < Math.min(p.tinggi, baris[0].tinggi) / 2) baris.push(p);
    else kelompok.push([p]);
  }
  return kelompok.map((isi) => {
    const baris: Baris = [];
    let akhir = 0;
    for (const p of isi.sort((a, b) => a.x - b.x)) {
      const celah = p.x - akhir;
      const kini = baris.at(-1);
      if (!kini || celah > p.tinggi * 2) baris.push({ teks: p.teks.trim(), x: p.x });
      else kini.teks += (celah > p.tinggi * 0.15 ? " " : "") + p.teks.trim();
      akhir = p.x + p.lebar;
    }
    return baris;
  });
}

const BULAN = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "sep", "okt", "nov", "des"];
const NAMA_BULAN =
  "(?:januari|februari|pebruari|maret|april|mei|juni|juli|agustus|september|oktober|november|nopember|desember|(?:jan|feb|mar|apr|jun|jul|agu|agt|sept?|okt|nov|nop|des)\\.?)";
const TANGGAL = `(\\d{1,2})(?:\\s+(${NAMA_BULAN})\\s+|[-/.](\\d{1,2})[-/.])(\\d{4})`;
/** Tanggal di ujung baris, dengan atau tanpa kota di depannya. */
const TANGGAL_KOTA = new RegExp(`(\\p{L}[\\p{L} .'-]{2,30}?)?,?\\s*(?<!\\d)${TANGGAL}\\s*$`, "iu");
const TANGGAL_BERLABEL = new RegExp(`^\\s*(?:pada\\s+)?(?:tanggal|tgl\\.?)\\s*[:;]?\\s*${TANGGAL}\\s*$`, "iu");
const DITETAPKAN = /^\s*(?:ditetapkan|dikeluarkan|dibuat)\s+(?:di\b|pada\b)/i;
const KOTA = /^\p{L}[\p{L} .'-]{2,30}$/u;
const BUKAN_KOTA =
  /\b(?:hari|senin|selasa|rabu|kamis|jum['’]?at|sabtu|minggu|tanggal|tgl|pukul|sampai|hingga|mulai|lahir|aula|gedung|ruang|lapangan)\b/i;
const RINCIAN_ACARA = /^\s*(?:hari|waktu|pukul|jam|tempat|lokasi|acara)\b/i;
/** Awal isi surat: sesudahnya, nomor dan tanggal biasanya milik surat lain atau acara. */
const AWAL_BADAN = /^\s*(?:dengan\s+(?:segala\s+)?hormat|assalam|salam\b|menimbang|berdasarkan|sehubungan|menindaklanjuti|bersama\s+ini|(?:saya\s+)?yang\s+bertanda\s*tangan)/i;

const NOMOR = /^\s*(?:nomor|no)\.?(?:\s+surat)?\s*[:;]\s*(.*)$/i;
const PERIHAL = /^\s*(?:perihal|hal)\.?\s*[:;]\s*(.*)$/i;
const BUKAN_LEMBAGA = /^\s*(?:ketua|wakil|bendahara|bapak|ibu|saudara|mengetahui|menyetujui|hormat|di\b)/i;
const AWAL_ISI = /^\s*(?:lampiran|kepada|yth\b|surat\s+\p{L}+|undangan\s*$|keputusan\s*$)/iu;
const BUKAN_LANJUTAN = /^\s*(?:kepada|yth\b|lampiran|di\b|dengan hormat|assalam|nomor|no\b|tanggal|salam)/i;
const AKHIR_JUDUL = /^\s*(?:ketua|rektor|dekan|direktur|kepala|menimbang|mengingat|dengan|atas|bismillah)/i;
const ALAMAT = /\b(?:jl|jln|jalan|telp|telepon|fax|hp|e-?mail|website|sekretariat|alamat|kode pos)\b|@|www\.|https?:|\b\d{5}\b|^\s*(?:kampus|komplek|kompleks|gedung|lantai)\b/i;

const KATEGORI: [KodeJenisSurat, RegExp][] = [
  ["SU", /(?<!-)\bundangan|mengundang/i],
  ["SPp", /peminjaman|pinjam/i],
  ["SPm", /\bdana\b|sponsor|proposal|donasi/i],
  ["SM", /dispensasi|\bizin\b|\bijin\b/i],
  ["MoU", /kerja\s?sama|kemitraan|\bmou\b/i],
  ["SK", /keputusan/i],
  ["SKt", /keterangan/i],
  ["SPb", /pemberitahuan|himbauan|imbauan|edaran|pengumuman/i],
  ["ST", /\btugas|penugasan/i],
];

const KATA_KECIL = /^(?:dan|di|ke|dari|untuk|yang|atau)$/i;
const SINGKATAN = new Set(
  "ISB STMIK STT HIMASI BEM DPM MPM UKM HMI PMII KNPI PMR OSIS MPK SD SMP SMA SMK MA MAN SMAN SMKN SMPN PT CV RT RW RI".split(" ")
);

const teksBaris = (b: Baris) => b.map((p) => p.teks.trim()).join("  ");
/** Nilai berhenti di celah lebar: di kanannya biasanya tanggal atau alamat. */
const sebelumCelah = (t: string) => t.trim().split(/\s{2,}/)[0].trim();

function isoTanggal(hari: string, bulan: string, tahun: string): string | null {
  const b = /^\d/.test(bulan)
    ? Number(bulan) - 1
    : BULAN.indexOf(bulan.slice(0, 3).toLowerCase().replace("agt", "agu").replace("nop", "nov").replace("peb", "feb"));
  const d = new Date(Date.UTC(Number(tahun), b, Number(hari)));
  if (b < 0 || d.getUTCMonth() !== b || d.getUTCDate() !== Number(hari)) return null;
  return d.toISOString().slice(0, 10);
}

/** "Kota, 7 November 2026" yang berdiri sendiri di barisnya, atau di kanan baris Nomor, Lampiran, dan sejenisnya. */
function tanggalBerkota(t: string, diKepala: boolean, bolehTanpaKota = false): string | null {
  const m = t.match(TANGGAL_KOTA);
  if (!m) return null;
  const [, namaKota = "", hari, bulan, angka, tahun] = m;
  const kiri = t.slice(0, (m.index ?? 0) + namaKota.length);
  const bagian = NOMOR.test(t) ? ["nomor", namaKota] : kiri.trim().split(/\s{2,}/);
  const kota = (bagian.at(-1) ?? "").replace(/^.*\s{2,}/, "").trim();
  const depan = bagian.slice(0, -1).join(" ");
  if (kota ? !KOTA.test(kota) || BUKAN_KOTA.test(kota) : !bolehTanpaKota || !!angka) return null;
  if (depan && (!diKepala || !/^(?:nomor|no|lamp|lampiran|hal|perihal|sifat|kepada|yth)\b/i.test(depan) || /^(?:hal|perihal)\W*$/i.test(depan)))
    return null;
  return isoTanggal(hari, bulan ?? angka, tahun);
}

function bacaTanggal(teks: string[], badan: number): string | null {
  const adaBadan = badan < teks.length;
  const pertama = (cari: (t: string, i: number) => string | null) => teks.map(cari).find(Boolean) ?? null;
  const berlabel = (t: string) => {
    const m = t.match(TANGGAL_BERLABEL);
    return m && isoTanggal(m[1], m[2] ?? m[3], m[4]);
  };
  return (
    pertama((t, i) => (i < badan ? tanggalBerkota(t, true, adaBadan) : null)) ??
    pertama((t, i) => {
      if (DITETAPKAN.test(t)) {
        const m = t.match(new RegExp(`${TANGGAL}\\s*$`, "iu"));
        return m && isoTanggal(m[1], m[2] ?? m[3], m[4]);
      }
      return teks.slice(Math.max(0, i - 2), i).some((s) => DITETAPKAN.test(s)) ? berlabel(t) : null;
    }) ??
    // tempat dan tanggal di atas tanda tangan
    teks.slice(badan).map((t) => tanggalBerkota(t, false)).findLast(Boolean) ??
    pertama((t, i) =>
      i < badan && !/^\s*pada/i.test(t) && ![teks[i - 1], teks[i + 1]].some((s) => RINCIAN_ACARA.test(s ?? "")) ? berlabel(t) : null
    )
  );
}

function bacaNomor(teks: string[]): string | null {
  for (const t of teks) {
    const nilai = t.match(NOMOR)?.[1];
    if (nilai === undefined) continue;
    const nomor = sebelumCelah(nilai)
      .replace(new RegExp(`\\s+(?:\\p{L}[\\p{L} .'-]*,?\\s*)?${TANGGAL}.*$`, "iu"), "")
      .replace(/\s*\/\s*/g, "/")
      // sesudah potongan bergaris miring yang terakhir bukan lagi nomor
      .replace(/(\/[^\s/]*)\s[^/]*$/, "$1")
      .replace(/[\s,;.]+$/, "");
    // "...../BEM/XI/2026" belum diisi: angka tahunnya saja tidak cukup
    if (/\d/.test(nomor.replace(/\b(?:19|20)\d{2}$/, "")) && !/\.{3}|…|_{2}/.test(nomor)) return nomor;
  }
  return null;
}

/** Pengenalan gambar sering membaca bulan Romawi "XI" sebagai "X1". Hanya untuk nomor yang berasal dari gambar. */
export function rapikanNomorGambar(nomor: string): string {
  const rapi = nomor
    .split("/")
    .map((b) => {
      const romawi = b.replace(/[1l|]/g, "I");
      return /[XVI]/.test(b) && /^(?:I{1,3}|IV|VI{0,3}|IX|XI{0,2})$/.test(romawi) ? romawi : b;
    })
    .join("/");
  return rapi.includes(")") ? rapi : rapi.replace("(", "");
}

function bacaPerihal(baris: Baris[], teks: string[]): string | null {
  const i = teks.findIndex((t) => PERIHAL.test(t));
  if (i < 0) return null;
  const bagian = [sebelumCelah(teks[i].match(PERIHAL)?.[1] ?? "")];
  const [label, ...lain] = baris[i];
  const k = PERIHAL.exec(label.teks)?.[1] ? -1 : lain.findIndex((p) => /[\p{L}\d]/u.test(p.teks));
  const nilai = lain[k]?.x;
  const kananX = lain[k + 1]?.x ?? Infinity;
  const geser = nilai === undefined ? 0 : (nilai - label.x) * 0.4;
  // baris lanjutan dimulai di dekat awal nilainya, bukan di kolom kanan; di Word (tanpa posisi) lanjutan tidak dicari
  const [min, maks] = nilai === undefined ? [label.x + 30, kananX - 5] : [nilai - geser, Math.min(nilai + geser, kananX - 5)];
  for (const j of [i + 1, i + 2]) {
    const x = baris[j]?.[0].x;
    if (x === undefined || nilai === label.x || x < min || x > maks) break;
    if (BUKAN_LANJUTAN.test(teks[j]) || /[:;]/.test(teks[j].slice(0, 15)) || TANGGAL_KOTA.test(teks[j])) break;
    bagian.push(sebelumCelah(teks[j]));
  }
  return bagian.filter(Boolean).join(" ").replace(/\s+/g, " ") || null;
}

function hurufJudul(t: string): string {
  if (t !== t.toUpperCase()) return t;
  return t
    .split(" ")
    .map((k, i) => {
      if (SINGKATAN.has(k.replace(/[^A-Z]/g, ""))) return k;
      if (i && KATA_KECIL.test(k)) return k.toLowerCase();
      return k.toLowerCase().replace(/\p{L}/u, (h) => h.toUpperCase());
    })
    .join(" ");
}

function bacaPengirim(teks: string[]): string | null {
  const batas = teks.findIndex((t) =>
    [NOMOR, PERIHAL, AWAL_ISI, AWAL_BADAN, BUKAN_LEMBAGA, TANGGAL_KOTA].some((pola) => pola.test(t))
  );
  if (batas < 1) return null;
  const kop = teks.slice(0, batas);
  // sesudah alamat tidak ada lagi nama lembaga
  const alamat = kop.findIndex((t, i) => i > 0 && ALAMAT.test(t));
  const nama = kop
    .slice(0, alamat < 0 ? undefined : alamat)
    .map((t) => t.replace(/\s+/g, " ").trim())
    .filter((t) => {
      const huruf = t.match(/[\p{L} ]/gu)?.length ?? 0;
      // logo yang ikut terbaca sebagai huruf acak tidak punya kata utuh
      return !ALAMAT.test(t) && /\p{L}{4,}/u.test(t) && huruf / t.length > 0.8;
    })
    .filter((t, i, semua) => semua.findIndex((u) => u.toLowerCase() === t.toLowerCase()) === i)
    // kop disusun dari lembaga induk ke pengirimnya
    .slice(-3)
    .map(hurufJudul);
  return nama.join(", ") || null;
}

/** Surat keputusan tidak punya baris Perihal; judulnya ada di bawah kata TENTANG. */
function bacaJudulKeputusan(teks: string[]): { judul: string; jenis: string } | null {
  const i = teks.findIndex((t) => /^\s*tentang\s*:?\s*$/i.test(t));
  if (i < 0 || !teks[i + 1]) return null;
  const judul = [teks[i + 1]];
  for (const t of teks.slice(i + 2, i + 4)) {
    if (t !== t.toUpperCase() || judul[0] !== judul[0].toUpperCase() || AKHIR_JUDUL.test(t)) break;
    judul.push(t);
  }
  return { judul: hurufJudul(judul.join(" ").replace(/\s+/g, " ").trim()), jenis: teks.slice(Math.max(0, i - 3), i).join(" ") };
}

function bacaKategori(perihal: string | null): KodeJenisSurat | null {
  if (!perihal) return null;
  const cocok = KATEGORI.map(([kode, pola]) => ({ kode, di: perihal.search(pola) })).filter((k) => k.di >= 0);
  return cocok.sort((a, b) => a.di - b.di)[0]?.kode ?? "LAIN";
}

/** Data yang tidak ditemukan bernilai null; tidak ada yang ditebak. */
export function bacaDataSurat(baris: Baris[]): DataSurat {
  const isi = baris.filter((b) => b.some((p) => p.teks.trim()));
  const teks = isi.map(teksBaris);
  const awalBadan = teks.findIndex((t) => AWAL_BADAN.test(t));
  const badan = awalBadan < 0 ? teks.length : awalBadan;
  const berlabel = bacaPerihal(isi.slice(0, badan), teks.slice(0, badan));
  const keputusan = berlabel ? null : bacaJudulKeputusan(teks);
  const perihal = berlabel ?? keputusan?.judul ?? null;
  return {
    pengirim: bacaPengirim(teks),
    nomor: bacaNomor(teks.slice(0, badan)),
    perihal,
    tanggal: bacaTanggal(teks, badan),
    kodeJenis: bacaKategori(keputusan ? `${keputusan.jenis} ${perihal}` : perihal),
  };
}
