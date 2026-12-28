import { supabase } from "@/lib/supabase/client";
import { AWALAN_DRAF, emailDariNim, normalWa } from "@/lib/utils/oprec";
import type { InfoOprec, IsianOprec, SayaOprec } from "@/lib/types/oprec";

const KONEKSI = "Permintaan tidak sampai ke server. Periksa koneksi internet, lalu coba lagi.";

type GalatApa = { status?: number; code?: string; name?: string; message?: string };

function galatData(aksi: string, error: GalatApa): Error {
  // P0001: penolakan yang ditulis sendiri di 20270105_oprec.sql
  if (error.code === "P0001" && error.message) return new Error(error.message);
  if (error.code === "") return new Error(KONEKSI);
  if (error.code === "42501" || error.code?.startsWith("PGRST3")) return new Error("Sesimu berakhir. Masuk lagi untuk melanjutkan.");
  console.warn(`[oprec] ${aksi}: ${error.code}`);
  return new Error(`${aksi}. Coba lagi sebentar lagi.`);
}

export function pesanGalatAkun(err: GalatApa): string {
  if (err.name === "AuthRetryableFetchError") return KONEKSI;
  if (err.status === 429 || err.code === "over_email_send_rate_limit" || err.code === "over_request_rate_limit")
    return "Terlalu banyak permintaan. Tunggu beberapa menit, lalu coba lagi.";
  switch (err.code) {
    // email yang belum dikonfirmasi tidak dibedakan, supaya NIM yang punya akun tidak bisa ditebak
    case "invalid_credentials":
    case "email_not_confirmed":
      return "NIM atau kata sandi salah.";
    case "signup_disabled":
    case "otp_disabled":
      return "Pembuatan akun belum dibuka. Hubungi panitia.";
    case "weak_password":
      return "Kata sandi terlalu mudah ditebak. Pakai minimal 8 karakter.";
    case "reauthentication_needed":
      return "Sesi ini sudah lama. Minta tautan baru lewat Lupa kata sandi.";
    case "same_password":
      return "Kata sandi ini sama dengan yang lama. Pakai yang lain.";
    default:
      return "Permintaan belum berhasil. Coba lagi sebentar lagi.";
  }
}

export async function getInfoOprec(): Promise<InfoOprec> {
  const { data, error } = await supabase.rpc("oprec_info");
  if (error || !data) throw galatData("Jadwal belum bisa dimuat", error ?? {});
  return data as InfoOprec;
}

export async function getSayaOprec(): Promise<SayaOprec> {
  const { data, error } = await supabase.rpc("oprec_saya");
  if (error || !data) throw galatData("Data pendaftaranmu belum bisa dimuat", error ?? {});
  // sesi masih ada, tetapi akunnya sudah dihapus
  if (!data.akun) throw new Error("Akun ini sudah tidak ada. Keluar, lalu buat akun lagi.");
  return data as SayaOprec;
}

/** Mengembalikan nomor pendaftaran. Kirim ulang mengubah pendaftaran yang sama. */
export async function kirimPendaftaran(isian: IsianOprec): Promise<string> {
  const { data, error } = await supabase.rpc("oprec_kirim", {
    p_nama: isian.nama.trim(),
    p_angkatan: Number(isian.angkatan),
    p_wa: normalWa(isian.wa),
    p_divisi_utama: isian.divisi_utama,
    p_divisi_cadangan: isian.divisi_cadangan === "tidak-ada" ? null : isian.divisi_cadangan,
    p_alasan: isian.alasan.trim(),
    p_portofolio: isian.portofolio.trim() || null,
  });
  if (error || !data) throw galatData("Pendaftaran belum terkirim", error ?? {});
  return data as string;
}

/** Dipakai untuk buat akun, kirim ulang, dan lupa kata sandi: ketiganya tautan ke halaman kata sandi. */
export async function kirimTautanAkun(nim: string, nama?: string): Promise<void> {
  const full_name = nama?.trim();
  const { error } = await supabase.auth.signInWithOtp({
    email: emailDariNim(nim),
    options: {
      emailRedirectTo: `${window.location.origin}/oprec/sandi`,
      // "asal" dibaca handle_new_user supaya akun mahasiswa tidak mendapat profil pengurus
      data: { asal: "oprec", ...(full_name && { full_name }) },
    },
  });
  if (error) throw new Error(pesanGalatAkun(error));
}

export async function masukOprec(nim: string, sandi: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: emailDariNim(nim), password: sandi });
  if (error) throw new Error(pesanGalatAkun(error));
}

export async function simpanSandi(sandi: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: sandi });
  if (error) throw new Error(pesanGalatAkun(error));
}

export async function keluarOprec(): Promise<void> {
  try {
    for (const kunci of Object.keys(sessionStorage)) if (kunci.startsWith(AWALAN_DRAF)) sessionStorage.removeItem(kunci);
  } catch {}
  // sesi kedaluwarsa tanpa jaringan: supabase-js gagal sebelum menghapusnya, jadi jangan tampak sudah keluar
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw new Error("Belum bisa keluar. Periksa koneksi internet, lalu coba lagi.");
}
