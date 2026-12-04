"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { jedaSurat, paskanTurus, persen, tentukanHasil, urutanSurat, type CalonHasil } from "@/lib/utils/reveal";
import { BUNYI } from "./bunyi";
import ProfilTerpilih from "./profil-terpilih";
import s from "./reveal.module.css";

interface PapanPlanoProps {
  judul: string;
  periode: string;
  calon: CalonHasil[];
  total: number;
  dpt: number;
}

/** 0 tersegel, 1 segel dibuka, 2 surat selesai dibaca, 3 hasil ditetapkan, 4 profil terpilih. */
type Babak = 0 | 1 | 2 | 3 | 4;

interface Keadaan {
  babak: Babak;
  hitung: Record<string, number>;
  dibaca: number;
  aktif: string | null;
  seru: number | null;
  remang: boolean;
  teks: [string, string] | null;
}

const AKSI = ["Buka segel kotak suara", "Mulai penghitungan", "Tetapkan hasil", "Tampilkan profil terpilih"];
const GARIS = ["M5 4V32", "M12 4V32", "M19 4V32", "M26 4V32", "M1 28L31 8"];
const BATAL = Symbol("batal");
const dua = (n: number) => String(n).padStart(2, "0");

/** Keadaan diam di akhir tiap babak; dipakai untuk mundur, ulang, dan gerak dikurangi. */
function diam(babak: Babak, calon: CalonHasil[], total: number): Keadaan {
  const selesai = babak >= 2;
  return {
    babak,
    hitung: Object.fromEntries(calon.map((c) => [c.id, selesai ? c.suara : 0])),
    dibaca: selesai ? total : 0,
    aktif: null,
    seru: null,
    remang: false,
    teks: null,
  };
}

function Turus({ jumlah }: { jumlah: number }) {
  return (
    <>
      {Array.from({ length: Math.ceil(jumlah / 5) }, (_, k) => (
        <svg key={k} viewBox="0 0 32 36">
          {GARIS.slice(0, Math.min(5, jumlah - k * 5)).map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      ))}
    </>
  );
}

function Foto({ calon }: { calon: CalonHasil }) {
  const [rusak, setRusak] = useState(false);
  return (
    <div className={s.foto}>
      {calon.foto && !rusak ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={calon.foto} alt="" width={64} height={62} onError={() => setRusak(true)} />
      ) : (
        dua(calon.no)
      )}
    </div>
  );
}

