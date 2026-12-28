"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowsClockwise, SealCheck, UserCircle } from "@phosphor-icons/react";
import gaya from "./kartu-peserta.module.css";

const CAP = ["Daftar", "Seleksi berkas", "Wawancara", "Anggota"];

interface Props {
  nama: string;
  nim: string;
  periode: string;
  divisi: string;
  status: string;
  cap: number;
  anggota?: boolean;
  /** Jumlah tahap yang ditulis di belakang kartu. */
  tahap?: number;
}

/** Pegas kartu: jatuh, ayun mengikuti mouse, seret, dan balik. Berhenti sendiri saat diam. */
function gerakkan(kartu: HTMLElement, onSisi: (belakang: boolean) => void) {
  const putar = kartu.querySelector<HTMLElement>("[data-putar]")!;
  const tali = kartu.querySelector<HTMLElement>("[data-tali]")!;
  const panel = kartu.closest("section, aside") ?? kartu;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");
  const halus = matchMedia("(hover: hover) and (pointer: fine)");
  let y = -620, vy = 0, r = 0, vr = 0, m = 0, vm = 0;
  let dasar = 0, geserR = 0, geserM = 0, raf = 0, lalu = 0;
  let seret: { x: number; r: number; jauh: number; t: number; lx: number } | null = null;

  const sisi = () => onSisi(Math.abs(Math.round(dasar / 180)) % 2 === 1);

  const lukis = () => {
    kartu.style.transform = `translateY(${y}px)`;
    tali.style.transform = `rotateY(${(r - dasar) * 0.45}deg)`;
    putar.style.transform = `rotateX(${m}deg) rotateY(${r}deg)`;
    const k = Math.sin((r * Math.PI) / 180);
    kartu.style.setProperty("--k", k.toFixed(3));
    kartu.style.setProperty("--ka", Math.abs(k).toFixed(3));
  };

  const langkah = (t: number) => {
    let sisa = Math.min(0.05, (t - lalu) / 1000 || 0.016);
    lalu = t;
    for (; sisa > 0; sisa -= 0.008) {
      const dt = Math.min(0.008, sisa);
      vy += (-95 * y - 12 * vy) * dt;
      y += vy * dt;
      if (!seret) {
        vr += (46 * (dasar + geserR - r) - 7.5 * vr) * dt;
        r += vr * dt;
      }
      vm += (90 * (geserM - m) - 12 * vm) * dt;
      m += vm * dt;
    }
    const diam =
      !seret &&
      Math.abs(y) + Math.abs(vy) < 0.3 &&
      Math.abs(dasar + geserR - r) + Math.abs(vr) < 0.15 &&
      Math.abs(geserM - m) + Math.abs(vm) < 0.1;
    if (diam) {
      r = dasar + geserR;
      y = 0;
    }
    lukis();
    raf = diam ? 0 : requestAnimationFrame(langkah);
  };

  const gerak = () => {
    if (tenang.matches) {
      cancelAnimationFrame(raf);
      raf = y = vy = vr = vm = m = 0;
      r = dasar;
      lukis();
    } else if (!raf) {
      lalu = performance.now();
      raf = requestAnimationFrame(langkah);
    }
  };

  const balik = () => {
    dasar += 180;
    sisi();
    gerak();
  };

  const tekan = (e: PointerEvent) => {
    seret = { x: e.clientX, r, jauh: 0, t: e.timeStamp, lx: e.clientX };
    putar.setPointerCapture(e.pointerId);
    gerak();
  };
  const geser = (e: PointerEvent) => {
    if (!seret) return;
    const dx = e.clientX - seret.x;
    seret.jauh = Math.max(seret.jauh, Math.abs(dx));
    vr = ((e.clientX - seret.lx) * 0.7) / Math.max(0.008, (e.timeStamp - seret.t) / 1000);
    seret.t = e.timeStamp;
    seret.lx = e.clientX;
    if (!tenang.matches) r = seret.r + dx * 0.7;
  };
  const lepas = (e: PointerEvent) => {
    if (!seret) return;
    const klik = e.type === "pointerup" && seret.jauh < 6;
    seret = null;
    geserR = 0;
    if (klik) return balik();
    vr = Math.max(-900, Math.min(900, vr));
    if (!tenang.matches) dasar = Math.round((r + vr * 0.12) / 180) * 180;
    sisi();
    gerak();
  };
  const sorot = (e: PointerEvent) => {
    if (seret || !halus.matches || tenang.matches) return;
    const p = panel.getBoundingClientRect();
    if (e.clientX > p.left && e.clientX < p.right && e.clientY > p.top && e.clientY < p.bottom) {
      const b = kartu.getBoundingClientRect();
      geserR = Math.max(-24, Math.min(24, (e.clientX - b.left - b.width / 2) / 14));
      geserM = Math.max(-7, Math.min(7, (b.top + b.height / 2 - e.clientY) / 40));
    } else if (geserR || geserM) geserR = geserM = 0;
    else return;
    gerak();
  };

  putar.addEventListener("pointerdown", tekan);
  putar.addEventListener("pointermove", geser);
  putar.addEventListener("pointerup", lepas);
  putar.addEventListener("pointercancel", lepas);
  window.addEventListener("pointermove", sorot, { passive: true });
  tenang.addEventListener("change", gerak);
  gerak();

  return {
    balik,
    berhenti() {
      cancelAnimationFrame(raf);
      putar.removeEventListener("pointerdown", tekan);
      putar.removeEventListener("pointermove", geser);
      putar.removeEventListener("pointerup", lepas);
      putar.removeEventListener("pointercancel", lepas);
      window.removeEventListener("pointermove", sorot);
      tenang.removeEventListener("change", gerak);
    },
  };
}

