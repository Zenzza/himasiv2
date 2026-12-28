"use client";

import { useRef, useState } from "react";
import { DataCard } from "@/components/dashboard/ui/data-card";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import { KELAS_BANTUAN, KELAS_INPUT, KELAS_KOTAK, KELAS_LABEL, KELAS_TOMBOL, KELAS_TOMBOL_UTAMA } from "@/components/dashboard/kas/gaya";
import { simpanPeriode } from "@/lib/supabase/oprec-panitia";
import { TAHAP_PERIODE, formatRentang, normalWa, periksaPeriode, perubahanPeriode } from "@/lib/utils/oprec";
import type { IsianPeriode, JadwalPeriode, PeriodeOprec } from "@/lib/types/oprec";
import { Kosong, Lencana } from "@/components/dashboard/oprec/bersama";

interface Aksi {
  onTersimpan: (pesan: string) => void;
  catat: (aksi: string, detail: string) => void;
}

/** Pasang dengan key per periode. `periode` null = periode baru. */
export function PeriodeModal({ periode, onTutup, onTersimpan, catat }: Aksi & { periode: PeriodeOprec | null; onTutup: () => void }) {
  const [tanggal, setTanggal] = useState(
    () => Object.fromEntries(TAHAP_PERIODE.flatMap((t) => [t.mulai, t.selesai]).map((k) => [k, periode?.[k] ?? ""])) as unknown as JadwalPeriode,
  );
  const [teks, setTeks] = useState({
    nama: periode?.nama ?? "",
    angkatan: periode?.angkatan.join(", ") ?? "",
    lama: String(periode?.lama_wawancara ?? 20),
    kontak: periode?.kontak_panitia ? `0${periode.kontak_panitia.slice(2)}` : "",
    info: periode?.info_diterima ?? "",
    tautan: periode?.tautan_grup ?? "",
  });
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const terkunci = useRef(false);

  const simpan = async () => {
    if (terkunci.current) return;
    const kontak = teks.kontak.trim();
    const isian: Omit<IsianPeriode, "aktif"> = {
      ...tanggal,
      nama: teks.nama.trim(),
      angkatan: teks.angkatan.split(/[\s,]+/).filter(Boolean).map(Number),
      lama_wawancara: Number(teks.lama),
      kontak_panitia: kontak ? (normalWa(kontak) ?? kontak) : null,
      info_diterima: teks.info.trim() || null,
      tautan_grup: teks.tautan.trim() || null,
    };
    const salah = periksaPeriode({ ...isian, aktif: false });
    setGalat(salah);
    if (salah) return;
    const beda = periode ? perubahanPeriode(periode, isian) : isian;
    if (!Object.keys(beda).length) return onTutup();
    terkunci.current = true;
    setMenyimpan(true);
    try {
      await simpanPeriode(periode?.id ?? null, beda);
      catat(`${periode ? "Mengubah" : "Membuat"} periode ${isian.nama}`, `Pendaftaran ${formatRentang(isian.buka, isian.tutup)}`);
      onTersimpan(periode ? `Periode ${isian.nama} tersimpan.` : `Periode ${isian.nama} dibuat. Aktifkan supaya tampil di web.`);
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      terkunci.current = false;
      setMenyimpan(false);
    }
  };

  const bidang = (kunci: keyof typeof teks, label: string, bantuan: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`periode-${kunci}`} className={KELAS_LABEL}>
        {label}
      </label>
      <input
        id={`periode-${kunci}`}
        value={teks[kunci]}
        onChange={(e) => setTeks({ ...teks, [kunci]: e.target.value })}
        aria-describedby={`periode-${kunci}-bantuan`}
        className={KELAS_INPUT}
        {...props}
      />
      <p id={`periode-${kunci}-bantuan`} className={KELAS_BANTUAN}>
        {bantuan}
      </p>
    </div>
  );

  return (
    <DashboardModal
      open
      onClose={onTutup}
      title={periode ? `Ubah Periode ${periode.nama}` : "Periode Baru"}
      size="3xl"
      busy={menyimpan}
      footer={
        <>
          {galat && (
            <p role="alert" className="w-full text-xs font-semibold text-rose-700 dark:text-rose-300">
              {galat}
            </p>
          )}
          <button type="button" onClick={onTutup} disabled={menyimpan} className={KELAS_TOMBOL}>
            Batal
          </button>
          <button type="submit" form="oprec-periode" disabled={menyimpan} className={KELAS_TOMBOL_UTAMA}>
            {menyimpan ? "Menyimpan..." : "Simpan"}
          </button>
        </>
      }
    >
      <form
        id="oprec-periode"
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          simpan();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {bidang("nama", "Nama periode", "Tampil di web, misalnya 2027.", { maxLength: 40 })}
          {bidang("angkatan", "Angkatan yang boleh mendaftar", "Pisahkan dengan koma, misalnya 2025, 2026.")}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {TAHAP_PERIODE.map((t) => (
            <fieldset key={t.label} className="grid grid-cols-2 gap-2">
              <legend className={KELAS_LABEL}>{t.label}</legend>
              {([t.mulai, t.selesai] as const).map((k, i) => (
                <input
                  key={k}
                  type="date"
                  aria-label={`${t.label}, ${i ? "selesai" : "mulai"}`}
                  value={tanggal[k]}
                  onChange={(e) => setTanggal({ ...tanggal, [k]: e.target.value })}
                  className={`${KELAS_INPUT} dark:[color-scheme:dark]`}
                />
              ))}
            </fieldset>
          ))}
        </div>
        <p className={KELAS_BANTUAN}>Pendaftaran terbuka sampai pukul 23.59 WIB di hari terakhirnya. Kalau diperpanjang setelah ada penilaian, pendaftar yang mengubah isiannya perlu dinilai lagi.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {bidang("lama", "Lama satu wawancara (menit)", "Dipakai untuk jam selesai dan tanda bentrok.", { type: "number", min: 5, max: 240 })}
          {bidang("kontak", "WhatsApp panitia", "Tampil untuk umum di halaman Open Recruitment. Boleh kosong.", { type: "tel" })}
        </div>
        <div>
          <label htmlFor="periode-info" className={KELAS_LABEL}>
            Info untuk yang diterima
          </label>
          <textarea
            id="periode-info"
            rows={3}
            maxLength={500}
            value={teks.info}
            onChange={(e) => setTeks({ ...teks, info: e.target.value })}
            aria-describedby="periode-info-bantuan"
            className={`${KELAS_INPUT} resize-y`}
          />
          <p id="periode-info-bantuan" className={KELAS_BANTUAN}>
            Misalnya waktu pertemuan pertama. Hanya terlihat yang diterima, setelah hasil akhir diumumkan.
          </p>
        </div>
        {bidang("tautan", "Tautan grup WhatsApp", "Diawali https://. Hanya terlihat yang diterima, setelah hasil akhir diumumkan.", { type: "url" })}
      </form>
    </DashboardModal>
  );
}

