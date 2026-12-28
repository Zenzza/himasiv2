"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Camera, Check, Handshake, Plus, Storefront } from "@phosphor-icons/react";
import { INFO_DIVISI } from "@/lib/data/oprec";
import { labelDivisi } from "@/lib/utils/oprec";
import gaya from "./oprec.module.css";

const IKON = { MEDKOMINFO: Camera, HUMAS: Handshake, "BISNIS KREATIF": Storefront };

export default function PanelDivisi({ bisaPilih }: { bisaPilih: boolean }) {
  const [aktif, setAktif] = useState(0);
  return (
    <ul className={gaya.divisi}>
      {INFO_DIVISI.map((d, n) => {
        const Ikon = IKON[d.id];
        const label = labelDivisi(d.id);
        const buka = () => setAktif(n);
        return (
          <li
            key={d.id}
            className={n === aktif ? gaya.aktif : undefined}
            style={{ "--c": d.warna, "--p": d.posisi, "--g": d.geser, "--tinggi": d.skala } as CSSProperties}
            // pointermove, bukan pointerover: mouse yang diam tidak boleh merebut panel dari pemakai papan ketik
            onPointerMove={(e) => e.pointerType === "mouse" && buka()}
            onFocus={buka}
            onClick={buka}
          >
            <div className={gaya.foto}>
              <Image src={d.foto.src} width={d.foto.lebar} height={d.foto.tinggi} alt={d.foto.alt} sizes="(min-width: 1024px) 640px, 100vw" />
            </div>
            <button
              type="button"
              className={gaya.bukaDivisi}
              aria-expanded={n === aktif}
              aria-controls={`divisi-${n}`}
              aria-label={`Lihat kerja Divisi ${label}`}
            >
              <Plus aria-hidden="true" />
            </button>
            <div className={gaya.divisiTeks}>
              <div className={gaya.tanda}>
                <Ikon aria-hidden="true" />
              </div>
              <h3 className={gaya.namaDivisi}>{label}</h3>
              <div className={gaya.rinci} id={`divisi-${n}`}>
                <p>{d.nama}</p>
                <ul>
                  {d.kerja.map((k) => (
                    <li key={k}>
                      <Check aria-hidden="true" />
                      {k}
                    </li>
                  ))}
                </ul>
                {bisaPilih && (
                  <Link className={`${gaya.tombol} ${gaya.terang}`} href={`/oprec/formulir?divisi=${encodeURIComponent(d.id)}`}>
                    Pilih {label}
                  </Link>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
