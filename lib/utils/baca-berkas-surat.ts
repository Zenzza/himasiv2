// Membaca surat masuk (PDF, Word, pindaian, foto) menjadi data formulir. Semuanya berjalan di browser dan semua
// mesin pembacanya disajikan dari situs sendiri (lihat scripts/salin-pembaca-surat.mjs); isi surat tidak dikirim keluar.
import { bacaDataSurat, rapikanNomorGambar, susunBaris, type Baris, type DataSurat } from "./data-surat-masuk";

const PEMBACA = "/pembaca-surat";
/** Halaman dengan kata lebih sedikit dari ini dianggap gambar hasil pindaian. */
const KATA_MINIMAL = 20;
const LEBAR_PINDAI = 2000;
const SISI_FOTO = 2500;
const BAGIAN_KOP = 0.3;

interface Opsi {
  batal: AbortSignal;
  /** 0 sampai 100 */
  kemajuan: (persen: number) => void;
}

/** Menjalankan pekerjaan sampai selesai atau sampai dibatalkan, mana yang lebih dulu. */
function sampaiBatal<T>(kerja: Promise<T>, batal: AbortSignal): Promise<T> {
  return new Promise((selesai, gagal) => {
    const henti = () => gagal(new DOMException("Pembacaan dibatalkan", "AbortError"));
    if (batal.aborted) return henti();
    batal.addEventListener("abort", henti, { once: true });
    kerja.then(selesai, gagal).finally(() => batal.removeEventListener("abort", henti));
  });
}

async function kenali(gambar: HTMLCanvasElement, { batal, kemajuan }: Opsi): Promise<Baris[]> {
  const { createWorker } = await import("tesseract.js");
  // dikodekan di sini: bila tesseract yang melakukannya, pembatalan di tengahnya melempar galat yang tidak bisa ditangkap
  const isi = new Promise<Blob>((ok, gagal) => gambar.toBlob((b) => (b ? ok(b) : gagal(new Error("Gambar tidak bisa diolah.")))));
  // tanpa errorHandler, createWorker tidak pernah selesai bila berkas bahasanya gagal diunduh
  const siap = new Promise<Awaited<ReturnType<typeof createWorker>>>((ok, gagal) => {
    createWorker("ind", 1, {
      workerPath: `${PEMBACA}/worker.min.js`,
      corePath: PEMBACA,
      langPath: PEMBACA,
      workerBlobURL: false,
      logger: (m) => {
        if (m.status === "recognizing text") kemajuan(20 + Math.round(m.progress * 80));
      },
      errorHandler: gagal,
    }).then(ok, gagal);
  });
  // dihentikan juga bila dibatalkan sebelum siap, supaya tidak tertinggal di latar belakang
  const hentikan = () => void siap.then((p) => p.terminate()).catch(() => {});
  try {
    const p = await sampaiBatal(siap, batal);
    kemajuan(20);
    const { data } = await sampaiBatal(p.recognize(await sampaiBatal(isi, batal), { rotateAuto: true }, { blocks: true, text: false }), batal);
    const baris = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
    // letak tegak diambil dari barisnya: tinggi tiap kata berbeda-beda ("nama" lebih pendek dari "Hal")
    return susunBaris(
      baris.flatMap((l) =>
        l.words.map(({ text, bbox }) => ({ teks: text, x: bbox.x0, y: l.bbox.y1, lebar: bbox.x1 - bbox.x0, tinggi: l.bbox.y1 - l.bbox.y0 }))
      )
    );
  } finally {
    hentikan();
  }
}

function kanvas(lebar: number, tinggi: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const el = document.createElement("canvas");
  el.width = Math.round(lebar);
  el.height = Math.round(tinggi);
  const ctx = el.getContext("2d");
  if (!ctx) throw new Error("Browser ini tidak bisa mengolah gambar.");
  return [el, ctx];
}

function uraiGambar(baris: Baris[]): DataSurat {
  const data = bacaDataSurat(baris);
  return { ...data, nomor: data.nomor && rapikanNomorGambar(data.nomor) };
}

async function bacaFoto(file: File, opsi: Opsi): Promise<DataSurat> {
  const foto = await createImageBitmap(file, { imageOrientation: "from-image" });
  const skala = Math.min(1, SISI_FOTO / Math.max(foto.width, foto.height));
  const [el, ctx] = kanvas(foto.width * skala, foto.height * skala);
  ctx.drawImage(foto, 0, 0, el.width, el.height);
  foto.close();
  return uraiGambar(await kenali(el, opsi));
}

async function bacaPdf(file: File, opsi: Opsi): Promise<DataSurat> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = `${PEMBACA}/pdf.worker.min.mjs`;
  const muat = pdfjs.getDocument({ data: await file.arrayBuffer(), wasmUrl: `${PEMBACA}/wasm/` });
  try {
    const halaman = await sampaiBatal(muat.promise.then((d) => d.getPage(1)), opsi.batal);
    const asli = halaman.getViewport({ scale: 1 });
    const { items } = await sampaiBatal(halaman.getTextContent(), opsi.batal);
    const potongan = items.flatMap((i) =>
      "str" in i ? [{ teks: i.str, x: i.transform[4], y: asli.height - i.transform[5], lebar: i.width, tinggi: Math.abs(i.transform[3]) || i.height }] : []
    );
    const terbaca = potongan.reduce((n, p) => n + (p.teks.match(/\p{L}{2,}/gu)?.length ?? 0), 0) >= KATA_MINIMAL;
    const data = terbaca ? bacaDataSurat(susunBaris(potongan)) : null;
    if (data?.pengirim) return data;

    const viewport = halaman.getViewport({ scale: LEBAR_PINDAI / asli.width });
    // bila teksnya sudah terbaca, kopnya berupa gambar: hanya pengirim yang dicari, di bagian atas halaman
    const [el] = kanvas(viewport.width, viewport.height * (data ? BAGIAN_KOP : 1));
    // tujuan cetak: tanpa ini pdf.js berhenti menggambar saat pengguna pindah tab
    await sampaiBatal(halaman.render({ canvas: el, viewport, intent: "print" }).promise, opsi.batal);
    try {
      const gambar = await kenali(el, opsi);
      return data ? { ...data, pengirim: bacaDataSurat([...gambar, [{ teks: "Nomor :", x: 0 }]]).pengirim } : uraiGambar(gambar);
    } catch (err) {
      if (!data || opsi.batal.aborted) throw err;
      return data;
    }
  } finally {
    void muat.destroy();
  }
}

/** Membaca halaman pertama surat. Data yang tidak ditemukan bernilai null; berkas yang tidak bisa dibuka melempar galat. */
export async function bacaSuratMasuk(file: File, opsi: Opsi): Promise<DataSurat> {
  let data: DataSurat;
  if (/\.docx$/i.test(file.name)) {
    const { barisDocx } = await import("./nomor-docx");
    data = bacaDataSurat((await barisDocx(await file.arrayBuffer())).map((b) => b.map((teks) => ({ teks, x: 0 }))));
  } else if (/\.pdf$/i.test(file.name)) data = await bacaPdf(file, opsi);
  else data = await bacaFoto(file, opsi);
  opsi.batal.throwIfAborted();
  opsi.kemajuan(100);
  return data;
}
