"use client";

import Image from "next/image";
import { ChalkboardTeacher, Gift, GraduationCap, Laptop, SquaresFour, Trophy, type Icon } from "@phosphor-icons/react";
import { urlPoster } from "@/lib/supabase/informasi";
import { labelKategori, sisaHari, teksSisa } from "@/lib/utils/informasi";
import type { Informasi, KategoriInformasi } from "@/lib/types/informasi";
import gaya from "./informasi.module.css";

export const IKON_KATEGORI: Record<KategoriInformasi, Icon> = {
  lomba: Trophy,
  beasiswa: GraduationCap,
  gratis: Gift,
  workshop: ChalkboardTeacher,
  bootcamp: Laptop,
  lainnya: SquaresFour,
};

/** `utuh`: poster tampil penuh. Tanpa itu poster dipotong ke rasio kartu 4:5. */
export function PosterInformasi({ item, utuh = false }: { item: Informasi; utuh?: boolean }) {
  if (!item.poster_path) {
    const Ikon = IKON_KATEGORI[item.kategori];
    return (
      <div className={`${gaya.poster} ${gaya.tanpaPoster}`} aria-hidden="true">
        <Ikon />
        <b>{labelKategori(item.kategori)}</b>
      </div>
    );
  }
  const alt = `Poster ${item.judul}`;
  if (utuh) {
    return (
      <Image
        src={urlPoster(item.poster_path)}
        alt={alt}
        width={1080}
        height={1350}
        sizes="(min-width: 1024px) 400px, 280px"
        className={gaya.posterUtuh}
      />
    );
  }
  return (
    <div className={gaya.poster}>
      <Image src={urlPoster(item.poster_path)} alt={alt} fill sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw" />
    </div>
  );
}

export function ChipSisa({ item, hariIni }: { item: Informasi; hariIni: string }) {
  const sisa = sisaHari(item.tenggat, hariIni);
  const nada = sisa === null ? gaya.bebas : sisa >= 0 && sisa <= 7 ? gaya.dekat : "";
  return <span className={`${gaya.sisa} ${nada}`}>{teksSisa(sisa)}</span>;
}
