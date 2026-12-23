"use client";

import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { supabase } from "@/lib/supabase/client";
import { siapkanBerkasSurat } from "@/lib/supabase/persuratan";
import type { SuratArsipItem } from "@/lib/types/persuratan";
import { adalahDocx } from "@/lib/utils/nomor-docx";

const PRIVAT = "storage://surat-arsip/";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { surat: SuratArsipItem };

/**
 * Tautan unduh surat. Surat keluar bernomor yang berkasnya Word diunduh dengan nomor terisi; berkas privat lain
 * dimintakan signed URL saat diklik; tautan lama dibuka apa adanya.
 */
export default function TautanBerkasSurat({ surat, ...props }: Props) {
  const url = surat.file_url ?? "";
  const nama = surat.file_name;

  if (surat.jenis_surat === "keluar" && surat.nomor_urut !== null && adalahDocx(nama)) {
    const unduhBernomor = async (e: MouseEvent) => {
      e.preventDefault();
      try {
        const alamat = URL.createObjectURL(await siapkanBerkasSurat(surat));
        const a = document.createElement("a");
        a.href = alamat;
        a.download = nama ?? "surat.docx";
        a.click();
        setTimeout(() => URL.revokeObjectURL(alamat), 60_000);
      } catch (err) {
        window.alert(err instanceof Error ? err.message : "Berkas tidak bisa diunduh. Coba lagi.");
      }
    };
    return <a {...props} href="#" onClick={unduhBernomor} />;
  }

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
