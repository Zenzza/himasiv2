import QRCode from "qrcode";

export interface QrOptions {
  width?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  /** Logo HIMASI di tengah QR (default true). Hanya berlaku di browser. */
  logo?: boolean;
}

const LOGO_SRC = "/logo-himasi.png";
// Koreksi level H menahan 30% kerusakan; logo dijaga jauh di bawah itu agar tetap terbaca kamera HP
const LOGO_RASIO = 0.22;
const PLAT_RASIO = 0.26;

export const HIMASI_BRAND_NAVY = "#00296E";
export const HIMASI_BRAND_WHITE = "#FFFFFF";

export const RESERVED_SLUGS: readonly string[] = [
  "dashboard",
  "admin",
  "login",
  "logout",
  "register",
  "berita",
  "profil",
  "kalender",
  "informasi",
  "apresiasi",
  "prestasi",
  "tentang",
  "oprec",
  "order-baju",
  "api",
  "s",
  "auth",
  "static",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
] as const;

/**
 * Membersihkan string input menjadi format slug yang valid dan ramah URL.
 * Contoh: "Makrab TI & SI 2026!" -> "makrab-ti-si-2026"
 */
export function sanitizeSlug(rawSlug: string): string {
  if (!rawSlug) return "";

  return rawSlug
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Hapus karakter non-alfanumerik kecuali strip & spasi
    .replace(/\s+/g, "-") // Ganti spasi dengan tanda strip
    .replace(/_+/g, "") // Hapus underscore jika ada
    .replace(/-+/g, "-") // Gabungkan strip ganda
    .replace(/^-+|-+$/g, ""); // Pangkas strip di awal dan akhir
}

/**
 * Memeriksa apakah slug bertabrakan dengan rute internal aplikasi
 */
export function isReservedSlug(slug: string): boolean {
  const clean = sanitizeSlug(slug);
  return RESERVED_SLUGS.includes(clean);
}

/**
 * Validasi form shortlink sebelum disimpan
 */
export function validateShortLinkInput(
  title: string,
  slug: string,
  originalUrl: string
): { isValid: boolean; error?: string } {
  if (!title || !title.trim()) {
    return { isValid: false, error: "Judul kegiatan/tautan wajib diisi." };
  }

  const cleanSlug = sanitizeSlug(slug);
  if (!cleanSlug || cleanSlug.length < 2) {
    return { isValid: false, error: "Slug tautan minimal harus terdiri dari 2 karakter alfanumerik." };
  }

  if (cleanSlug.length > 100) {
    return { isValid: false, error: "Slug tautan maksimal 100 karakter." };
  }

  if (isReservedSlug(cleanSlug)) {
    return { isValid: false, error: `Slug "${cleanSlug}" adalah kata kunci sistem terproteksi dan tidak dapat digunakan.` };
  }

  if (!originalUrl || !originalUrl.trim()) {
    return { isValid: false, error: "URL tujuan asli wajib diisi." };
  }

  let formattedUrl = originalUrl.trim();
  if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
    formattedUrl = `https://${formattedUrl}`;
  }

  try {
    const parsed = new URL(formattedUrl);
    if (!parsed.hostname || !parsed.hostname.includes(".") || parsed.hostname.length < 4) {
      return { isValid: false, error: "Format URL tujuan tidak valid. Pastikan menyertakan domain lengkap (misal: https://contoh.com)." };
    }
  } catch {
    return { isValid: false, error: "Format URL tujuan tidak valid. Pastikan menyertakan domain lengkap." };
  }

  return { isValid: true };
}

function muatGambar(src: string): Promise<HTMLImageElement> {
  return new Promise((selesai, gagal) => {
    const gambar = new Image();
    gambar.onload = () => selesai(gambar);
    gambar.onerror = () => gagal(new Error("Logo HIMASI gagal dimuat"));
    gambar.src = src;
  });
}

function platBulat(ctx: CanvasRenderingContext2D, x: number, y: number, sisi: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, sisi, sisi, sisi * 0.12);
  else ctx.rect(x, y, sisi, sisi);
  ctx.fill();
}

