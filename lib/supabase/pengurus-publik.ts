import { createClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/client";
import { KOLOM_PENGURUS_PUBLIK } from "@/lib/data/pengurus";

// Selalu membaca sebagai anon: setelah 20261209, akun login tanpa role tidak punya hak baca daftar ini.
const publik = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "himasi-publik" },
});

/**
 * Daftar pengurus untuk halaman publik: hanya kolom yang aman dibaca siapa pun, dari tampilan
 * pengurus_publik (anggota aktif kabinet yang ditandai tampil). Perubahan keanggotaan tampil setelah muat ulang.
 */
export async function ambilPengurusPublik() {
  const ambil = (kolom: string) =>
    publik.from("pengurus_publik").select(kolom).order("created_at", { ascending: true });
  const hasil = await ambil(KOLOM_PENGURUS_PUBLIK);
  // database yang belum punya kolom urutan menjawab 42703; kolom itu ditambahkan oleh 20261209
  return hasil.error?.code === "42703" ? ambil(KOLOM_PENGURUS_PUBLIK.replace(",urutan", "")) : hasil;
}
