// Batas sama dengan bucket foto-pengurus (5 MB; JPG/PNG/WEBP) dan RPC ubah_profil_saya (2–100 karakter)
const TIPE_FOTO = ["image/jpeg", "image/png", "image/webp"];
const MAKS_FOTO = 5 * 1024 * 1024;

export function validasiFoto(foto: { type: string; size: number }): string | null {
  if (!TIPE_FOTO.includes(foto.type)) return "Foto harus JPG, PNG, atau WEBP.";
  if (foto.size > MAKS_FOTO) return "Ukuran foto maksimal 5 MB.";
  return null;
}

export function validasiProfilSaya({ nama, foto }: { nama: string; foto?: { type: string; size: number } | null }): string | null {
  const bersih = nama.trim();
  if (bersih.length < 2) return "Nama minimal 2 karakter.";
  if (bersih.length > 100) return "Nama maksimal 100 karakter.";
  return foto ? validasiFoto(foto) : null;
}

// Policy storage hanya mengizinkan folder profil/<id akun>/
export function pathFotoProfil(userId: string, waktu: number = Date.now()): string {
  return `profil/${userId}/${waktu}.jpg`;
}

// Perkecil ke sisi terpanjang 1200px JPEG, sama seperti unggahan foto pengurus oleh admin
export async function kompresFotoProfil(file: File, sisiMaks = 1200): Promise<Blob> {
  const gambar = await createImageBitmap(file);
  const skala = Math.min(1, sisiMaks / Math.max(gambar.width, gambar.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(gambar.width * skala);
  canvas.height = Math.round(gambar.height * skala);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(gambar, 0, 0, canvas.width, canvas.height);
  }
  gambar.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  return blob ?? file;
}
