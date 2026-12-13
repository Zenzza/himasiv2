"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import ScrollReveal from "@/components/scroll-reveal";
import {
  ArrowRight,
  ArrowSquareOut,
  CheckCircle,
  Spinner,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import { formatTanggalTerbit, hasilDariRespons } from "@/lib/utils/cek-sertifikat";
import type { HasilCek, SertifikatPublik } from "@/lib/types/sertifikat";

const EMAIL = "himasi@atmaluhur.ac.id";

// muncul halus sekali saat hasil keluar; diam bila pengguna meminta gerak dikurangi
const MUNCUL = "motion-safe:transition motion-safe:duration-500 motion-safe:ease-out motion-safe:starting:opacity-0 motion-safe:starting:translate-y-3";

const CARA = {
  nomor: {
    tab: "Nomor",
    label: "Nomor Sertifikat",
    bantuan: "Huruf besar atau kecil tidak berpengaruh.",
    maks: 100,
    kapital: "characters",
    tidakAda: "Periksa kembali nomornya.",
  },
  nama: {
    tab: "Nama",
    label: "Nama Lengkap",
    bantuan: "Tulis nama lengkap persis seperti tercetak di sertifikat.",
    maks: 150,
    kapital: "words",
    tidakAda: "Periksa ejaan nama lengkapnya.",
  },
} as const;

const PESAN = {
  tidak_ditemukan: {
    judul: "Sertifikat tidak ditemukan.",
    isi: "",
    bantuan: true,
    kelas: "bg-rose-50 border-rose-200 text-rose-900",
    Ikon: XCircle,
  },
  gagal: {
    judul: "Belum bisa memeriksa saat ini.",
    isi: "Coba lagi.",
    bantuan: false,
    kelas: "bg-amber-50 border-amber-200 text-amber-900",
    Ikon: WarningCircle,
  },
  dibatasi: {
    judul: "Terlalu banyak percobaan.",
    isi: "Coba lagi beberapa menit lagi.",
    bantuan: false,
    kelas: "bg-amber-50 border-amber-200 text-amber-900",
    Ikon: WarningCircle,
  },
};

function HasilValid({ data }: { data: SertifikatPublik }) {
  const baris = [
    ["Nomor", data.nomor],
    ["Tanggal dikeluarkan", formatTanggalTerbit(data.tanggal_terbit)],
    ["Keterangan", data.keterangan],
  ].filter(([, nilai]) => nilai);

  return (
    <article className={`rounded-[28px] overflow-hidden bg-white border border-slate-200/90 shadow-[0_20px_50px_rgba(0,41,110,0.12)] ${MUNCUL}`}>
      <header className="flex items-center gap-4 px-5 sm:px-8 py-5 bg-gradient-to-br from-[#00296E] via-[#002257] to-[#00173d] text-white">
        <CheckCircle className="w-10 h-10 shrink-0 text-emerald-300" weight="fill" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg sm:text-xl font-bold">Sertifikat Valid</h2>
          <p className="text-xs sm:text-sm text-sky-100">Tercatat di data resmi HIMASI ISB Atma Luhur.</p>
        </div>
        <Image src="/logo-himasi.png" alt="" width={48} height={48} className="hidden sm:block w-12 h-12 object-contain" />
      </header>

      <div className={data.gambarUrl ? "grid lg:grid-cols-5" : ""}>
        {data.gambarUrl && (
          <figure className="lg:col-span-3 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 sm:p-6 flex flex-col justify-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- gambar ditampilkan utuh apa adanya */}
            <img
              src={data.gambarUrl}
              alt={`Sertifikat ${data.nomor}`}
              className="w-full h-auto rounded-lg shadow-md bg-white"
            />
            <a
              href={data.gambarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="self-center inline-flex items-center gap-1.5 min-h-11 text-sm font-semibold text-[#00296E] hover:underline underline-offset-4"
            >
              Lihat ukuran penuh
              <ArrowSquareOut className="w-4 h-4" aria-hidden="true" />
            </a>
          </figure>
        )}

        <div className={`p-5 sm:p-8 space-y-5 ${data.gambarUrl ? "lg:col-span-2" : ""}`}>
          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-black text-[#00296E] leading-tight break-words">{data.nama}</p>
            <p className="text-base sm:text-lg font-semibold text-[#00699E] break-words">{data.prestasi}</p>
          </div>

          <dl className="space-y-4 border-t border-slate-100 pt-5">
            {baris.map(([label, nilai]) => (
              <div key={label}>
                <dt className="text-xs font-semibold text-slate-500">{label}</dt>
                <dd className="text-sm sm:text-base text-slate-900 tabular-nums break-words whitespace-pre-line">{nilai}</dd>
              </div>
            ))}
          </dl>

          {!data.gambarUrl && (
            <p className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-600">
              Gambar sertifikat belum tersedia.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

// bagian sketsa yang harus disalin pengunjung
const TANDA = "rounded-md px-2.5 py-1 text-[11px] font-semibold text-[#00296E] bg-sky-100 ring-2 ring-[#0094E0]";

/** Sketsa sertifikat, bukan salinan sertifikat asli: hanya menunjukkan baris yang dicari. */
function PanduanNomor({ cara }: { cara: keyof typeof CARA }) {
  const garis = (lebar: string) => <span className={`block h-1.5 rounded-full bg-slate-200 ${lebar}`} />;

  return (
    <aside className="rounded-[28px] bg-gradient-to-br from-[#00296E] via-[#002257] to-[#00173d] text-white p-6 sm:p-7 flex flex-col gap-4">
      <div className="space-y-2">
        <h2 className="text-lg font-bold">{cara === "nomor" ? "Di mana nomornya?" : "Cari pakai nama"}</h2>
        {cara === "nomor" ? (
          <p className="text-sm leading-relaxed text-sky-100">
            Cari tulisan <strong className="font-semibold text-white">Nomor</strong> pada sertifikat, lalu ketik persis
            seperti tercetak, termasuk garis miring.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-sky-100">
            Tulis <strong className="font-semibold text-white">nama lengkap</strong> persis seperti tercetak, termasuk
            gelar bila ada.
          </p>
        )}
      </div>

      <div
        role="img"
        aria-label={`Sketsa sertifikat dengan baris ${cara === "nomor" ? "nomor" : "nama penerima"} yang ditandai`}
        className="w-full max-w-xs mx-auto aspect-[4/3] lg:aspect-auto lg:flex-1 flex flex-col bg-white rounded-lg p-2.5 shadow-2xl"
      >
        <div className="flex-1 border-2 border-[#00296E]/25 rounded flex flex-col items-center justify-center gap-1.5 px-4 py-2">
          <Image src="/logo-himasi.png" alt="" width={28} height={28} className="w-7 h-7 object-contain" />
          <span className="text-sm font-black tracking-[0.2em] text-[#00296E]">SERTIFIKAT</span>
          {cara === "nomor" ? (
            <>
              <span className={TANDA}>Nomor: ..........</span>
              {garis("w-2/3 mt-1")}
              {garis("w-1/2")}
            </>
          ) : (
            <>
              <span className="text-[10px] text-slate-500">Diberikan kepada</span>
              <span className={`${TANDA} px-5 text-xs`}>Nama Lengkap</span>
              {garis("w-1/2 mt-1")}
            </>
          )}
          <div className="w-full flex justify-between pt-2">
            {garis("w-1/4")}
            {garis("w-1/4")}
          </div>
        </div>
      </div>
    </aside>
  );
}

export default function FormCekSertifikat() {
  const [cara, setCara] = useState<keyof typeof CARA>("nomor");
  const [kata, setKata] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [hasil, setHasil] = useState<HasilCek | null>(null);

  const areaHasil = useRef<HTMLDivElement>(null);

  // di ponsel hasil muncul di bawah layar; gulirkan supaya langsung terlihat
  useEffect(() => {
    if (!hasil) return;
    const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    areaHasil.current?.scrollIntoView({
      behavior: diam ? "auto" : "smooth",
      block: hasil.status === "ok" ? "start" : "nearest",
    });
  }, [hasil]);

  const periksa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kata.trim()) return;
    setMemuat(true);
    setHasil(null);
    try {
      const res = await fetch("/api/sertifikat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [cara]: kata.trim() }),
      });
      setHasil(hasilDariRespons(res.status, await res.json().catch(() => null)));
    } catch {
      setHasil({ status: "gagal" });
    } finally {
      setMemuat(false);
    }
  };

  const pesan = hasil && hasil.status !== "ok" ? PESAN[hasil.status] : null;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <ScrollReveal className="order-1 lg:col-span-7 grid" delay={100}>
        <form
          onSubmit={periksa}
          className="bg-white border border-slate-200/90 rounded-[28px] p-6 sm:p-8 shadow-[0_15px_40px_rgba(0,41,110,0.08)] flex flex-col justify-center gap-4"
        >
          <fieldset disabled={memuat} className="disabled:opacity-60">
            <legend className="sr-only">Cari berdasarkan</legend>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100">
              {(["nomor", "nama"] as const).map((pilihan) => (
                <label
                  key={pilihan}
                  className="min-h-11 flex items-center justify-center rounded-xl text-sm font-bold text-slate-600 cursor-pointer transition has-checked:bg-white has-checked:text-[#00296E] has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-[#0094E0]"
                >
                  <input
                    type="radio"
                    name="cara-cari"
                    checked={cara === pilihan}
                    onChange={() => {
                      setCara(pilihan);
                      setKata("");
                      setHasil(null);
                    }}
                    className="sr-only"
                  />
                  {CARA[pilihan].tab}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="kata-cari" className="block text-base font-bold text-[#00296E]">
              {CARA[cara].label}
            </label>
            <input
              id="kata-cari"
              type="text"
              value={kata}
              onChange={(e) => {
                setKata(e.target.value);
                setHasil(null);
              }}
              maxLength={CARA[cara].maks}
              disabled={memuat}
              autoComplete="off"
              autoCapitalize={CARA[cara].kapital}
              spellCheck={false}
              aria-describedby="kata-bantuan"
              className="w-full px-4 py-4 rounded-2xl bg-slate-50 border border-slate-300 text-slate-900 text-base sm:text-lg font-semibold tabular-nums caret-[#0094E0] focus:bg-white focus:outline-hidden focus:border-[#0094e0] focus:ring-4 focus:ring-[#0094e0]/20 transition disabled:opacity-50"
            />
            <p id="kata-bantuan" className="text-sm text-slate-600">
              {CARA[cara].bantuan}
            </p>
          </div>

          <button
            type="submit"
            disabled={memuat || !kata.trim()}
            className="group w-full min-h-14 px-6 rounded-2xl bg-[#00296E] hover:bg-[#001f54] active:scale-[0.99] text-white font-bold text-base shadow-md transition flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0094E0] disabled:opacity-60 disabled:cursor-not-allowed disabled:shadow-none disabled:active:scale-100"
          >
            {memuat ? (
              <>
                <Spinner className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                <span>Memeriksa...</span>
              </>
            ) : (
              <>
                <span>Periksa Sertifikat</span>
                <ArrowRight className="w-5 h-5 motion-safe:transition-transform group-enabled:group-hover:translate-x-1" weight="bold" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </ScrollReveal>

      {/* di ponsel hasil tepat di bawah formulir; di layar lebar turun ke baris sendiri */}
      <div ref={areaHasil} aria-live="polite" className="order-2 lg:order-3 lg:col-span-12 scroll-mt-24 empty:absolute">
        {hasil?.status === "ok" && (
          <div className="space-y-6">
            {hasil.daftar.length > 1 && (
              <p className="text-base font-bold text-[#00296E]">
                {hasil.daftar.length} sertifikat ditemukan.
                {hasil.daftar.length === 10 && " Hanya 10 terbaru yang ditampilkan."}
              </p>
            )}
            {hasil.daftar.map((data) => (
              <HasilValid key={data.nomor} data={data} />
            ))}
          </div>
        )}
        {pesan && (
          <div className={`p-5 rounded-2xl border flex items-start gap-3 ${pesan.kelas} ${MUNCUL}`}>
            <pesan.Ikon className="w-6 h-6 shrink-0" weight="fill" aria-hidden="true" />
            <div className="space-y-1 min-w-0">
              <p className="font-bold text-base">{pesan.judul}</p>
              <p className="text-sm">{hasil?.status === "tidak_ditemukan" ? CARA[cara].tidakAda : pesan.isi}</p>
              {pesan.bantuan && (
                <p className="text-sm">
                  Masih tidak ketemu? Tanyakan ke{" "}
                  <a href={`mailto:${EMAIL}`} className="inline-block font-semibold underline underline-offset-4">
                    {EMAIL}
                  </a>
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <ScrollReveal className="order-3 lg:order-2 lg:col-span-5 grid" delay={200}>
        <PanduanNomor cara={cara} />
      </ScrollReveal>
    </div>
  );
}
