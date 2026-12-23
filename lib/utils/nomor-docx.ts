// Mengisi baris "Nomor :" yang kosong di surat Word (.docx).
// Bekerja pada teks XML, bukan DOM: bagian surat lain tidak berubah satu huruf pun, dan bisa diuji di Node.

export type HasilIsi = { status: "ok"; xml: string } | { status: "tidak_ada" } | { status: "terisi" };

interface Run {
  buka: string;
  rPr: string;
}

/** Satu karakter teks dan letak asalnya di XML. Tab dan ganti baris dibaca dari elemennya. */
interface Huruf {
  c: string;
  a: number;
  b: number;
  run: Run;
  /** Letak tag <w:t> pembungkus; null untuk elemen (tab, ganti baris). */
  t: { a: number; b: number } | null;
}

interface Paragraf {
  a: number;
  /** Akhir tag pembuka <w:p>, dan awal isi (sesudah w:pPr bila ada). */
  buka: number;
  isi: number;
  tertutup: boolean;
  tabKhusus: boolean;
  huruf: Huruf[];
  sel: Sel | null;
  diKotak: boolean;
}

interface Baris {
  p: Paragraf;
  huruf: Huruf[];
  /** Karakter ganti baris sebelum baris ini; null untuk baris pertama paragraf. */
  sebelum: Huruf | null;
}

interface Sel {
  tabel: Sel[][];
  tr: Sel[];
  paragraf: Paragraf[];
}

interface Suntingan {
  a: number;
  b: number;
  ganti: string;
}

const TOKEN = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([\w:.-]+)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>|[^<]+/g;
const ENTITAS = /&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));|[\s\S]/gi;
const NAMA_ENTITAS: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const KOSONG = /[\s.…_]/;
const BULAN = "(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)";
// "Pangkalpinang, 22 Desember 2026", tanpa koma, tanpa kota, atau diawali "Tanggal :"; bukan "12 Tahun 2012"
const TANGGAL = new RegExp(
  `^\\p{L}[\\p{L} .'-]*,|^(?:\\p{L}[\\p{L} '-]*\\s)?[\\d.…_]{1,8}\\s+${BULAN}\\s+[\\d.…_]+|^(?:tanggal|tgl)\\.?\\s*:`,
  "iu"
);
// isi sel di kanan yang memang nomor: diawali angka, atau potongan bergaris miring yang berakhir tahun
const MIRIP_NOMOR = /^\s*(?:\d|\S*\/\S*\/\S*\d{4}\b)/;
const T_BUKA = '<w:t xml:space="preserve">';

const bersihkanXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const gabung = (h: Huruf[]) => h.map((x) => x.c).join("");

