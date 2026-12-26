"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MagnifyingGlass, SquaresFour, WarningCircle, X } from "@phosphor-icons/react";
import { ChipSisa, IKON_KATEGORI, PosterInformasi } from "@/components/informasi/kartu-poster";
import RincianInformasi from "@/components/informasi/rincian-informasi";
import { getInformasiTerbit } from "@/lib/supabase/informasi";
import { afterOpening } from "@/lib/utils/opening";
import {
  KATEGORI_INFORMASI,
  hariIniWIB,
  labelKategori,
  saringInformasi,
  segeraTutup,
  statusInfo,
  type StatusInfo,
} from "@/lib/utils/informasi";
import type { Informasi, KategoriInformasi } from "@/lib/types/informasi";
import gaya from "./informasi.module.css";

type Kategori = KategoriInformasi | "semua";
const KATEGORI: { id: Kategori; label: string }[] = [{ id: "semua", label: "Semua" }, ...KATEGORI_INFORMASI];
const STATUS: { id: StatusInfo; label: string }[] = [
  { id: "buka", label: "Masih buka" },
  { id: "lewat", label: "Sudah lewat" },
];

const infoDiAlamat = () => new URLSearchParams(window.location.search).get("info");

/** Dipakai juga sebagai fallback Suspense halaman. */
export function KerangkaPapan() {
  return (
    <div role="status" aria-label="Memuat info">
      <div className={gaya.papan} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={gaya.kerangka}>
            <div className={gaya.poster} />
            <span />
            <span />
          </div>
        ))}
      </div>
    </div>
  );
}

