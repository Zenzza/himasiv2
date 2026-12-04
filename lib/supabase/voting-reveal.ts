import { supabase } from "@/lib/supabase/client";
import { isKotakKosong, type CalonHasil } from "@/lib/utils/reveal";
import type { VotingKandidat, VotingSesi } from "@/lib/types/voting";

export type DataReveal =
  | { status: "terkunci"; sesi: VotingSesi }
  | { status: "siap"; sesi: VotingSesi; calon: CalonHasil[]; total: number; dpt: number };

/**
 * Data layar pengumuman. Semua kegagalan dilempar: angka nol karena error tidak boleh tampil
 * sebagai hasil. Suara dihitung dengan count per calon karena select biasa berhenti di 1000 baris.
 */
export async function fetchRevealData(sesiId: string): Promise<DataReveal> {
  if (!supabase) throw new Error("Koneksi database tidak tersedia.");

  const { data: sesi, error } = await supabase.from("voting_sesi").select("*").eq("id", sesiId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!sesi) throw new Error("Sesi pemilihan tidak ditemukan.");
  if (!sesi.is_results_unlocked) return { status: "terkunci", sesi: sesi as VotingSesi };

  const kandidat = await supabase
    .from("voting_kandidat")
    .select("*")
    .eq("sesi_id", sesiId)
    .order("nomor_urut", { ascending: true });
  if (kandidat.error) throw new Error(kandidat.error.message);

  const calon = await Promise.all(
    (kandidat.data as VotingKandidat[]).map(async (k): Promise<CalonHasil> => {
      const hitung = await supabase
        .from("voting_suara")
        // Bukan "*": database hanya memberi hak baca sesi_id dan kandidat_id
        .select("kandidat_id", { count: "exact", head: true })
        .eq("sesi_id", sesiId)
        .eq("kandidat_id", k.id);
      if (hitung.error || hitung.count === null) {
        throw new Error(hitung.error?.message || "Jumlah suara tidak terbaca.");
      }
      return {
        id: k.id,
        no: k.nomor_urut,
        nama: k.nama_calon,
        foto: k.foto_url || null,
        suara: hitung.count,
        kosong: isKotakKosong(k.nama_calon, k.foto_url),
        visi: k.visi || null,
        misi: k.misi || null,
      };
    })
  );

  const dpt = await supabase.from("voting_dpt").select("*", { count: "exact", head: true }).eq("sesi_id", sesiId);
  if (dpt.error || dpt.count === null) throw new Error(dpt.error?.message || "Jumlah DPT tidak terbaca.");

  return {
    status: "siap",
    sesi: sesi as VotingSesi,
    calon,
    total: calon.reduce((n, c) => n + c.suara, 0),
    dpt: dpt.count,
  };
}
