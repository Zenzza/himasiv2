// Logika murni fitur cek sertifikat. Hanya `import type` supaya bisa dites `node --test`.
import type { BarisSertifikat, HasilCek, IsianSertifikat, Pencarian, SertifikatPublik } from "../types/sertifikat";

const PANJANG = { nomor: 100, nama: 150, prestasi: 200, keterangan: 1000 };
const MAKS_PERMINTAAN = 1000;
const MAKS_GAMBAR = 2 * 1024 * 1024;
const JENIS_GAMBAR = ["image/jpeg", "image/png", "image/webp"];
const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function rapikanNomor(nilai: unknown): string | null {
  if (typeof nilai !== "string") return null;
  const nomor = nilai.trim();
  return nomor && nomor.length <= PANJANG.nomor ? nomor : null;
}

export function rapikanNama(nilai: unknown): string | null {
  if (typeof nilai !== "string") return null;
  const nama = nilai.replace(/\s+/g, " ").trim();
  return nama && nama.length <= PANJANG.nama ? nama : null;
}

export function bacaPermintaan(teks: string): Pencarian | null {
  if (teks.length > MAKS_PERMINTAAN) return null;
  let isi: { nomor?: unknown; nama?: unknown } | null;
  try {
    isi = JSON.parse(teks);
  } catch {
    return null;
  }
  if (isi?.nama === undefined) {
    const nomor = rapikanNomor(isi?.nomor);
    return nomor ? { nomor } : null;
  }
  const nama = isi.nomor === undefined ? rapikanNama(isi.nama) : null;
  return nama ? { nama } : null;
}

/** x-real-ip diisi Vercel; x-forwarded-for tidak dipakai. */
export function ambilIp(headers: Headers): string {
  // bentuk ::ffff:a.b.c.d akan dikelompokkan database sebagai satu /64 untuk semua IPv4
  return headers.get("x-real-ip")?.trim().replace(/^::ffff:(?=\d+\.)/i, "") ?? "";
}

export function parseTanggal(teks: string): string | null {
  const bersih = teks.trim();
  const iso = bersih.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  const lokal = bersih.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (!iso && !lokal) return null;
  const [tahun, bulan, hari] = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : [Number(lokal![3]), Number(lokal![2]), Number(lokal![1])];
  const uji = new Date(Date.UTC(tahun, bulan - 1, hari));
  const nyata = uji.getUTCMonth() === bulan - 1 && uji.getUTCDate() === hari;
  if (!nyata || tahun < 1970 || tahun > 2100) return null;
  return `${tahun}-${String(bulan).padStart(2, "0")}-${String(hari).padStart(2, "0")}`;
}

export function formatTanggalTerbit(iso: string): string {
  const [tahun, bulan, hari] = iso.split("-").map(Number);
  return BULAN[bulan - 1] ? `${hari} ${BULAN[bulan - 1]} ${tahun}` : iso;
}

export function periksaSertifikat(
  isi: IsianSertifikat
): { ok: true; data: BarisSertifikat } | { ok: false; alasan: string } {
  const gagal = (alasan: string) => ({ ok: false as const, alasan });

  const nomor = rapikanNomor(isi.nomor);
  if (!nomor) return gagal(`Nomor wajib diisi, maksimal ${PANJANG.nomor} karakter.`);
  const nama = rapikanNama(isi.nama);
  if (!nama) return gagal(`Nama wajib diisi, maksimal ${PANJANG.nama} karakter.`);
  const prestasi = isi.prestasi.trim();
  if (!prestasi || prestasi.length > PANJANG.prestasi) {
    return gagal(`Prestasi wajib diisi, maksimal ${PANJANG.prestasi} karakter.`);
  }
  const keterangan = isi.keterangan.trim();
  if (keterangan.length > PANJANG.keterangan) return gagal(`Keterangan maksimal ${PANJANG.keterangan} karakter.`);
  const tanggal_terbit = parseTanggal(isi.tanggal);
  if (!tanggal_terbit) return gagal("Tanggal tidak valid. Pakai DD/MM/YYYY atau YYYY-MM-DD.");

  return { ok: true, data: { nomor, nama, prestasi, keterangan: keterangan || null, tanggal_terbit } };
}

