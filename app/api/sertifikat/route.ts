import { supabase } from "@/lib/supabase/client";
import { ambilIp, bacaPermintaan } from "@/lib/utils/cek-sertifikat";
import type { BarisSertifikat, HasilCek } from "@/lib/types/sertifikat";

const jawab = (hasil: HasilCek, status: number) =>
  Response.json(hasil, { status, headers: { "Cache-Control": "no-store" } });

/**
 * POST /api/sertifikat  { nomor } atau { nama }
 *
 * Perantara ke fungsi cek_sertifikat supaya pengecekan berada di belakang Vercel Firewall.
 * Pembatas percobaan ada di database; kunci server membuat fungsinya tidak bisa dipanggil langsung.
 */
export async function POST(request: Request): Promise<Response> {
  const cari = bacaPermintaan(await request.text());
  if (!cari) return jawab({ status: "gagal" }, 400);

  const kunci = process.env.CEK_SERTIFIKAT_KUNCI?.trim();
  if (!kunci) {
    console.error("[cek-sertifikat] CEK_SERTIFIKAT_KUNCI belum diisi.");
    return jawab({ status: "gagal" }, 503);
  }

  const { data, error } = await supabase.rpc("cek_sertifikat", {
    p_nomor: "nomor" in cari ? cari.nomor : null,
    p_nama: "nama" in cari ? cari.nama : null,
    p_ip: ambilIp(request.headers),
    p_kunci: kunci,
  });

  if (data?.status === "tidak_ditemukan") return jawab({ status: "tidak_ditemukan" }, 200);
  if (data?.status === "dibatasi") return jawab({ status: "dibatasi" }, 429);
  if (data?.status !== "ok") {
    console.error("[cek-sertifikat] Pemeriksaan gagal:", error?.message ?? data?.status);
    return jawab({ status: "gagal" }, 503);
  }

  const daftar = (data.daftar as (BarisSertifikat & { gambar_path: string | null })[]).map(
    ({ gambar_path, ...isi }) => ({
      ...isi,
      gambarUrl: gambar_path ? supabase.storage.from("sertifikat").getPublicUrl(gambar_path).data.publicUrl : null,
    })
  );
  return jawab({ status: "ok", daftar }, 200);
}
