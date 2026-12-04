/** Menggambar kartu tanda terima ke PNG dengan Canvas, tanpa pustaka tambahan. Tanpa impor agar bisa dites. */

export interface BuktiSuara {
  kode?: string;
  nama: string;
  nim: string;
  waktu: string;
  periode: string;
}

const CATATAN =
  "Sesuai Asas Rahasia Pemilu (LUBER JURDIL), tanda terima ini membuktikan bahwa Anda telah menggunakan hak suara secara sah tanpa menyimpan pilihan pasangan calon Anda.";

export function bungkusTeks(teks: string, lebar: number, ukur: (s: string) => number): string[] {
  const baris: string[] = [];
  let kini = "";
  for (const kata of teks.split(" ")) {
    const coba = kini ? `${kini} ${kata}` : kata;
    if (kini && ukur(coba) > lebar) {
      baris.push(kini);
      kini = kata;
    } else {
      kini = coba;
    }
  }
  if (kini) baris.push(kini);
  return baris;
}

const muatGambar = (src: string) =>
  new Promise<HTMLImageElement | null>((selesai) => {
    const img = new Image();
    img.onload = () => selesai(img);
    img.onerror = () => selesai(null);
    img.src = src;
  });

export async function simpanBukti(data: BuktiSuara, huruf: string): Promise<void> {
  await document.fonts.ready;
  const logo = await muatGambar("/logo-himasi.png");

  const L = 720;
  const tepi = 40;
  const isi = L - tepi * 2;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");
  const font = (ukuran: number, tebal = 400) => `${tebal} ${ukuran}px ${huruf}`;

  ctx.font = font(15);
  const catatan = bungkusTeks(CATATAN, isi - 40, (s) => ctx.measureText(s).width);
  const tinggiCatatan = 62 + catatan.length * 25;
  // tanpa kode (bukti dibuka ulang) bagian di bawahnya naik setinggi kotak kode
  const naik = data.kode ? 0 : 118;
  const T = 524 - naik + tinggiCatatan + tepi;

  canvas.width = L * 2;
  canvas.height = T * 2;
  ctx.scale(2, 2);

  const kotak = (x: number, y: number, w: number, h: number, warna: string, garis: string) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fillStyle = warna;
    ctx.fill();
    ctx.strokeStyle = garis;
    ctx.stroke();
  };
  const tulis = (teks: string, x: number, y: number, ukuran: number, warna: string, tebal = 400, maks?: number) => {
    ctx.font = font(ukuran, tebal);
    ctx.fillStyle = warna;
    ctx.fillText(teks, x, y, maks);
  };
  const garis = (y: number) => {
    ctx.fillStyle = "#e8edf5";
    ctx.fillRect(tepi, y, isi, 1);
  };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, L, T);

  if (logo) ctx.drawImage(logo, tepi, 40, 64, 64);
  const x = tepi + 80;
  tulis("BUKTI TANDA TERIMA ELEKTRONIK RESMI", x, 58, 15, "#00296e", 700, isi - 80);
  tulis("E-VOTING KETUA HIMASI ISB ATMA LUHUR", x, 80, 17, "#020617", 700, isi - 80);
  tulis(`Periode ${data.periode} • KPU HIMASI`, x, 102, 15, "#64748b", 400, isi - 80);
  garis(128);

  if (data.kode) {
    kotak(tepi, 150, isi, 100, "#f2f9ff", "#e0f2fe");
    tulis("KODE TANDA TERIMA:", tepi + 22, 188, 14, "#64748b", 600);
    tulis(data.kode, tepi + 22, 226, 27, "#00296e", 700, isi - 44);
  }

  const baris: [string, string, string, number][] = [
    ["Nama Pemilih:", data.nama, "#020617", 700],
    ["NIM Pemilih:", data.nim, "#020617", 700],
    ["Waktu Pencoblosan:", data.waktu, "#334155", 400],
    ["Status Hak Suara:", "SUARA SAH TERSIMPAN", "#047857", 700],
  ];
  baris.forEach(([label, nilai, warna, tebal], i) => {
    const y = 298 - naik + i * 52;
    ctx.textAlign = "left";
    tulis(label, tepi, y, 17, "#64748b");
    ctx.textAlign = "right";
    tulis(nilai, L - tepi, y, 17, warna, tebal, isi - 200);
    garis(y + 18);
  });
  ctx.textAlign = "left";

  kotak(tepi, 496 - naik, isi, tinggiCatatan, "#f8fafc", "#e2e8f0");
  tulis("KERAHASIAAN SUARA DIJAMIN MUTLAK:", tepi + 20, 530 - naik, 15, "#00296e", 700);
  catatan.forEach((b, i) => tulis(b, tepi + 20, 558 - naik + i * 25, 15, "#475569"));

  const blob = await new Promise<Blob | null>((selesai) => canvas.toBlob(selesai, "image/png"));
  if (!blob) throw new Error("Gambar gagal dibuat.");

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tanda-terima-${data.kode || data.nim}.png`;
  document.body.append(a);
  a.click();
  a.remove();
  // beri waktu browser memulai unduhan sebelum alamat dilepas
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