function bacaParagraf(xml: string): Paragraf[] {
  const semua: Paragraf[] = [];
  const paragraf: Paragraf[] = [];
  const run: Run[] = [];
  const tbl: Sel[][][] = [];
  const tr: Sel[][] = [];
  const sel: Sel[] = [];
  const elemen: string[] = [];
  /** Lebih dari nol selama berada di teks yang dihapus atau dipindah lewat Track Changes. */
  let dihapus = 0;
  let awalPPr = -1;
  let awalRPr = -1;
  let t: { a: number; b: number } | null = null;

  for (const m of xml.matchAll(TOKEN)) {
    const a = m.index;
    const b = a + m[0].length;
    const nama = m[2];
    if (!nama) {
      if (t && !dihapus && m[0][0] !== "<") {
        for (const e of m[0].matchAll(ENTITAS)) {
          const c = e[3]
            ? NAMA_ENTITAS[e[3].toLowerCase()]
            : e[1] || e[2]
              ? String.fromCodePoint(parseInt(e[1] || e[2], e[1] ? 16 : 10))
              : e[0];
          paragraf.at(-1)?.huruf.push({ c, a: a + e.index, b: a + e.index + e[0].length, run: run.at(-1)!, t });
        }
      }
      continue;
    }

    const tutup = m[1] === "/";
    const tunggal = m[4] === "/";
    const induk = elemen.at(-1);
    if (tutup) elemen.pop();
    else if (!tunggal) elemen.push(nama);
    if (nama === "w:del" || nama === "w:moveFrom") dihapus += tunggal ? 0 : tutup ? -1 : 1;

    if (nama === "w:p") {
      if (tutup) paragraf.pop();
      else {
        // paragraf di kotak teks tidak ikut sel tabel yang memuat kotaknya
        const diKotak = elemen.lastIndexOf("w:txbxContent") > elemen.lastIndexOf("w:tc");
        const induknya = diKotak ? null : (sel.at(-1) ?? null);
        const p: Paragraf = { a, buka: b, isi: b, tertutup: tunggal, tabKhusus: false, huruf: [], sel: induknya, diKotak };
        semua.push(p);
        p.sel?.paragraf.push(p);
        if (!tunggal) paragraf.push(p);
      }
    } else if (nama === "w:pPr" && induk === (tutup ? "w:pPr" : "w:p")) {
      const p = paragraf.at(-1);
      if (p && tunggal) p.isi = b;
      else if (!tutup) awalPPr = a;
      else if (p) {
        p.isi = b;
        p.tabKhusus = xml.slice(awalPPr, b).includes("<w:tabs>");
      }
    } else if (nama === "w:r" && !tunggal) {
      if (tutup) run.pop();
      else run.push({ buka: m[0], rPr: "" });
    } else if (nama === "w:rPr" && !tunggal) {
      if (!tutup && induk === "w:r") awalRPr = a;
      else if (tutup && elemen.at(-1) === "w:r") run.at(-1)!.rPr = xml.slice(awalRPr, b);
    } else if (nama === "w:t") {
      t = tutup || tunggal || !run.length ? null : { a, b };
    } else if (induk === "w:r" && !tutup && !dihapus && /^w:(tab|ptab|br|cr)$/.test(nama)) {
      paragraf.at(-1)?.huruf.push({ c: /b$/.test(nama) ? "\t" : "\n", a, b, run: run.at(-1)!, t: null });
    } else if (nama === "w:tbl" && !tunggal) {
      if (tutup) tbl.pop();
      else tbl.push([]);
    } else if (nama === "w:tr" && !tunggal) {
      if (tutup) tr.pop();
      else {
        const baris: Sel[] = [];
        tbl.at(-1)?.push(baris);
        tr.push(baris);
      }
    } else if (nama === "w:tc" && !tunggal) {
      if (tutup) sel.pop();
      else {
        const s: Sel = { tabel: tbl.at(-1) ?? [], tr: tr.at(-1) ?? [], paragraf: [] };
        s.tr.push(s);
        sel.push(s);
      }
    }
  }
  return semua;
}

function pecahBaris(p: Paragraf): Baris[] {
  const hasil: Baris[] = [{ p, huruf: [], sebelum: null }];
  for (const h of p.huruf) {
    if (h.c === "\n") hasil.push({ p, huruf: [], sebelum: h });
    else hasil.at(-1)!.huruf.push(h);
  }
  return hasil;
}

const barisSel = (s: Sel | undefined) => s?.paragraf.flatMap(pecahBaris) ?? [];

/** Kolom label yang sudah memuat nilainya sendiri ("Lampiran : -"): nomor juga di kolom itu, bukan di kanannya. */
const kolomBernilai = (s: Sel | null, kolom: number) =>
  !!s?.tabel.some((tr) => barisSel(tr[kolom]).some((b) => /:[\s.…_]*[^\s.…_]/.test(gabung(b.huruf))));

type Tempat = { baris: Baris; dari: number; label: Huruf } | "terisi" | null;

/** Keadaan teks setelah titik dua: kosong, kosong dengan tanggal di kanannya, atau sudah terisi. */
function keadaan(huruf: Huruf[]): { sisa: number; status: "kosong" | "tanggal" | "terisi" } {
  const i = huruf.findIndex((h) => !KOSONG.test(h.c));
  if (i < 0) return { sisa: huruf.length, status: "kosong" };
  return { sisa: i, status: TANGGAL.test(gabung(huruf.slice(i))) ? "tanggal" : "terisi" };
}

