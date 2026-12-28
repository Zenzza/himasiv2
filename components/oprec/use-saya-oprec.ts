"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { getSayaOprec } from "@/lib/supabase/oprec";
import type { SayaOprec } from "@/lib/types/oprec";

type Hasil = { status: "memuat" | "siap" | "galat"; saya: SayaOprec | null; pesan: string };
const MEMUAT: Hasil = { status: "memuat", saya: null, pesan: "" };

/** Data pendaftaran akun yang sedang masuk. Tanpa sesi: ke halaman masuk, lalu kembali ke alamat ini. */
export function useSayaOprec() {
  const router = useRouter();
  const [hasil, setHasil] = useState(MEMUAT);
  const [versi, setVersi] = useState(0);

  useEffect(() => {
    let aktif = true;
    (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!aktif) return;
      if (!data.session) {
        // Jaringan putus saat memperpanjang sesi bukan berarti belum masuk
        if (error?.name === "AuthRetryableFetchError") throw new Error("Periksa koneksi internet, lalu coba lagi.");
        router.replace(`/oprec/masuk?lanjut=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }
      const saya = await getSayaOprec();
      if (aktif) setHasil({ status: "siap", saya, pesan: "" });
    })().catch((err) => {
      if (aktif) setHasil({ status: "galat", saya: null, pesan: err instanceof Error ? err.message : "Coba lagi sebentar lagi." });
    });
    return () => {
      aktif = false;
    };
  }, [router, versi]);

  return {
    ...hasil,
    muatUlang: () => {
      setHasil(MEMUAT);
      setVersi(versi + 1);
    },
  };
}