function JendelaRincian({ item, hariIni, onTutup }: { item: Informasi; hariIni: string; onTutup: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const tekanDiLatar = useRef(false);

  // Layout effect: close() harus jalan sebelum elemennya dilepas, supaya fokus kembali ke kartu
  useLayoutEffect(() => {
    const dialog = ref.current;
    // <dialog> selalu paling atas, jadi tanpa ini ia menimpa layar pembuka
    const batal = afterOpening(() => dialog?.showModal());
    return () => {
      batal();
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="judul-rincian"
      className={`${gaya.jendela} ${item.poster_path ? gaya.berposter : ""}`}
      onClose={(e) => {
        if (!e.currentTarget.open) onTutup();
      }}
      onPointerDown={(e) => {
        tekanDiLatar.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        // Seleksi teks yang berakhir di luar tidak menutup jendela
        if (e.target === e.currentTarget && tekanDiLatar.current) e.currentTarget.close();
      }}
    >
      <button type="button" className={gaya.tutup} aria-label="Tutup rincian" onClick={() => ref.current?.close()}>
        <X weight="bold" aria-hidden="true" />
      </button>
      <div className={gaya.jendelaIsi}>
        {item.poster_path && (
          <div className={gaya.posterLuar}>
            <PosterInformasi item={item} utuh />
          </div>
        )}
        <RincianInformasi item={item} hariIni={hariIni} idJudul="judul-rincian" tingkatJudul="h2" />
      </div>
    </dialog>
  );
}

export default function PapanInformasi() {
  const [daftar, setDaftar] = useState<Informasi[] | null>(null);
  const [gagal, setGagal] = useState(false);
  const [versi, setVersi] = useState(0);
  const [status, setStatus] = useState<StatusInfo>("buka");
  const [kategori, setKategori] = useState<Kategori>("semua");
  const [cari, setCari] = useState("");
  const inputCari = useRef<HTMLInputElement>(null);
  const slug = useSearchParams().get("info");

  useEffect(() => {
    let aktif = true;
    getInformasiTerbit()
      .then((data) => {
        if (aktif) setDaftar(data);
      })
      .catch((err) => {
        console.error("[informasi]", err);
        if (aktif) setGagal(true);
      });
    return () => {
      aktif = false;
    };
  }, [versi]);

  const hariIni = hariIniWIB();
  const semua = daftar ?? [];
  const tampil = saringInformasi(semua, { status, kategori, cari, hariIni });
  const segera = segeraTutup(semua, hariIni);
  const dibuka = semua.find((i) => i.slug === slug);

  const jumlah = (id: Kategori) =>
    semua.filter((i) => statusInfo(i, hariIni) === status && (id === "semua" || i.kategori === id)).length;

  const buka = (e: MouseEvent<HTMLAnchorElement>, item: Informasi) => {
    // Ctrl+klik dan sejenisnya tetap membuka halaman rincian di tab baru
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // Ketukan kedua sebelum jendela tampil: nilai useSearchParams belum berubah, alamatnya sudah
    if (infoDiAlamat() === item.slug) return;
    window.history.pushState({ dariDaftar: true }, "", `/informasi?info=${item.slug}`);
  };

  const tutup = () => {
    if (infoDiAlamat() === null) return; // sudah ditutup lewat tombol Kembali
    if (window.history.state?.dariDaftar) window.history.back();
    else window.history.replaceState(null, "", "/informasi");
  };

  const reset = () => {
    setCari("");
    setKategori("semua");
    setStatus("buka");
    inputCari.current?.focus();
  };

  const pilihanKategori = (
    <>
      {KATEGORI.map((k) => {
        const Ikon = k.id === "semua" ? SquaresFour : IKON_KATEGORI[k.id];
        return (
          <button key={k.id} type="button" className={gaya.chip} aria-pressed={kategori === k.id} onClick={() => setKategori(k.id)}>
            <Ikon aria-hidden="true" />
            {k.label}
            {daftar && <span>{jumlah(k.id)}</span>}
          </button>
        );
      })}
    </>
  );

  const kosong = () => {
    const q = cari.trim();
    const Ikon = q ? MagnifyingGlass : kategori === "semua" ? SquaresFour : IKON_KATEGORI[kategori];
    const nama = kategori === "semua" ? "" : ` ${kategori === "lainnya" ? "lain" : labelKategori(kategori)}`;
    const adaLewat =
      !q && status === "buka" && semua.some((i) => (kategori === "semua" || i.kategori === kategori) && statusInfo(i, hariIni) === "lewat");
    return (
      <div className={gaya.kosong}>
        <Ikon aria-hidden="true" />
        <h2>
          {q
            ? `Tidak ada info yang cocok dengan “${q}”`
            : status === "lewat"
              ? `Belum ada info${nama} yang lewat`
              : `Belum ada info${nama} yang buka`}
        </h2>
        <p>
          {q
            ? `Coba kata yang lebih pendek${kategori === "semua" ? "" : ", atau cari di semua kategori"}.`
            : kategori === "lainnya"
              ? "Info magang, relawan, dan sertifikasi akan tampil di sini."
              : "Info baru akan tampil di sini setelah dicek pengurus."}
        </p>
        <div>
          {(q || kategori !== "semua" || status !== "buka") && (
            <button type="button" className={gaya.utama} onClick={reset}>
              {q ? "Hapus pencarian dan filter" : "Lihat semua info"}
            </button>
          )}
          {adaLewat && (
            <button type="button" className={gaya.kedua} onClick={() => setStatus("lewat")}>
              Lihat yang sudah lewat
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className={gaya.alat}>
        <div className={gaya.cari} role="search">
          <MagnifyingGlass aria-hidden="true" />
          <input
            ref={inputCari}
            type="search"
            aria-label="Cari info"
            placeholder="Cari judul atau penyelenggara"
            autoComplete="off"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
          {cari && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => {
                setCari("");
                inputCari.current?.focus();
              }}
            >
              <X weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className={gaya.status} role="group" aria-label="Status pendaftaran">
          {STATUS.map((s) => (
            <button key={s.id} type="button" aria-pressed={status === s.id} onClick={() => setStatus(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className={gaya.chips} role="group" aria-label="Kategori">
          {pilihanKategori}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {daftar && `${tampil.length} info ditemukan`}
      </p>

      <div className={gaya.dua}>
        <div>
          {gagal ? (
            <div className={gaya.kosong} role="alert">
              <WarningCircle aria-hidden="true" />
              <h2>Info belum bisa dimuat</h2>
              <p>Periksa koneksi internetmu, lalu coba lagi.</p>
              <div>
                <button
                  type="button"
                  className={gaya.utama}
                  onClick={() => {
                    setGagal(false);
                    setVersi((v) => v + 1);
                  }}
                >
                  Coba lagi
                </button>
              </div>
            </div>
          ) : !daftar ? (
            <KerangkaPapan />
          ) : tampil.length === 0 ? (
            kosong()
          ) : (
            <>
              <p className={gaya.hasil}>
                <b>{tampil.length} info</b> {status === "lewat" ? "sudah lewat" : "masih buka"}
                {kategori !== "semua" && ` di ${labelKategori(kategori)}`}
                {status === "buka" && ", tenggat terdekat dulu"}
              </p>
              <ul className={`${gaya.papan} ${status === "lewat" ? gaya.papanLewat : ""}`}>
                {tampil.map((item) => (
                  <li key={item.id}>
                    <Link href={`/informasi/${item.slug}`} prefetch={false} onClick={(e) => buka(e, item)} className={gaya.kartu}>
                      <PosterInformasi item={item} />
                      <ChipSisa item={item} hariIni={hariIni} />
                      <h2>{item.judul}</h2>
                      <p>
                        {labelKategori(item.kategori)} · {item.biaya}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <aside className={gaya.samping}>
          <div className={gaya.kotak}>
            <h2>Kategori</h2>
            <div role="group" aria-label="Kategori">
              {pilihanKategori}
            </div>
          </div>
          {segera.length > 0 && (
            <div className={`${gaya.kotak} ${gaya.segera}`}>
              <h2>Segera tutup</h2>
              <ul>
                {segera.map((item) => (
                  <li key={item.id}>
                    <Link href={`/informasi/${item.slug}`} prefetch={false} onClick={(e) => buka(e, item)}>
                      <span>{item.judul}</span>
                      <ChipSisa item={item} hariIni={hariIni} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {dibuka && <JendelaRincian key={dibuka.id} item={dibuka} hariIni={hariIni} onTutup={tutup} />}
    </>
  );
}
