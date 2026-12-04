"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { persen, type CalonHasil } from "@/lib/utils/reveal";
import s from "./reveal.module.css";

/** Penutup pengumuman: foto, nama, visi, dan misi calon terpilih. */
export default function ProfilTerpilih({ calon, total }: { calon: CalonHasil; total: number }) {
  const akar = useRef<HTMLElement>(null);
  const [rusak, setRusak] = useState(false);
  const nomor = String(calon.no).padStart(2, "0");

  // huruf mengecil sampai teks muat; bila di 18 px masih panjang, bisa digulir
  useLayoutEffect(() => {
    const paskan = () =>
      akar.current?.querySelectorAll<HTMLElement>("[data-gulir]").forEach((el) => {
        let ukuran = 30;
        el.style.fontSize = `${ukuran}px`;
        while (ukuran > 18 && el.scrollHeight > el.clientHeight) el.style.fontSize = `${--ukuran}px`;
      });
    paskan();
    window.addEventListener("resize", paskan);
    return () => window.removeEventListener("resize", paskan);
  }, [calon]);

  return (
    <section ref={akar} className={s.profil} aria-labelledby="nama-terpilih" aria-live="polite">
      <div className={s.profilFoto}>
        {calon.foto && !rusak ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={calon.foto} alt={calon.nama} width={460} height={600} onError={() => setRusak(true)} />
        ) : (
          <span>{nomor}</span>
        )}
      </div>

      <div className={s.profilIsi}>
        <h2 id="nama-terpilih">{calon.nama}</h2>
        <p className={s.profilSuara}>
          Ketua HIMASI terpilih · Nomor urut {nomor} · {calon.suara} suara ({persen(calon.suara, total)})
        </p>

        <div className={`${s.profilKertas} ${calon.visi && calon.misi ? s.profilDua : ""}`}>
          {calon.visi && (
            <div className={s.profilBagian}>
              <h3>Visi</h3>
              <div data-gulir className={s.profilTeks}>{calon.visi}</div>
            </div>
          )}
          {calon.misi && (
            <div className={s.profilBagian}>
              <h3>Misi</h3>
              <div data-gulir className={s.profilTeks}>{calon.misi}</div>
            </div>
          )}
          {!calon.visi && !calon.misi && <p className={s.profilTeks}>Visi dan misi belum diisi di dashboard.</p>}
        </div>
      </div>
    </section>
  );
}
