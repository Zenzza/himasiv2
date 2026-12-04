"use client";

import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { supabase } from "@/lib/supabase/client";

const PRIVAT = "storage://surat-arsip/";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { url: string; nama?: string | null };

/** Tautan unduh surat. Berkas privat dimintakan signed URL saat diklik; tautan lama dibuka apa adanya. */
export default function TautanBerkasSurat({ url, nama, ...props }: Props) {
  if (!url.startsWith(PRIVAT)) {
    return <a {...props} href={url} target="_blank" rel="noreferrer" download={nama || undefined} />;
  }

  const unduh = async (e: MouseEvent) => {
    e.preventDefault();
    const { data, error } = await supabase.storage
      .from("surat-arsip")
      .createSignedUrl(url.slice(PRIVAT.length), 60, { download: nama || true });
    if (error || !data) {
      window.alert("Berkas tidak bisa diunduh. Pastikan akun Anda punya akses persuratan, lalu coba lagi.");
      return;
    }
    // dikirim sebagai lampiran, jadi halaman tidak berpindah
    window.location.assign(data.signedUrl);
  };

  return <a {...props} href="#" onClick={unduh} />;
}
