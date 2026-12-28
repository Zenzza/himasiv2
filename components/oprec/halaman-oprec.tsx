"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CaretDown, CheckCircle, ClipboardText } from "@phosphor-icons/react";
import JadwalSeleksi from "@/components/oprec/jadwal-seleksi";
import PanelDivisi from "@/components/oprec/panel-divisi";
import { SIAPKAN, SYARAT, TANYA } from "@/lib/data/oprec";
import { supabase } from "@/lib/supabase/client";
import { getInfoOprec } from "@/lib/supabase/oprec";
import { formatTanggal, statusPublik, tautanWa } from "@/lib/utils/oprec";
import type { InfoOprec, PeriodeInfo } from "@/lib/types/oprec";
import gaya from "./oprec.module.css";

type Panel = { chip?: string; dekat?: boolean; judul: string; isi: string; tombol?: [string, string] };

function panelStatus({ periode: p, hari_ini }: InfoOprec & { periode: PeriodeInfo }, status: "belum" | "buka" | "tutup"): Panel {
  const sisa = Math.round((Date.parse(p.tutup) - Date.parse(hari_ini)) / 86_400_000);
  const singkat = (t: string) => formatTanggal(t).split(" ").slice(0, 2).join(" ");
  return {
    buka: {
      chip: sisa > 0 ? `${sisa} hari lagi` : "Hari terakhir",
      dekat: sisa <= 10,
      judul: `Pendaftaran dibuka sampai ${formatTanggal(p.tutup)}`,
      isi: "Kamu perlu akun untuk mendaftar. Dari akun itu juga kamu melihat hasil seleksi dan jadwal wawancaramu.",
      tombol: ["Masuk untuk mendaftar", "/oprec/masuk"] as [string, string],
    },
    belum: {
      chip: `Dibuka ${singkat(p.buka)}`,
      judul: `Pendaftaran dibuka ${formatTanggal(p.buka)}`,
      isi: "Buat akun dari sekarang supaya kamu tinggal mengisi formulir saat pendaftaran dibuka.",
      tombol: ["Buat akun", "/oprec/akun"] as [string, string],
    },
    tutup: {
      chip: `Ditutup ${singkat(p.tutup)}`,
      judul: "Pendaftaran sudah ditutup",
      isi: "Sudah mendaftar? Masuk untuk melihat hasil seleksi dan jadwal wawancaramu.",
      tombol: ["Lihat pendaftaran saya", "/oprec/masuk"] as [string, string],
    },
  }[status];
}

function judulJadwal(p: PeriodeInfo): string {
  const [awal, akhir] = [p.buka, p.pengumuman_selesai].map((t) => formatTanggal(t).split(" ").slice(1).join(" "));
  return `Jadwal seleksi, ${awal === akhir ? awal : `${awal} sampai ${akhir}`}`;
}

