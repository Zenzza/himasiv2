// Pembaca .xlsx minimal tanpa pustaka: zip berisi XML, dibuka DecompressionStream.

const BUKAN_EXCEL = "Ini bukan berkas Excel .xlsx. Berkas .xls lama: simpan ulang sebagai .xlsx.";

async function bukaZip(data: Uint8Array): Promise<(nama: string) => Promise<string>> {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let akhir = data.length - 22;
  while (akhir >= 0 && v.getUint32(akhir, true) !== 0x06054b50) akhir--;
  if (akhir < 0) throw new Error(BUKAN_EXCEL);

  const isi = new Map<string, { metode: number; ukuran: number; posisi: number }>();
  let p = v.getUint32(akhir + 16, true);
  for (let i = v.getUint16(akhir + 10, true); i > 0; i--) {
    const panjangNama = v.getUint16(p + 28, true);
    const nama = new TextDecoder().decode(data.subarray(p + 46, p + 46 + panjangNama));
    isi.set(nama, { metode: v.getUint16(p + 10, true), ukuran: v.getUint32(p + 20, true), posisi: v.getUint32(p + 42, true) });
    p += 46 + panjangNama + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }

  return async (nama) => {
    const b = isi.get(nama);
    if (!b) return "";
    const mulai = b.posisi + 30 + v.getUint16(b.posisi + 26, true) + v.getUint16(b.posisi + 28, true);
    const mentah = data.slice(mulai, mulai + b.ukuran);
    if (b.metode === 0) return new TextDecoder().decode(mentah);
    const aliran = new Blob([mentah]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(aliran).text();
  };
}

const lepas = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

/** Teks berformat terpecah jadi beberapa <t>. */
const teksDari = (xml: string) => lepas([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));

function gayaTanggal(styles: string): Set<number> {
  const khusus = new Set<number>();
  for (const m of styles.matchAll(/<numFmt\s[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)) {
    // Buang teks harfiah dan warna sebelum mencari huruf tanggal
    if (/[ymd]/i.test(lepas(m[2]).replace(/"[^"]*"|\[[^\]]*\]|\\./g, ""))) khusus.add(Number(m[1]));
  }
  const gaya = styles.match(/<cellXfs[\s\S]*?<\/cellXfs>/)?.[0] ?? "";
  const hasil = new Set<number>();
  [...gaya.matchAll(/<xf\s[^>]*?>/g)].forEach((m, i) => {
    const id = Number(m[0].match(/numFmtId="(\d+)"/)?.[1] ?? 0);
    if ((id >= 14 && id <= 17) || id === 22 || khusus.has(id)) hasil.add(i);
  });
  return hasil;
}

const kolomKe = (huruf: string) => [...huruf].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

export async function bacaXlsx(data: Uint8Array): Promise<string[][]> {
  const ambil = await bukaZip(data);
  const rid = (await ambil("xl/workbook.xml")).match(/<sheet\s[^>]*r:id="([^"]+)"/)?.[1];
  const rels = await ambil("xl/_rels/workbook.xml.rels");
  const hubungan = [...rels.matchAll(/<Relationship\s[^>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${rid}"`));
  const target = hubungan?.match(/Target="([^"]+)"/)?.[1] ?? "worksheets/sheet1.xml";
  const lembar = await ambil(target.startsWith("/") ? target.slice(1) : `xl/${target}`);
  if (!lembar) throw new Error(BUKAN_EXCEL);

  const bersama = [...(await ambil("xl/sharedStrings.xml")).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => teksDari(m[1]));
  const tanggal = gayaTanggal(await ambil("xl/styles.xml"));

  const baris: string[][] = [];
  for (const [, isiBaris] of lembar.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)) {
    const sel: string[] = [];
    for (const [, atribut, isi = ""] of isiBaris.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const kolom = kolomKe(atribut.match(/r="([A-Z]+)/)?.[1] ?? "A");
      const tipe = atribut.match(/t="(\w+)"/)?.[1];
      const nilai = isi.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? "";
      let teks = "";
      if (tipe === "s") teks = bersama[Number(nilai)] ?? "";
      else if (tipe === "inlineStr") teks = teksDari(isi);
      else if (tipe === "str" || tipe === "e") teks = lepas(nilai);
      else if (nilai !== "") {
        const angka = Number(nilai);
        // Nomor seri Excel: hari sejak 30 Desember 1899
        teks = tanggal.has(Number(atribut.match(/s="(\d+)"/)?.[1] ?? -1))
          ? new Date(Date.UTC(1899, 11, 30) + Math.floor(angka) * 86400000).toISOString().slice(0, 10)
          : String(angka);
      }
      while (sel.length < kolom) sel.push("");
      sel[kolom] = teks;
    }
    if (sel.some((s) => s.trim())) baris.push(sel);
  }
  return baris;
}

export function barisKeTsv(baris: string[][]): string {
  return baris.map((b) => b.map((s) => (s ?? "").replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n");
}