/** Mencari tempat nomor untuk satu baris; di tabel, label, titik dua, dan nilai bisa berada di sel yang berurutan. */
function cariTempat(baris: Baris, ke: number): Tempat {
  const teks = gabung(baris.huruf);
  const label = baris.huruf.find((h) => !/\s/.test(h.c));
  if (!label) return null;
  const tr = baris.p.sel?.tr ?? [];
  let i = baris.p.sel ? tr.indexOf(baris.p.sel) : 0;
  let di = baris;
  let dari = teks.match(/^\s*nomor\s*:/i)?.[0].length ?? 0;

  if (!dari) {
    if (!/^\s*nomor\s*$/i.test(teks)) return null;
    di = barisSel(tr[++i])[ke];
    dari = di ? (gabung(di.huruf).match(/^\s*:/)?.[0].length ?? 0) : 0;
    if (!dari) return null;
  }

  const setelah = keadaan(di.huruf.slice(dari));
  if (setelah.status === "terisi") return "terisi";
  if (setelah.status === "kosong" && !kolomBernilai(baris.p.sel, i)) {
    const nilai = barisSel(tr[i + 1])[ke];
    if (nilai) {
      const { status } = keadaan(nilai.huruf);
      if (status === "kosong") return { baris: nilai, dari: 0, label };
      // sel di kanan bisa berisi tulisan lain (tanggal, alamat tujuan): nomor tetap di sel ini
      if (status === "terisi" && MIRIP_NOMOR.test(gabung(nilai.huruf))) return "terisi";
    }
  }
  return { baris: di, dari, label };
}

function runNomor(nomor: string, label: Run, depan: string, belakang: string): string {
  const rPr = label.rPr.replace(/<w:rPrChange[\s\S]*?<\/w:rPrChange>/g, "");
  const ambil = (nama: string) => rPr.match(new RegExp(`<w:${nama}(?:\\s[^>]*)?/>`))?.[0] ?? "";
  const font = ["ascii", "hAnsi", "eastAsia", "cs"].map((k) => `w:${k}="Times New Roman"`).join(" ");
  const spasi = (s: string) => (s ? `${T_BUKA}${s}</w:t>` : "");
  // caps dimatikan supaya kode seperti SPp dan MoU tidak menjadi huruf besar semua
  return (
    `<w:r><w:rPr><w:rFonts ${font}/>${ambil("b")}${ambil("bCs")}<w:caps w:val="0"/>` +
    `<w:sz w:val="24"/><w:szCs w:val="24"/>${ambil("u")}</w:rPr>` +
    `${spasi(depan)}<w:t>${bersihkanXml(nomor)}</w:t>${spasi(belakang)}</w:r>`
  );
}

/** Menyisipkan run baru tepat setelah satu karakter, dengan memecah run asalnya bila perlu. */
function sisipSetelah(xml: string, h: Huruf, sisipan: string): Suntingan[] {
  const di = (pos: number, ganti: string) => ({ a: pos, b: pos, ganti });
  const lanjut = `${h.run.buka}${h.run.rPr}`;
  let pos = h.b;
  if (h.t && !xml.startsWith("</w:t>", pos)) {
    const hasil = [di(pos, `</w:t></w:r>${sisipan}${lanjut}${T_BUKA}`)];
    // potongan depan kini bisa berakhir spasi; tanpa penanda ini Word membuangnya
    if (!xml.slice(h.t.a, h.t.b).includes("xml:space")) hasil.unshift({ ...h.t, ganti: T_BUKA });
    return hasil;
  }
  if (h.t) pos += "</w:t>".length;
  if (xml.startsWith("</w:r>", pos)) return [di(pos + "</w:r>".length, sisipan)];
  return [di(pos, `</w:r>${sisipan}${lanjut}`)];
}

