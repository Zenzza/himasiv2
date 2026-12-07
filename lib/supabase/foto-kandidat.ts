import { supabase } from "./client";
import { kompresFotoProfil, validasiFoto } from "../utils/profil-saya";

/**
 * Mengunggah foto kandidat ke foto-pengurus/kandidat/<sesi>/ dan mengembalikan URL publiknya.
 * Bucket yang sama dipakai foto pengurus; yang boleh menulis ke sana sudah termasuk pengelola voting.
 */
export async function unggahFotoKandidat(sesiId: string, file: File): Promise<string> {
  const galat = validasiFoto(file);
  if (galat) throw new Error(galat);

  // shortcut: foto lama tidak dihapus saat diganti, bersihkan manual bila storage menumpuk
  const path = `kandidat/${sesiId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from("foto-pengurus")
    .upload(path, await kompresFotoProfil(file, 900), { contentType: "image/jpeg", cacheControl: "3600" });
  if (error) throw new Error(`Gagal mengunggah foto: ${error.message}`);
  return supabase.storage.from("foto-pengurus").getPublicUrl(path).data.publicUrl;
}
