// Menyalin mesin pembaca surat masuk (PDF dan pengenal huruf) ke public/, supaya tidak diambil dari server lain.
// Dijalankan otomatis sebelum dev dan build; hasilnya tidak disimpan di git.
import { cp, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const butuh = createRequire(import.meta.url);
const folder = (paket, dari) => path.dirname(butuh.resolve(`${paket}/package.json`, dari && { paths: [dari] }));
const tujuan = path.join(import.meta.dirname, "../public/pembaca-surat");

const pdf = folder("pdfjs-dist");
const tesseract = folder("tesseract.js");
const inti = folder("tesseract.js-core", tesseract);
const model = folder("@tesseract.js-data/ind");

const berkas = [
  [path.join(pdf, "legacy/build/pdf.worker.min.mjs"), "pdf.worker.min.mjs"],
  // gambar pindaian di PDF sering memakai JPEG 2000 atau JBIG2, yang dibuka lewat modul ini
  [path.join(pdf, "wasm"), "wasm"],
  [path.join(tesseract, "dist/worker.min.js"), "worker.min.js"],
  ...["", "-simd", "-relaxedsimd"].map((j) => [
    path.join(inti, `tesseract-core${j}-lstm.wasm.js`),
    `tesseract-core${j}-lstm.wasm.js`,
  ]),
  [path.join(model, "4.0.0_best_int/ind.traineddata.gz"), "ind.traineddata.gz"],
];

await mkdir(tujuan, { recursive: true });
await Promise.all(berkas.map(([dari, ke]) => cp(dari, path.join(tujuan, ke), { recursive: true, filter: (f) => !/quickjs/i.test(f) })));