export default function PapanPlano({ judul, periode, calon, total, dpt }: PapanPlanoProps) {
  const [keadaan, setKeadaan] = useState<Keadaan>(() => diam(0, calon, total));
  const [sibuk, setSibuk] = useState(false);
  const [jeda, setJeda] = useState(false);
  const [suara, setSuara] = useState(false);
  const [polos, setPolos] = useState(false);
  const [turus, setTurus] = useState({ ukuran: 30, per: 1 });

  const token = useRef(0);
  const sibukRef = useRef(false);
  const jedaRef = useRef(false);
  const suaraRef = useRef(false);
  const akar = useRef<HTMLDivElement>(null);
  const panggung = useRef<HTMLDivElement>(null);
  const kendali = useRef<HTMLElement>(null);
  const lapisan = useRef<HTMLDivElement>(null);
  const kotak = useRef<HTMLDivElement>(null);
  const lajur = useRef<Record<string, HTMLDivElement | null>>({});

  const { babak } = keadaan;
  const hasil = tentukanHasil(calon);
  const satuPemenang = !hasil.seri && !hasil.kosong && !hasil.nihil;
  // seri dan kotak kosong tidak punya profil untuk ditampilkan
  const akhir: Babak = satuPemenang ? 4 : 3;

  /* ---------- skala panggung mengikuti proyektor (16:9 sampai 4:3) ---------- */
  const skala = useCallback(() => {
    const el = panggung.current;
    if (!el) return;
    const bawah = kendali.current ? kendali.current.offsetHeight + 16 : 0;
    const ruang = window.innerHeight - bawah;
    const tinggi = Math.min(1200, Math.max(900, (1600 * ruang) / window.innerWidth));
    const k = Math.min(window.innerWidth / 1600, ruang / tinggi);
    el.style.height = `${tinggi}px`;
    el.style.top = `${ruang / 2}px`;
    el.style.transform = `translate(-50%, -50%) scale(${k})`;
  }, []);

  useLayoutEffect(() => {
    skala();
    window.addEventListener("resize", skala);
    return () => window.removeEventListener("resize", skala);
  }, [skala, polos]);

  useLayoutEffect(() => {
    const el = lajur.current[calon[0]?.id];
    if (el) setTurus(paskanTurus(hasil.maks, el.clientWidth, el.clientHeight - 8));
  }, [calon, hasil.maks]);

  /* ---------- gerak ---------- */
  const hentikan = useCallback(() => {
    token.current++;
    sibukRef.current = false;
    setSibuk(false);
    jedaRef.current = false;
    setJeda(false);
    lapisan.current?.replaceChildren();
    akar.current?.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  }, []);

  useEffect(() => () => void token.current++, []);

  const tunggu = async (ms: number, t: number) => {
    let sisa = ms;
    let lalu = performance.now();
    while (sisa > 0) {
      await new Promise((r) => setTimeout(r, Math.min(sisa, 30)));
      if (t !== token.current) throw BATAL;
      const kini = performance.now();
      if (!jedaRef.current) sisa -= kini - lalu;
      lalu = kini;
    }
  };

  const bunyi = (nama: keyof typeof BUNYI) => {
    if (suaraRef.current) BUNYI[nama]();
  };

  const terbangkan = (c: CalonHasil, lama: number) => {
    const asal = kotak.current?.getBoundingClientRect();
    const tuju = lajur.current[c.id]?.getBoundingClientRect();
    const lebar = panggung.current?.getBoundingClientRect().width;
    if (!asal || !tuju || !lebar || !lapisan.current) return;
    const k = lebar / 1600;
    const el = document.createElement("div");
    el.className = s.surat;
    el.textContent = dua(c.no);
    Object.assign(el.style, {
      width: `${54 * k}px`,
      height: `${70 * k}px`,
      fontSize: `${28 * k}px`,
      left: `${asal.left + asal.width / 2 - 27 * k}px`,
      top: `${asal.top - 40 * k}px`,
    });
    lapisan.current.append(el);
    const dx = tuju.left - asal.left - asal.width / 2;
    const dy = tuju.top - asal.top;
    el.animate(
      [
        { transform: "translate(0,0) rotate(0) scale(1)" },
        { transform: `translate(${dx / 2}px,${-120 * k}px) rotate(-14deg) scale(1.5)`, offset: 0.45 },
        { transform: `translate(${dx}px,${dy}px) rotate(6deg) scale(.4)`, opacity: 0.2 },
      ],
      { duration: lama, easing: "ease-in", fill: "forwards" }
    ).onfinish = () => el.remove();
  };

  const hujanKertas = () => {
    const warna = ["#fdfaf0", "#38bdf8", "#ffc53d"];
    for (let i = 0; i < 90; i++) {
      const el = document.createElement("i");
      el.className = s.serpih;
      el.style.left = `${Math.random() * 100}vw`;
      el.style.background = warna[i % 3];
      lapisan.current?.append(el);
      el.animate(
        [
          { transform: "translateY(0) rotate(0)" },
          { transform: `translate(${Math.random() * 160 - 80}px,${window.innerHeight + 60}px) rotate(${Math.random() * 900}deg)` },
        ],
        { duration: 2200 + Math.random() * 1600, delay: Math.random() * 700, easing: "cubic-bezier(.3,.4,.6,1)", fill: "forwards" }
      ).onfinish = () => el.remove();
    }
  };

  const hentak = () =>
    panggung.current
      ?.querySelector(`.${s.isi}`)
      ?.animate([{ transform: "translateY(14px)" }, { transform: "translateY(-8px)" }, { transform: "none" }], { duration: 260 });

  const hitungSurat = async (t: number) => {
    const antre = urutanSurat(calon);
    const per = Object.fromEntries(calon.map((c) => [c.id, c]));
    const hitung: Record<string, number> = Object.fromEntries(calon.map((c) => [c.id, 0]));
    let teks: [string, string] = ["Penghitungan berlangsung", "Urutan surat diacak untuk animasi, jumlahnya sesuai hasil"];
    let remang = false;
    setKeadaan((k) => ({ ...k, babak: 2, teks }));
    for (let n = 0; n < antre.length; n++) {
      const c = per[antre[n]];
      const sisa = antre.length - n;
      const { ms, lambat } = jedaSurat(n, sisa, total);
      if (sisa === 6 && antre.length > 6) {
        teks = ["Enam surat terakhir", "Semua mata ke papan"];
        remang = true;
        setKeadaan((k) => ({ ...k, teks, remang, seru: null }));
        await tunggu(900, t);
      }
      setKeadaan((k) => ({ ...k, seru: lambat ? c.no : null }));
      if (lambat || n % 3 === 0) terbangkan(c, Math.max(ms, 260));
      bunyi(sisa <= 6 ? "degup" : "tik");
      await tunggu(ms, t);
      hitung[c.id]++;
      setKeadaan((k) => ({ ...k, hitung: { ...hitung }, dibaca: n + 1, aktif: c.id }));
    }
    setKeadaan({ ...diam(2, calon, total), teks: null });
  };

  const maju = async () => {
    if (sibukRef.current || babak >= akhir) return;
    const tuju = (babak + 1) as Babak;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setKeadaan(diam(tuju, calon, total));
      return;
    }
    hentikan();
    const t = token.current;
    sibukRef.current = true;
    setSibuk(true);
    try {
      if (tuju === 1) {
        setKeadaan(diam(1, calon, total));
        bunyi("dentum");
        await tunggu(700, t);
      } else if (tuju === 2) {
        await hitungSurat(t);
      } else if (tuju === 4) {
        setKeadaan(diam(4, calon, total));
      } else {
        setKeadaan(diam(3, calon, total));
        if (satuPemenang) {
          bunyi("dentum");
          hentak();
          bunyi("fanfare");
          hujanKertas();
          await tunggu(2600, t);
          setKeadaan(diam(4, calon, total));
        }
      }
    } catch (e) {
      if (e !== BATAL) throw e;
    } finally {
      if (t === token.current) {
        sibukRef.current = false;
        setSibuk(false);
      }
    }
  };

  const mundur = () => {
    if (babak === 0) return;
    hentikan();
    setKeadaan(diam((babak - 1) as Babak, calon, total));
  };
  const ulang = () => {
    hentikan();
    setKeadaan(diam(0, calon, total));
  };
  const gantiJeda = () => {
    jedaRef.current = !jedaRef.current;
    setJeda(jedaRef.current);
    akar.current?.getAnimations({ subtree: true }).forEach((a) => {
      if (jedaRef.current) a.pause();
      else if (a.playState === "paused") a.play();
    });
  };
  const gantiSuara = () => {
    suaraRef.current = !suaraRef.current;
    setSuara(suaraRef.current);
    bunyi("tik");
  };
  const layarPenuh = () =>
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});

  /** Visi atau misi yang sangat panjang digulir panitia dengan panah atas / bawah. */
  const gulir = (arah: number) =>
    panggung.current?.querySelectorAll("[data-gulir]").forEach((el) => el.scrollBy({ top: arah * 80 }));

  /* ---------- papan tik: Spasi / panah (juga presenter Page Up / Down) ---------- */
  const aksiTombol = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    aksiTombol.current = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if ((e.key === " " || e.key === "Enter") && e.target instanceof HTMLButtonElement) return;
      const aksi: Record<string, () => unknown> = {
        " ": maju,
        enter: maju,
        arrowright: maju,
        pagedown: maju,
        arrowleft: mundur,
        pageup: mundur,
        arrowdown: () => gulir(1),
        arrowup: () => gulir(-1),
        r: ulang,
        p: gantiJeda,
        s: gantiSuara,
        f: layarPenuh,
        h: () => setPolos((v) => !v),
      };
      const jalankan = aksi[e.key.toLowerCase()];
      if (jalankan) {
        e.preventDefault();
        void jalankan();
      }
    };
  });
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => aksiTombol.current(e);
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  /* ---------- teks pengumuman ---------- */
  let umum: [string, string] = [
    ["Kotak suara masih tersegel", `${total} surat suara menunggu dibacakan${turus.per > 1 ? ` · 1 coretan = ${turus.per} suara` : ""}`],
    ["Segel dibuka", "Penghitungan siap dimulai"],
    ["Seluruh surat suara selesai dibaca", "Menunggu penetapan"],
  ][Math.min(babak, 2)] as [string, string];
  if (babak === 3) {
    if (hasil.seri)
      umum = ["Hasil seri", `${hasil.juara.map((c) => c.nama).join(" dan ")} sama-sama ${hasil.maks} suara. Menunggu keputusan KPU HIMASI.`];
    else if (hasil.kosong) umum = ["Kotak Kosong unggul", `${hasil.maks} suara. Belum ada ketua terpilih.`];
    else umum = [hasil.juara[0].nama, `Ketua HIMASI terpilih dengan ${hasil.maks} suara (${persen(hasil.maks, total)})`];
  }
  if (keadaan.teks) umum = keadaan.teks;

  return (
    <div ref={akar} className={`${s.layar} ${polos ? s.polos : ""}`}>
      <div ref={panggung} className={s.panggung}>
        <header className={s.atas}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-himasi.png" alt="Logo HIMASI" width={76} height={76} />
          <div>
            <h1>{judul}</h1>
            <p>
              Periode {periode} · {total} dari {dpt} pemilih menggunakan hak suara
            </p>
          </div>
        </header>

        {babak === 4 && satuPemenang ? (
          <ProfilTerpilih calon={hasil.juara[0]} total={total} />
        ) : (
          <>
        <div className={`${s.isi} ${keadaan.remang ? s.remang : ""}`}>
          <div className={s.plano} style={{ "--t": `${turus.ukuran}px` } as React.CSSProperties}>
            {calon.map((c) => {
              const n = keadaan.hitung[c.id] ?? 0;
              const juara = babak === 3 && hasil.juara.some((j) => j.id === c.id);
              const kelas = [
                s.baris,
                keadaan.aktif === c.id ? s.kena : "",
                babak === 3 && !juara ? s.kalah : "",
                juara && satuPemenang ? s.juara : "",
              ].join(" ");
              return (
                <div key={c.id} className={kelas} role="group" aria-label={`Nomor ${dua(c.no)}, ${c.nama}, ${n} suara`}>
                  <div className={s.no}>{dua(c.no)}</div>
                  <Foto calon={c} />
                  <div className={s.nama}>{c.nama}</div>
                  <div className={s.turus} aria-hidden="true" ref={(el) => void (lajur.current[c.id] = el)}>
                    <Turus jumlah={Math.floor(n / turus.per)} />
                  </div>
                  <div className={s.total}>
                    {babak === 3 && <small>{persen(c.suara, total)}</small>}
                    <span>{n}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className={s.meja}>
            <div className={s.hitung}>
              Surat suara dibaca
              <b>
                {keadaan.dibaca} / {total}
              </b>
            </div>
            <div ref={kotak} className={`${s.kotak} ${babak > 0 ? s.terbuka : ""}`}>
              <div className={`${s.segel} ${s.segelKiri}`}>SEGEL KPU</div>
              <div className={`${s.segel} ${s.segelKanan}`}>HIMASI</div>
              KOTAK SUARA
            </div>
            <div className={s.hitung}>
              {keadaan.seru !== null && (
                <>
                  Sah!<b>Nomor {dua(keadaan.seru)}</b>
                </>
              )}
            </div>
          </div>
        </div>

        <footer>
          <div className={`${s.umum} ${babak === 3 && satuPemenang ? s.menang : ""}`} role="status" aria-live="polite">
            <strong>{umum[0]}</strong>
            <span>{umum[1]}</span>
          </div>
        </footer>
          </>
        )}
      </div>

      <div ref={lapisan} aria-hidden="true" />

      {!polos && (
        <nav
          ref={kendali}
          className={s.kendali}
          aria-label="Kendali panitia"
          // fokus tidak boleh tertinggal di tombol setelah diklik mouse, agar Spasi tetap memajukan
          onClick={(e) => e.detail > 0 && (e.target as HTMLElement).closest("button")?.blur()}
        >
          <button type="button" onClick={mundur} disabled={babak === 0}>Mundur (←)</button>
          <button type="button" onClick={() => void maju()} disabled={sibuk || babak >= akhir}>
            {babak >= akhir ? "Selesai" : `${AKSI[babak]} (Spasi)`}
          </button>
          <button type="button" onClick={ulang}>Ulang (R)</button>
          <button type="button" onClick={gantiJeda} aria-pressed={jeda}>Jeda (P)</button>
          <button type="button" onClick={gantiSuara} aria-pressed={suara}>Suara (S)</button>
          <button type="button" onClick={layarPenuh}>Layar penuh (F)</button>
          <button type="button" onClick={() => setPolos(true)}>Sembunyikan (H)</button>
        </nav>
      )}
    </div>
  );
}
