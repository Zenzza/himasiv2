import { supabase } from "./client";
import { kompresFotoProfil, pathFotoProfil } from "../utils/profil-saya";

export interface HasilProfilSaya {
  nama: string;
  fotoUrl?: string;
}

/**
 * Menyimpan nama dan (opsional) foto pengurus milik akun yang login.
 * Foto diunggah ke foto-pengurus/profil/<id akun>/, lalu RPC ubah_profil_saya
 * mengubah baris pengurus yang emailnya sama dengan email login.
 */
export async function simpanProfilSaya(userId: string, nama: string, foto?: File | null): Promise<HasilProfilSaya> {
  let fotoUrl: string | undefined;

  if (foto) {
    // shortcut: foto lama di folder profil tidak dihapus, bersihkan manual bila storage menumpuk
    const path = pathFotoProfil(userId);
    const { error } = await supabase.storage
      .from("foto-pengurus")
      .upload(path, await kompresFotoProfil(foto), { contentType: "image/jpeg", cacheControl: "3600" });
    if (error) throw new Error(`Gagal mengunggah foto: ${error.message}`);
    fotoUrl = supabase.storage.from("foto-pengurus").getPublicUrl(path).data.publicUrl;
  }

  const { error } = await supabase.rpc("ubah_profil_saya", { p_nama: nama.trim(), p_foto_url: fotoUrl ?? null });
  if (error) throw new Error(error.message);

  return { nama: nama.trim(), fotoUrl };
}