function isiBaris(xml: string, { baris, dari, label }: Exclude<Tempat, "terisi" | null>, nomor: string): Suntingan[] {
  const { p } = baris;
  const setelah = baris.huruf.slice(dari);
  const { sisa, status } = keadaan(setelah);
  const celah = setelah.slice(0, sisa);
  const spasi = celah.filter((h) => /\s/.test(h.c));
  const buang = new Set(celah.filter((h) => !/\s/.test(h.c)));
  let jangkar: Huruf | null = dari ? baris.huruf[dari - 1] : baris.sebelum;
  let depan = "";
  let belakang = "";

  if (status === "kosong") {
    if (dari && spasi.length) jangkar = spasi.shift()!;
    else if (dari) depan = " ";
    spasi.forEach((h) => buang.add(h));
  } else {
    if (spasi.length > 1) jangkar = spasi.shift()!;
    else depan = " ";
    if (!spasi.length) belakang = " ";
    if (!p.tabKhusus) {
      // tanggal di kanan digeser dengan spasi atau tab biasa: kurangi selebar nomor supaya letaknya tetap
      let lebar = nomor.length * 2;
      for (const h of spasi.slice(0, -1)) {
        const l = h.c === "\t" ? 12 : 1;
        if (lebar < l / 2) break;
        buang.add(h);
        lebar -= l;
      }
    }
  }

  const sisipan = runNomor(nomor, label.run, depan, belakang);
  const hapus = [...buang].map(({ a, b }) => ({ a, b, ganti: "" }));
  if (jangkar) return [...sisipSetelah(xml, jangkar, sisipan), ...hapus];
  if (p.tertutup) {
    return [{ a: p.a, b: p.buka, ganti: `${xml.slice(p.a, p.buka).replace(/\s*\/>$/, ">")}${sisipan}</w:p>` }];
  }
  return [{ a: p.isi, b: p.isi, ganti: sisipan }, ...hapus];
}

/** Mengisi semua baris "Nomor :" yang kosong. Baris nomor pertama yang menentukan apakah surat bisa dinomori. */
export function isiNomorXml(xml: string, nomor: string): HasilIsi {
  const suntingan: Suntingan[] = [];
  for (const p of bacaParagraf(xml)) {
    const awalSel = p.sel ? barisSel(p.sel).findIndex((b) => b.p === p) : 0;
    for (const [i, baris] of pecahBaris(p).entries()) {
      const tempat = cariTempat(baris, awalSel + i);
      if (!tempat) continue;
      if (tempat !== "terisi") suntingan.push(...isiBaris(xml, tempat, nomor));
      else if (!suntingan.length) return { status: "terisi" };
    }
  }
  if (!suntingan.length) return { status: "tidak_ada" };

  let hasil = xml;
  for (const s of suntingan.map((s, i) => ({ ...s, i })).sort((x, y) => y.a - x.a || y.i - x.i)) {
    hasil = hasil.slice(0, s.a) + s.ganti + hasil.slice(s.b);
  }
  return { status: "ok", xml: hasil };
}

const TIPE_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const PESAN = {
  tidak_ada: 'Baris "Nomor :" tidak ditemukan. Tambahkan baris itu di surat, lalu unggah lagi.',
  terisi: 'Baris "Nomor :" sudah terisi. Kosongkan setelah titik dua, lalu unggah lagi.',
  bukanDocx: "Unggah surat dalam format Word .docx.",
  rusak: "Berkas tidak bisa dibaca. Simpan ulang dari Word tanpa kata sandi, lalu unggah lagi.",
};

export function adalahDocx(nama?: string | null): boolean {
  return /\.docx$/i.test(nama ?? "");
}

