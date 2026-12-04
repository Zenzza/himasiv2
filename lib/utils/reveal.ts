/** Logika murni layar pengumuman. Sengaja tanpa impor agar bisa dites langsung dengan node. */

export interface CalonHasil {
  id: string;
  no: number;
  nama: string;
  foto: string | null;
  suara: number;
  kosong: boolean;
  visi?: string | null;
  misi?: string | null;
}

export function isKotakKosong(nama: string, foto?: string | null): boolean {
  return !foto && nama.toLowerCase().includes("kotak kosong");
}

export function tentukanHasil(calon: CalonHasil[]) {
  const maks = Math.max(0, ...calon.map((c) => c.suara));
  const juara = maks > 0 ? calon.filter((c) => c.suara === maks) : [];
  return {
    maks,
    juara,
    seri: juara.length > 1,
    kosong: juara.length === 1 && juara[0].kosong,
    nihil: maks === 0,
  };
}

export function persen(suara: number, total: number): string {
  return total > 0 ? `${((suara / total) * 100).toFixed(1).replace(".", ",")}%` : "0%";
}

/** Suara tiap calon disebar merata supaya kejar-kejarannya terasa; jumlah akhir tetap persis. */
export function urutanSurat(calon: CalonHasil[], acak: () => number = Math.random): string[] {
  return calon
    .flatMap((c) => Array.from({ length: c.suara }, (_, i) => ({ id: c.id, k: (i + acak()) / c.suara })))
    .sort((a, b) => a.k - b.k)
    .map((s) => s.id);
}

/** Ukuran turus (px desain) agar semua muat di satu baris; bila tetap tidak, 1 coretan = `per` suara. */
export function paskanTurus(maks: number, lebar: number, tinggi: number) {
  const kelompok = Math.ceil(maks / 5);
  const muat = (t: number) =>
    Math.max(1, Math.floor((lebar + 12) / (t + 12)) * Math.floor((tinggi + 4) / (t * 1.07 + 4)));
  let ukuran = 30;
  while (ukuran > 16 && muat(ukuran) < kelompok) ukuran--;
  return { ukuran, per: Math.max(1, Math.ceil(kelompok / muat(ukuran))) };
}

/** Jeda sebelum surat ke-`n` dicatat: lambat di awal dan enam terakhir, cepat di tengah. */
export function jedaSurat(n: number, sisa: number, total: number) {
  if (sisa <= 6) return { ms: 900, lambat: true };
  if (n < 4) return { ms: 650, lambat: true };
  return { ms: Math.max(Math.min(28, 12000 / total), 260 - n * 8), lambat: false };
}