export default function KartuPeserta({ nama, nim, periode, divisi, status, cap, anggota = false, tahap = CAP.length }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const kendali = useRef<ReturnType<typeof gerakkan> | null>(null);
  const [belakang, setBelakang] = useState(false);

  useEffect(() => {
    kendali.current = gerakkan(ref.current!, setBelakang);
    return () => kendali.current?.berhenti();
  }, []);

  const jenis = anggota ? "Kartu Anggota" : "Kartu Peserta";
  const inisial = nama.trim().split(/\s+/).slice(0, 2).map((x) => x.charAt(0)).join("").toUpperCase();

  return (
    <div className={gaya.panggung}>
      <div ref={ref} role="group" aria-label={jenis} className={`${gaya.kartu} ${anggota ? gaya.anggota : ""}`}>
        <div className={gaya.tali} data-tali aria-hidden="true">
          <b>HIMASI</b>
        </div>
        <div className={gaya.putar} data-putar>
          {[-4, -2, 0, 2, 4].map((z) => (
            <div key={z} className={gaya.tepi} style={{ transform: `translateZ(${z}px)` }} />
          ))}
          <div className={gaya.muka} aria-hidden={belakang}>
            <div className={gaya.lubang} />
            <div className={gaya.kepala}>
              <img src="/logo-himasi.png" alt="" width={40} height={40} draggable={false} />
              <div>
                {jenis}
                <small>Open Recruitment {periode}</small>
              </div>
            </div>
            <div className={gaya.inisial} aria-hidden="true">
              {inisial || <UserCircle />}
            </div>
            <p className={gaya.nama}>{nama.trim() || "Namamu di sini"}</p>
            <p className={gaya.nim}>NIM {nim}</p>
            <div className={gaya.dasar}>
              <span>{divisi}</span>
              <em>{status}</em>
            </div>
          </div>
          <div className={`${gaya.muka} ${gaya.belakang}`} aria-hidden={!belakang}>
            <div className={gaya.lubang} />
            <h3>Cap tahap seleksi</h3>
            <ul className={gaya.cap}>
              {CAP.slice(0, tahap).map((t, n) => (
                <li key={t} className={n < cap ? gaya.ada : undefined}>
                  <i>{n < cap && <SealCheck aria-hidden="true" />}</i>
                  {t}
                  <span className="sr-only">{n < cap ? ", sudah dicap" : ", belum dicap"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className={gaya.jepit} aria-hidden="true" />
      </div>
      <button type="button" className={gaya.balik} onClick={() => kendali.current?.balik()}>
        <ArrowsClockwise aria-hidden="true" />
        {belakang ? "Lihat depan" : "Lihat cap tahap"}
      </button>
    </div>
  );
}