async function bukaDocx(data: ArrayBuffer) {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(data).catch(() => {
    throw new Error(PESAN.rusak);
  });
  // Word versi web menamai dokumennya document2.xml; nama yang benar ada di _rels/.rels
  const rels = (await zip.file("_rels/.rels")?.async("string")) ?? "";
  const target = rels.match(/<Relationship\s[^>]*\/officeDocument"[^>]*>/)?.[0].match(/Target="\/?([^"]+)"/)?.[1];
  const utama = zip.file(target ?? "word/document.xml") ?? zip.file("word/document.xml");
  if (!utama) throw new Error(PESAN.rusak);
  return { zip, utama };
}

/** Memotong dokumen di pergantian halaman pertama sesudah ada teks. */
function halamanPertama(xml: string): string {
  const teksAwal = xml.search(/<w:t[ >]/);
  const batas = [...xml.matchAll(/<w:lastRenderedPageBreak\b|<w:br\b[^>]*w:type="page"|<w:pageBreakBefore\s*\/>/g)].map((m) => m.index);
  // bagian baru dimulai di halaman baru, kecuali sifat bagian berikutnya "continuous"
  const bagian = [...xml.matchAll(/<w:sectPr\b(?:[^>]*\/>|[\s\S]*?<\/w:sectPr>)/g)];
  bagian.slice(0, -1).forEach((m, i) => {
    if (!/<w:type w:val="(?:continuous|nextColumn)"/.test(bagian[i + 1][0])) batas.push(m.index);
  });
  return xml.slice(0, Math.min(...batas.filter((i) => i > teksAwal), xml.length));
}

/** Teks halaman pertama surat Word per baris, header lebih dulu; satu baris tabel menjadi satu baris berisi teks selnya. */
export async function barisDocx(data: ArrayBuffer): Promise<string[][]> {
  const { zip, utama } = await bukaDocx(data);
  const teksParagraf = (p: Paragraf) => pecahBaris(p).map((b) => gabung(b.huruf).replace(/\t+/g, "  ").trim());
  const baca = (xml: string) => {
    const isi: string[][] = [];
    const selesai = new Set<Sel[]>();
    // isi kotak teks diletakkan tepat sebelum paragraf jangkarnya; Word menyimpannya dua kali (bentuk baru dan lama)
    let jangkar = 0;
    let kotak = new Set<string>();
    for (const p of bacaParagraf(xml)) {
      if (p.diKotak) {
        const baru = teksParagraf(p).filter((t) => !kotak.has(t));
        baru.forEach((t) => kotak.add(t));
        isi.splice(jangkar, 0, ...baru.map((t) => [t]));
        jangkar += baru.length;
        continue;
      }
      jangkar = isi.length;
      kotak = new Set();
      if (!p.sel) isi.push(...teksParagraf(p).map((t) => [t]));
      else if (!selesai.has(p.sel.tr)) {
        selesai.add(p.sel.tr);
        const sel = p.sel.tr.map((s) => s.paragraf.flatMap(teksParagraf));
        const tinggi = Math.max(...sel.map((s) => s.length));
        for (let i = 0; i < tinggi; i++) isi.push(sel.map((s) => s[i] ?? ""));
      }
    }
    return isi.map((b) => b.filter(Boolean)).filter((b) => b.length);
  };
  const kepala = (await Promise.all(zip.file(/^word\/header\d+\.xml$/).map((f) => f.async("string")))).flatMap(baca);
  // header halaman pertama, ganjil, dan genap biasanya berisi kop yang sama
  const unik = kepala.filter((b, i) => kepala.findIndex((c) => c.join() === b.join()) === i);
  return [...unik, ...baca(halamanPertama(await utama.async("string")))];
}

/** Membuka .docx, mengisi nomornya, dan mengemasnya kembali. Isi selain dokumen utama tidak disentuh. */
export async function isiNomorDocx(data: ArrayBuffer, nomor: string): Promise<Blob> {
  const { zip, utama } = await bukaDocx(data);
  const hasil = isiNomorXml(await utama.async("string"), nomor);
  if (hasil.status !== "ok") throw new Error(PESAN[hasil.status]);
  zip.file(utama.name, hasil.xml);
  return new Blob([await zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE" })], { type: TIPE_DOCX });
}

/** Memastikan surat bisa dinomori sebelum diunggah dan sebelum nomor resmi diambil. */
export async function periksaDocx(file: File): Promise<void> {
  if (!adalahDocx(file.name)) throw new Error(PESAN.bukanDocx);
  await isiNomorDocx(await file.arrayBuffer(), "000");
}