/** Bagian yang hanya menampilkan, supaya setiap keadaan bisa diuji tanpa jaringan. */
export function IsiOprec({
  info,
  status,
  masuk,
  cobaLagi,
}: {
  info: InfoOprec | null;
  status: "memuat" | "siap" | "galat";
  masuk: boolean;
  cobaLagi: () => void;
}) {
  const refAksi = useRef<HTMLDivElement>(null);
  const [lekat, setLekat] = useState(false);

  const periode = info?.periode ?? null;
  const tahap = info ? statusPublik(info) : null;
  const panel: Panel =
    status === "galat"
      ? { judul: "Jadwal belum bisa dimuat", isi: "Periksa koneksi internetmu, lalu coba lagi. Divisi dan syaratnya tetap bisa kamu baca di bawah." }
      : info && periode && tahap && tahap !== "tanpa"
        ? panelStatus({ ...info, periode }, tahap)
        : { judul: "Pendaftaran belum dibuka", isi: "Jadwalnya tampil di halaman ini setelah ditetapkan panitia. Sambil menunggu, kenali dulu divisinya." };
  const tombol: Panel["tombol"] = panel.tombol && (masuk ? ["Lihat pendaftaran saya", "/oprec/saya"] : panel.tombol);
  const adaTombol = !!tombol;

  useEffect(() => {
    if (!refAksi.current || !adaTombol) return;
    const pantau = new IntersectionObserver(([e]) => setLekat(!e.isIntersecting && e.boundingClientRect.top < 0));
    pantau.observe(refAksi.current);
    return () => pantau.disconnect();
  }, [adaTombol]);

  const angkatan = periode && new Intl.ListFormat("id", { type: "disjunction" }).format(periode.angkatan.map(String));

  return (
    <div className={`${gaya.akar} ${gaya.wrap} w-full`}>
      {status === "memuat" ? (
        <section className={`${gaya.panel} ${gaya.pembuka} ${gaya.rangka}`} role="status">
          <span className="sr-only">Memuat jadwal pendaftaran</span>
        </section>
      ) : (
        <section className={`${gaya.panel} ${gaya.berfoto} ${gaya.pembuka}`} aria-label="Status pendaftaran" role={status === "galat" ? "alert" : undefined}>
          <div className={gaya.panelIsi}>
            {panel.chip && <span className={`${gaya.sisa} ${panel.dekat ? gaya.dekat : ""}`}>{panel.chip}</span>}
            <h2>{panel.judul}</h2>
            <p>{panel.isi}</p>
            <div className={gaya.aksi} ref={refAksi}>
              {tombol && (
                <Link className={`${gaya.tombol} ${gaya.terang}`} href={tombol[1]}>
                  {tombol[0]}
                </Link>
              )}
              {status === "galat" && (
                <button type="button" className={`${gaya.tombol} ${gaya.terang}`} onClick={cobaLagi}>
                  Coba lagi
                </button>
              )}
              <a className={`${gaya.tombol} ${gaya.garis}`} href="#divisi">
                Lihat divisi
              </a>
            </div>
          </div>
          <Image
            src="/tentang-6.jpg"
            width={1114}
            height={532}
            loading="eager"
            sizes="(min-width: 768px) 520px, 100vw"
            alt="Pengurus HIMASI melambaikan tangan ke kamera"
          />
        </section>
      )}

      {info && periode && (
        <section className={gaya.bagian} id="jadwal">
          <h2>{judulJadwal(periode)}</h2>
          <p>Hasil setiap tahap tampil di akunmu.</p>
          <JadwalSeleksi periode={periode} hariIni={info.hari_ini} />
        </section>
      )}

      <section className={gaya.bagian} id="divisi">
        <h2>Tiga divisi yang bisa kamu pilih</h2>
        <p>Kamu boleh memilih satu divisi utama dan satu cadangan.</p>
        <PanelDivisi bisaPilih={tahap === "buka"} />
      </section>

      <section className={`${gaya.bagian} ${gaya.syarat}`}>
        <Image src="/tentang-2.jpg" width={499} height={603} sizes="(min-width: 768px) 520px, 100vw" alt="Pengurus HIMASI berswafoto bersama di atas batu" />
        <div>
          <h2>Syarat mendaftar</h2>
          <ul>
            {[`Mahasiswa aktif Sistem Informasi ISB Atma Luhur${angkatan ? `, angkatan ${angkatan}` : ""}`, ...SYARAT].map((x) => (
              <li key={x}>
                <CheckCircle aria-hidden="true" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
          <h3>Siapkan sebelum mengisi formulir</h3>
          <ul>
            {SIAPKAN.map((x) => (
              <li key={x}>
                <ClipboardText aria-hidden="true" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${gaya.bagian} ${gaya.tanya}`}>
        <div>
          <h2>Pertanyaan yang sering muncul</h2>
          {periode?.kontak_panitia && (
            <p>
              Belum terjawab?{" "}
              <a
                className={gaya.teks}
                href={tautanWa(periode.kontak_panitia, "Halo panitia, saya ingin bertanya tentang Open Recruitment HIMASI.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                Hubungi panitia
              </a>
            </p>
          )}
        </div>
        <div>
          {[...TANYA, ["Apakah isian formulir bisa diubah?", `Bisa, sampai pendaftaran ditutup${periode ? ` pada ${formatTanggal(periode.tutup)}` : ""}.`]].map(
            ([tanya, jawab]) => (
              <details key={tanya}>
                <summary>
                  {tanya}
                  <CaretDown aria-hidden="true" />
                </summary>
                <p>{jawab}</p>
              </details>
            ),
          )}
        </div>
      </section>

      <section className={gaya.bagian}>
        <div className={`${gaya.panel} ${gaya.berfoto}`}>
          <div className={gaya.panelIsi}>
            <h2>Sampai bertemu di Ruang Himpunan</h2>
            <p>Hasil seleksi, jadwal wawancara, dan pengumuman tampil di akunmu, jadi kamu bisa memantaunya kapan saja.</p>
            {tombol && (
              <div className={gaya.aksi}>
                <Link className={`${gaya.tombol} ${gaya.terang}`} href={tombol[1]}>
                  {tombol[0]}
                </Link>
              </div>
            )}
          </div>
          <Image src="/tentang-3.jpg" width={955} height={483} sizes="(min-width: 768px) 520px, 100vw" alt="Pengurus HIMASI berfoto bersama di tepi pantai" />
        </div>
      </section>

      {tombol && (
        <div className={`${gaya.lekat} ${lekat ? gaya.tampil : ""}`}>
          <Link className={`${gaya.tombol} ${gaya.utama}`} href={tombol[1]}>
            {tombol[0]}
          </Link>
        </div>
      )}
    </div>
  );
}

export default function HalamanOprec() {
  const [data, setData] = useState<{ info: InfoOprec | null; status: "memuat" | "siap" | "galat" }>({ info: null, status: "memuat" });
  const [masuk, setMasuk] = useState(false);
  const [versi, setVersi] = useState(0);

  useEffect(() => {
    let aktif = true;
    getInfoOprec().then(
      (info) => aktif && setData({ info, status: "siap" }),
      () => aktif && setData({ info: null, status: "galat" }),
    );
    // Gagal membaca sesi hanya mengubah tujuan tombol; halaman masuk mengarahkan yang sudah masuk
    supabase.auth.getSession().then(
      ({ data: { session } }) => aktif && setMasuk(!!session),
      () => {},
    );
    return () => {
      aktif = false;
    };
  }, [versi]);

  return (
    <IsiOprec
      {...data}
      masuk={masuk}
      cobaLagi={() => {
        setData({ info: null, status: "memuat" });
        setVersi(versi + 1);
      }}
    />
  );
}