/**
 * Pemisah dideteksi per baris seperti impor DPT: tab, lalu titik koma, lalu koma.
 * Berbeda dari DPT, sel CSV berkutip dihormati karena nama bergelar mengandung koma.
 */
function pecahBaris(baris: string): string[] {
  const tanpaKutipan = baris.replace(/"[^"]*"/g, "");
  if (baris.includes("\t")) return baris.split("\t").map((s) => s.trim());
  const pemisah = tanpaKutipan.includes(";") ? ";" : ",";

  const sel: string[] = [];
  let isi = "";
  let berkutip = false;
  for (let i = 0; i < baris.length; i++) {
    const huruf = baris[i];
    if (berkutip) {
      if (huruf !== '"') isi += huruf;
      else if (baris[i + 1] === '"') isi += baris[++i];
      else berkutip = false;
    } else if (huruf === '"' && !isi.trim()) {
      berkutip = true;
      isi = "";
    } else if (huruf === pemisah) {
      sel.push(isi.trim());
      isi = "";
    } else {
      isi += huruf;
    }
  }
  sel.push(isi.trim());
  return sel;
}

export function parseImporSertifikat(teks: string): {
  valid: BarisSertifikat[];
  salah: { baris: number; isi: string; alasan: string }[];
} {
  const valid: BarisSertifikat[] = [];
  const salah: { baris: number; isi: string; alasan: string }[] = [];
  const terpakai = new Set<string>();

  // BOM ditambahkan Excel pada berkas CSV
  teks.replace(/^\uFEFF/, "").split(/\r?\n/).forEach((isi, i) => {
    // baris tidak di-trim: tab di ujung adalah kolom kosong, bukan spasi sisa
    const sel = pecahBaris(isi);
    if (sel.every((s) => !s)) return;
    if (i === 0 && ["nomor", "no", "nomor sertifikat"].includes(sel[0].toLowerCase())) return;

    const tolak = (alasan: string) => salah.push({ baris: i + 1, isi, alasan });
    if (sel.length < 5) return tolak("Kolom kurang: Nomor, Nama, Prestasi, Keterangan, Tanggal.");
    if (sel.slice(5).some(Boolean)) return tolak("Kolom lebih dari lima.");

    const [nomor, nama, prestasi, keterangan, tanggal] = sel;
    const hasil = periksaSertifikat({ nomor, nama, prestasi, keterangan, tanggal });
    if (!hasil.ok) return tolak(hasil.alasan);

    const kunci = hasil.data.nomor.toLowerCase();
    if (terpakai.has(kunci)) return tolak("Nomor ganda di dalam tempelan.");
    terpakai.add(kunci);
    valid.push(hasil.data);
  });

  return { valid, salah };
}

export function validasiGambar(file: { type: string; size: number }): string | null {
  if (!JENIS_GAMBAR.includes(file.type)) return "Gambar harus JPG, PNG, atau WEBP.";
  if (file.size > MAKS_GAMBAR) return "Ukuran gambar maksimal 2 MB.";
  return null;
}

export function filterCari(q: string): string | null {
  // tanpa tanda kutip dan backslash, nilai berkutip tidak bisa keluar menjadi filter lain
  const bersih = q.replace(/["\\]/g, "").trim();
  return bersih ? `nomor.ilike."%${bersih}%",nama.ilike."%${bersih}%"` : null;
}

export function hasilDariRespons(httpStatus: number, body: unknown): HasilCek {
  // 429/403 juga datang dari Vercel Firewall, yang jawabannya bukan JSON
  if (httpStatus === 429 || httpStatus === 403) return { status: "dibatasi" };
  const data = body as { status?: string; daftar?: SertifikatPublik[] } | null;
  if (httpStatus === 200 && data?.status === "ok" && data.daftar?.length) {
    return { status: "ok", daftar: data.daftar };
  }
  if (httpStatus === 200 && data?.status === "tidak_ditemukan") return { status: "tidak_ditemukan" };
  return { status: "gagal" };
}
