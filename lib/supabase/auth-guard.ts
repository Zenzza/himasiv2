import { supabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/aspirasi";
import { createUserClient } from "@/lib/supabase/user-client";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface ServerAuthCheckResult {
  authorized: boolean;
  userId?: string;
  email?: string;
  error?: string;
  isSimulated?: boolean;
  // Client yang membawa JWT pengguna; kosong untuk mode simulasi
  client?: SupabaseClient;
  status?: 401 | 403;
}

/**
 * Server-side guard untuk memverifikasi bahwa request API berasal dari pengurus
 * yang telah terautentikasi (memiliki sesi login aktif di Supabase).
 *
 * Mekanisme Pemeriksaan:
 * 1. Bearer JWT token diverifikasi melalui layanan autentikasi Supabase (`supabase.auth.getUser(token)`).
 * 2. Jika kredensial Supabase belum disetel (mode offline, preview, atau unit test),
 *    sistem menggunakan mode simulasi terisolasi agar workflow tidak terputus.
 */
export async function verifyServerAdminAuth(request: Request): Promise<ServerAuthCheckResult> {
  // Jika Supabase environment credentials belum disetel (preview / test runner)
  if (!isSupabaseConfigured()) {
    // di produksi env yang hilang berarti salah pasang, bukan izin untuk siapa pun
    if (process.env.NODE_ENV === "production") {
      return { authorized: false, error: "Akses ditolak: server belum dikonfigurasi." };
    }
    return {
      authorized: true,
      isSimulated: true,
      userId: "simulated-admin",
      email: "himasi@atmaluhur.ac.id",
    };
  }

  const authHeader = request.headers.get("authorization") || "";
  const tokenFromBearer = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!tokenFromBearer) {
    return {
      authorized: false,
      error: "Akses ditolak: Token otorisasi tidak ditemukan. Silakan login sebagai pengurus.",
    };
  }

  try {
    const { data, error } = await supabase.auth.getUser(tokenFromBearer);

    if (error || !data?.user) {
      return {
        authorized: false,
        error: "Akses ditolak: Sesi pengurus tidak valid atau telah kedaluwarsa. Silakan login ulang.",
      };
    }

    const client = createUserClient(tokenFromBearer);
    const { data: bolehAspirasi, error: rpcError } = await client.rpc("can_access_tab", { tab: "aspirasi" });
    if (rpcError || bolehAspirasi !== true) {
      return {
        authorized: false,
        status: 403,
        error: "Akses ditolak: role Anda tidak dapat mengelola aspirasi.",
      };
    }

    return {
      authorized: true,
      userId: data.user.id,
      email: data.user.email,
      client,
    };
  } catch (err: unknown) {
    console.error("[verifyServerAdminAuth] Error validating auth token:", err);
    return {
      authorized: false,
      error: "Terjadi kesalahan saat memverifikasi kredensial pengurus.",
    };
  }
}