async function tempelLogoPng(dataUrl: string, lightColor: string): Promise<string> {
  const [qr, logo] = await Promise.all([muatGambar(dataUrl), muatGambar(LOGO_SRC)]);
  const canvas = document.createElement("canvas");
  canvas.width = qr.width;
  canvas.height = qr.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;

  ctx.drawImage(qr, 0, 0);
  const plat = Math.round(canvas.width * PLAT_RASIO);
  const sisi = Math.round(canvas.width * LOGO_RASIO);
  ctx.fillStyle = lightColor;
  platBulat(ctx, (canvas.width - plat) / 2, (canvas.height - plat) / 2, plat);
  ctx.drawImage(logo, (canvas.width - sisi) / 2, (canvas.height - sisi) / 2, sisi, sisi);
  return canvas.toDataURL("image/png");
}

/** Logo diperkecil agar berkas SVG tidak membengkak oleh PNG aslinya (1181px). */
async function logoKecilDataUrl(sisi = 256): Promise<string> {
  const logo = await muatGambar(LOGO_SRC);
  const canvas = document.createElement("canvas");
  canvas.width = sisi;
  canvas.height = sisi;
  canvas.getContext("2d")?.drawImage(logo, 0, 0, sisi, sisi);
  return canvas.toDataURL("image/png");
}

/**
 * Menyisipkan logo di tengah markup SVG hasil pustaka qrcode (viewBox "0 0 N N").
 * Murni teks, jadi bisa diuji tanpa browser.
 */
export function sisipkanLogoSvg(svg: string, logoDataUrl: string, lightColor: string): string {
  const ukuran = Number(svg.match(/viewBox="0 0 (\d+) \d+"/)?.[1]);
  if (!ukuran) return svg;

  const bulat = (v: number) => Number(v.toFixed(3));
  const plat = bulat(ukuran * PLAT_RASIO);
  const sisi = bulat(ukuran * LOGO_RASIO);
  const xPlat = bulat((ukuran - plat) / 2);
  const xLogo = bulat((ukuran - sisi) / 2);
  const lapisan =
    `<rect x="${xPlat}" y="${xPlat}" width="${plat}" height="${plat}" rx="${bulat(plat * 0.12)}" fill="${lightColor}"/>` +
    `<image x="${xLogo}" y="${xLogo}" width="${sisi}" height="${sisi}" xlink:href="${logoDataUrl}"/>`;

  return svg.replace("<svg ", '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ').replace("</svg>", `${lapisan}</svg>`);
}

/**
 * Menghasilkan Data URL gambar QR Code berformat PNG resolusi tinggi (default: 1000px)
 */
export async function generateQrDataUrl(url: string, options?: QrOptions): Promise<string> {
  const width = options?.width || 1000;
  const margin = options?.margin !== undefined ? options?.margin : 2;
  const darkColor = options?.darkColor || HIMASI_BRAND_NAVY;
  const lightColor = options?.lightColor || HIMASI_BRAND_WHITE;

  const png = await QRCode.toDataURL(url, {
    width,
    margin,
    color: {
      dark: darkColor,
      light: lightColor,
    },
    errorCorrectionLevel: "H",
  });
  if (options?.logo === false || typeof document === "undefined") return png;

  try {
    return await tempelLogoPng(png, lightColor);
  } catch (err) {
    console.warn("[QR] Logo tidak ditempel, QR polos dipakai:", err);
    return png;
  }
}

/**
 * Menghasilkan markup SVG vektor untuk kebutuhan cetak resolusi tinggi / percetakan
 */
export async function generateQrSvg(url: string, options?: QrOptions): Promise<string> {
  const margin = options?.margin !== undefined ? options?.margin : 2;
  const darkColor = options?.darkColor || HIMASI_BRAND_NAVY;
  const lightColor = options?.lightColor || HIMASI_BRAND_WHITE;

  const svg = await QRCode.toString(url, {
    type: "svg",
    margin,
    color: {
      dark: darkColor,
      light: lightColor,
    },
    errorCorrectionLevel: "H",
  });
  if (options?.logo === false || typeof document === "undefined") return svg;

  try {
    return sisipkanLogoSvg(svg, await logoKecilDataUrl(), lightColor);
  } catch (err) {
    console.warn("[QR] Logo tidak disisipkan, QR polos dipakai:", err);
    return svg;
  }
}
