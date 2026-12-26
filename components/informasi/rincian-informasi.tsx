"use client";

import { useState } from "react";
import { ArrowSquareOut, CalendarBlank, CheckCircle, ShareNetwork } from "@phosphor-icons/react";
import { IKON_KATEGORI, PosterInformasi } from "@/components/informasi/kartu-poster";
import {
  formatTanggalInfo,
  labelKategori,
  pecahRincian,
  pecahSyarat,
  sisaHari,
  statusInfo,
  tautanKalender,
  teksSisa,
} from "@/lib/utils/informasi";
import { urlWebAman } from "@/lib/utils/url-aman";
import type { Informasi } from "@/lib/types/informasi";
import gaya from "./informasi.module.css";

const ALAMAT_WEB = process.env.NEXT_PUBLIC_SITE_URL || "https://himasi.web.id";

interface RincianInformasiProps {
  item: Informasi;
  hariIni: string;
  idJudul: string;
  tingkatJudul: "h1" | "h2";
}

export default function RincianInformasi({ item, hariIni, idJudul, tingkatJudul: Judul }: RincianInformasiProps) {
  const [pesan, setPesan] = useState("");
  const SubJudul = Judul === "h1" ? "h2" : "h3";
  const Ikon = IKON_KATEGORI[item.kategori];
  const lewat = statusInfo(item, hariIni) === "lewat";
  const gratis = item.kategori === "gratis";
  const rincian = pecahRincian(item.rincian);
  const syarat = pecahSyarat(item.syarat);
  const tautan = urlWebAman(item.tautan);

  const kapan = item.tenggat
    ? `${lewat ? "Pendaftaran tutup" : gratis ? "Batas klaim" : "Tenggat daftar"} ${formatTanggalInfo(item.tenggat, true)}`
    : `Bisa ${gratis ? "diklaim" : "didaftar"} kapan saja`;

  const bagikan = async () => {
    const url = `${window.location.origin}/informasi/${item.slug}`;
    if (navigator.share) {
      // ditolak = pengunjung menutup menu bagikan
      await navigator.share({ title: item.judul, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setPesan("Tautan disalin.");
    } catch {
      setPesan(`Tautan belum bisa disalin otomatis: ${url}`);
    }
  };

  return (
    <div className={gaya.rincian}>
      <div className={`${gaya.kepala} ${lewat ? gaya.kepalaLewat : ""}`}>
        <p className={gaya.besar}>{teksSisa(sisaHari(item.tenggat, hariIni))}</p>
        <p className={gaya.kecil}>{kapan}</p>
      </div>

      <div className={gaya.isi}>
        <p className={gaya.meta}>
          <Ikon aria-hidden="true" />
          <span>{labelKategori(item.kategori)}</span>
        </p>
        <Judul id={idJudul} className={gaya.judul}>
          {item.judul}
        </Judul>
        {lewat && (
          <p className={gaya.catatan}>Pendaftaran sudah tutup. Info ini tetap ada supaya kamu bisa bersiap jika dibuka lagi.</p>
        )}
        <p className={gaya.ringkasan}>{item.ringkasan}</p>
        <dl className={gaya.fakta}>
          <dt>Penyelenggara</dt>
          <dd>{item.penyelenggara}</dd>
          <dt>Biaya</dt>
          <dd>{item.biaya}</dd>
          {rincian.map(
            (r, i) =>
              r.label && (
                <div key={i} className={gaya.faktaBaris}>
                  <dt>{r.label}</dt>
                  <dd>{r.isi}</dd>
                </div>
              )
          )}
        </dl>
        {rincian.map((r, i) => !r.label && <p key={i} className={gaya.ringkasan}>{r.isi}</p>)}
        {syarat.length > 0 && (
          <>
            <SubJudul className={gaya.subJudul}>Syarat</SubJudul>
            <ul className={gaya.syarat}>
              {syarat.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </>
        )}
        {item.poster_path && (
          <div className={gaya.posterDalam}>
            <PosterInformasi item={item} utuh />
          </div>
        )}
        <p className={gaya.dicek}>
          <CheckCircle aria-hidden="true" />
          Dicek pengurus {formatTanggalInfo(item.dicek_pada)}
        </p>
      </div>

      <div className={gaya.aksi}>
        <p role="status" className={gaya.pesan}>
          {pesan}
        </p>
        {tautan && (
          <a href={tautan} target="_blank" rel="noopener noreferrer" className={lewat ? gaya.kedua : gaya.utama}>
            {lewat ? "Lihat situs resmi" : gratis ? "Klaim di situs resmi" : "Daftar di situs resmi"}
            <ArrowSquareOut aria-hidden="true" />
          </a>
        )}
        {item.tenggat && !lewat && (
          <a
            href={tautanKalender(item, `${ALAMAT_WEB}/informasi/${item.slug}`)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Simpan tenggat ke Google Calendar"
            title="Simpan tenggat ke Google Calendar"
            className={gaya.ikon}
          >
            <CalendarBlank aria-hidden="true" />
          </a>
        )}
        <button type="button" onClick={bagikan} aria-label="Bagikan info" title="Bagikan info" className={gaya.ikon}>
          <ShareNetwork aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