export default function PeriodeTab({ periode, onUbah, onTersimpan, catat }: Aksi & { periode: PeriodeOprec[]; onUbah: (p: PeriodeOprec) => void }) {
  const [diganti, setDiganti] = useState<PeriodeOprec | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const aktif = periode.find((p) => p.aktif);

  const ganti = async () => {
    if (!diganti) return;
    setMenyimpan(true);
    setGalat(null);
    try {
      await simpanPeriode(diganti.id, { aktif: !diganti.aktif });
      const aksi = diganti.aktif ? "Menonaktifkan" : "Mengaktifkan";
      catat(`${aksi} periode ${diganti.nama}`, `Pendaftaran ${formatRentang(diganti.buka, diganti.tutup)}`);
      setDiganti(null);
      onTersimpan(`Periode ${diganti.nama} ${diganti.aktif ? "tidak lagi tampil" : "sekarang tampil"} di halaman Open Recruitment.`);
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <div className={`${KELAS_KOTAK} divide-y divide-[#00296E]/10 dark:divide-white/5`}>
      {periode.length === 0 && <Kosong>Belum ada periode. Mulai dengan tombol Periode baru.</Kosong>}
      {periode.map((p) => (
        <DataCard
          key={p.id}
          title={`Periode ${p.nama}`}
          badges={p.aktif && <Lencana warna="hijau">Aktif</Lencana>}
          meta={[
            ...TAHAP_PERIODE.map((t) => ({ label: t.label, value: formatRentang(p[t.mulai], p[t.selesai]) })),
            { label: "Angkatan", value: p.angkatan.join(", ") },
          ]}
          actions={
            <>
              <button type="button" onClick={() => setDiganti(p)} className={KELAS_TOMBOL} aria-label={`${p.aktif ? "Nonaktifkan" : "Aktifkan"} periode ${p.nama}`}>
                {p.aktif ? "Nonaktifkan" : "Aktifkan"}
              </button>
              <button type="button" onClick={() => onUbah(p)} className={KELAS_TOMBOL} aria-label={`Ubah periode ${p.nama}`}>
                Ubah
              </button>
            </>
          }
        />
      ))}

      <DashboardModal
        open={!!diganti}
        onClose={() => {
          setDiganti(null);
          setGalat(null);
        }}
        title={diganti?.aktif ? "Nonaktifkan Periode" : "Aktifkan Periode"}
        variant="konfirmasi"
        busy={menyimpan}
        footer={
          <>
            {galat && (
              <p role="alert" className="w-full text-xs font-semibold text-rose-700 dark:text-rose-300">
                {galat}
              </p>
            )}
            <button type="button" onClick={() => setDiganti(null)} disabled={menyimpan} className={KELAS_TOMBOL}>
              Batal
            </button>
            <button type="button" onClick={ganti} disabled={menyimpan} className={KELAS_TOMBOL_UTAMA}>
              {diganti?.aktif ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </>
        }
      >
        <p className="text-xs text-slate-700 dark:text-slate-300">
          {diganti?.aktif
            ? `Jadwal periode ${diganti.nama} hilang dari halaman Open Recruitment, dan pendaftarnya tidak bisa melihat statusnya sampai diaktifkan lagi.`
            : `Jadwal periode ${diganti?.nama} tampil di halaman Open Recruitment.${
                aktif ? ` Periode ${aktif.nama} menjadi tidak aktif, dan pendaftarnya tidak bisa melihat statusnya lagi.` : ""
              }`}
        </p>
      </DashboardModal>
    </div>
  );
}
