"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { getCurrentUserProfile } from "@/lib/supabase/users";
import { canAccessTab } from "@/lib/types/auth";
import { fetchRevealData, type DataReveal } from "@/lib/supabase/voting-reveal";
import PapanPlano from "./papan-plano";
import s from "./reveal.module.css";

type Layar = { jenis: "memuat" } | { jenis: "ditolak" } | { jenis: "gagal"; pesan: string } | { jenis: "data"; data: DataReveal };

function Pesan({ judul, isi, children }: { judul: string; isi: string; children?: React.ReactNode }) {
  return (
    <div className={s.layar} style={{ display: "flex" }}>
      <div className={s.pesan} role="status">
        <strong>{judul}</strong>
        <p>{isi}</p>
        {children}
      </div>
    </div>
  );
}

export default function RevealScreen() {
  const router = useRouter();
  const sesiId = useSearchParams().get("sesi");
  const [layar, setLayar] = useState<Layar>({ jenis: "memuat" });

  // Hasil dibaca sekali saat dibuka (bukan langsung) supaya angka tidak berubah di tengah pengumuman.
  const muat = useCallback(async (): Promise<Layar | null> => {
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.user) {
        router.replace("/login");
        return null;
      }
      const profil = await getCurrentUserProfile({ id: data.session.user.id, email: data.session.user.email });
      if (!profil) return { jenis: "gagal", pesan: "Profil akun tidak terbaca." };
      if (!canAccessTab(profil.role, "voting")) return { jenis: "ditolak" };
      if (!sesiId) return { jenis: "gagal", pesan: "Buka halaman ini dari tombol Layar Pengumuman di dashboard." };
      return { jenis: "data", data: await fetchRevealData(sesiId) };
    } catch (err) {
      console.error("[Reveal] Gagal memuat hasil:", err);
      return { jenis: "gagal", pesan: "Periksa koneksi internet, lalu coba lagi." };
    }
  }, [router, sesiId]);

  useEffect(() => {
    let aktif = true;
    void muat().then((hasil) => {
      if (aktif && hasil) setLayar(hasil);
    });
    return () => {
      aktif = false;
    };
  }, [muat]);

  const cobaLagi = () => {
    setLayar({ jenis: "memuat" });
    void muat().then((hasil) => hasil && setLayar(hasil));
  };
  const tombolCoba = <button type="button" onClick={cobaLagi}>Coba lagi</button>;
  const keDashboard = <Link href="/dashboard?tab=voting">Ke dashboard voting</Link>;

  if (layar.jenis === "memuat")
    return <Pesan judul="Mengambil hasil suara" isi="Tunggu sampai papan siap sebelum menyalakan proyektor." />;
  if (layar.jenis === "ditolak")
    return <Pesan judul="Tidak punya akses" isi="Layar pengumuman hanya untuk akun yang mengelola E-Voting.">{keDashboard}</Pesan>;
  if (layar.jenis === "gagal")
    return <Pesan judul="Hasil gagal dimuat" isi={layar.pesan}>{tombolCoba}</Pesan>;

  const { data } = layar;
  if (data.status === "terkunci")
    return (
      <Pesan judul="Hasil belum dibuka" isi="Buka kunci kotak suara di dashboard E-Voting, lalu coba lagi.">
        {tombolCoba}
      </Pesan>
    );
  // Nol suara bisa berarti policy database menyaring diam-diam: jangan diumumkan sebagai hasil.
  if (data.total === 0 || data.calon.length === 0)
    return (
      <Pesan judul="Tidak ada suara yang terbaca" isi="Periksa kandidat dan hak akses akun sebelum mengumumkan apa pun.">
        {tombolCoba}
      </Pesan>
    );

  return (
    <PapanPlano
      key={data.sesi.id}
      judul={data.sesi.judul}
      periode={data.sesi.tahun_periode}
      calon={data.calon}
      total={data.total}
      dpt={data.dpt}
    />
  );
}
