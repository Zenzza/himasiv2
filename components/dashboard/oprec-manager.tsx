"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ClockCountdown, FileText, SealCheck, UsersThree, X } from "@phosphor-icons/react";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import DashboardMetricStrip from "@/components/dashboard/ui/dashboard-metric-strip";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import { KELAS_INPUT, KELAS_KOTAK, KELAS_TOMBOL, KELAS_TOMBOL_UTAMA } from "@/components/dashboard/kas/gaya";
import NilaiModal from "@/components/dashboard/oprec/nilai-modal";
import PendaftarTab from "@/components/dashboard/oprec/pendaftar-tab";
import PeriodeTab, { PeriodeModal } from "@/components/dashboard/oprec/periode-tab";
import WawancaraTab from "@/components/dashboard/oprec/wawancara-tab";
import { Kosong } from "@/components/dashboard/oprec/bersama";
import { recordAuditLog } from "@/lib/supabase/audit-log";
import { getPendaftar, getPeriodeOprec, umumkan } from "@/lib/supabase/oprec-panitia";
import { hariIniWIB } from "@/lib/utils/informasi";
import { bisaUmumkan, dariWIB, formatTanggal, ringkasHasil } from "@/lib/utils/oprec";
import type { PendaftarOprec, PeriodeOprec } from "@/lib/types/oprec";

type Tahap = "berkas" | "akhir";
const NAMA_TAHAP: Record<Tahap, string> = { berkas: "Hasil berkas", akhir: "Hasil akhir" };
const TAB = [
  { id: "pendaftar", label: "Pendaftar" },
  { id: "wawancara", label: "Wawancara" },
  { id: "periode", label: "Periode" },
] as const;

const pilihPeriode = (semua: PeriodeOprec[], id: string | null): PeriodeOprec | undefined =>
  semua.find((p) => p.id === id) ?? semua.find((p) => p.aktif) ?? semua[0];

export default function OprecManager({ currentUserName = "Pengurus HIMASI", currentUserRole = "pengurus" }: { currentUserName?: string; currentUserRole?: string }) {
  const [semuaPeriode, setSemuaPeriode] = useState<PeriodeOprec[]>([]);
  const [daftar, setDaftar] = useState<PendaftarOprec[]>([]);
  const [pilihan, setPilihan] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [galatMuat, setGalatMuat] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const [tab, setTab] = useState<(typeof TAB)[number]["id"]>("pendaftar");
  const [pesan, setPesan] = useState<{ jenis: "berhasil" | "galat"; teks: string } | null>(null);
  const [dibuka, setDibuka] = useState<PendaftarOprec | null>(null);
  const [formPeriode, setFormPeriode] = useState<PeriodeOprec | "baru" | null>(null);
  const [diumumkan, setDiumumkan] = useState<Tahap | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const terkunci = useRef(false);

  const hariIni = hariIniWIB();
  const periode = pilihPeriode(semuaPeriode, pilihan);

  useEffect(() => {
    let hidup = true;
    (async () => {
      const semua = await getPeriodeOprec();
      const p = pilihPeriode(semua, pilihan);
      const isi = p ? await getPendaftar(p.id) : [];
      if (!hidup) return;
      setSemuaPeriode(semua);
      setDaftar(isi);
      setGalatMuat(null);
    })()
      .catch((err: Error) => {
        if (hidup) setGalatMuat(err.message);
      })
      .finally(() => {
        if (hidup) setMemuat(false);
      });
    return () => {
      hidup = false;
    };
  }, [versi, pilihan]);

  const muatUlang = useCallback(() => {
    setMemuat(true);
    setVersi((v) => v + 1);
  }, []);

  const catat = (aksi: string, detail: string) => {
    recordAuditLog({ modul: "oprec", aksi, detail, pengurus_nama: currentUserName, pengurus_role: currentUserRole, status: "berhasil" }).catch((err) =>
      console.warn("[oprec] Gagal mencatat audit log:", err),
    );
  };

  const tersimpan = (teks: string) => {
    setPesan({ jenis: "berhasil", teks });
    setDibuka(null);
    setFormPeriode(null);
    muatUlang();
  };

  // Angka di konfirmasi harus yang terbaru: panitia lain bisa menilai pada saat yang sama
  const mintaUmumkan = async (tahap: Tahap) => {
    if (!periode || terkunci.current) return;
    terkunci.current = true;
    setSibuk(true);
    try {
      const baru = await getPendaftar(periode.id);
      setDaftar(baru);
      const alasan = bisaUmumkan(periode, baru, tahap, hariIni);
      if (alasan) setPesan({ jenis: "galat", teks: alasan });
      else setDiumumkan(tahap);
    } catch (err) {
      setPesan({ jenis: "galat", teks: (err as Error).message });
    } finally {
      terkunci.current = false;
      setSibuk(false);
    }
  };

  const kirimUmumkan = async () => {
    if (!periode || !diumumkan || terkunci.current) return;
    terkunci.current = true;
    setSibuk(true);
    try {
      const akun = await umumkan(periode.id, diumumkan);
      const { ya, tidak } = ringkasHasil(daftar, diumumkan);
      catat(`Mengumumkan ${NAMA_TAHAP[diumumkan].toLowerCase()} periode ${periode.nama}`, `${ya} ${diumumkan === "berkas" ? "lolos" : "diterima"}, ${tidak} tidak`);
      tersimpan(`${NAMA_TAHAP[diumumkan]} diumumkan.${diumumkan === "akhir" ? ` ${akun} akun baru siap diberi role di tab Pengguna.` : ""}`);
    } catch (err) {
      setPesan({ jenis: "galat", teks: (err as Error).message });
    } finally {
      setDiumumkan(null);
      terkunci.current = false;
      setSibuk(false);
    }
  };

  const berkas = ringkasHasil(daftar, "berkas");
  const akhir = ringkasHasil(daftar, "akhir");
  const ringkas = diumumkan && ringkasHasil(daftar, diumumkan);

  const barisUmumkan = (tahap: Tahap) => {
    if (!periode) return null;
    const pada = periode[`${tahap}_diumumkan_pada`];
    const alasan = bisaUmumkan(periode, daftar, tahap, hariIni);
    return (
      <div key={tahap} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="min-w-0 text-xs">
          <p className="font-semibold text-slate-800 dark:text-slate-200">{NAMA_TAHAP[tahap]}</p>
          <p className="text-slate-500 dark:text-slate-400">
            {pada ? `Diumumkan ${formatTanggal(dariWIB(pada).slice(0, 10))}.` : (alasan ?? "Siap diumumkan.")}
          </p>
        </div>
        {(!pada || tahap === "akhir") && (
          <button type="button" disabled={!!alasan || sibuk} onClick={() => mintaUmumkan(tahap)} className={pada ? KELAS_TOMBOL : KELAS_TOMBOL_UTAMA}>
            {pada ? "Umumkan lagi" : `Umumkan ${NAMA_TAHAP[tahap].toLowerCase()}`}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 antialiased">
      <DashboardPageHeader
        title="Open Recruitment"
        subtitle={periode ? `Periode ${periode.nama}${periode.aktif ? "" : " (tidak aktif)"}` : "Pendaftaran anggota baru"}
        onRefresh={muatUlang}
        refreshLoading={memuat}
        publicUrl="/oprec"
        primaryAction={{ label: "+ Periode baru", onClick: () => setFormPeriode("baru") }}
      />

      <DashboardMetricStrip
        metrics={[
          { order: "01", label: "Pendaftar", value: daftar.length, icon: <UsersThree className="w-5 h-5" />, loading: memuat },
          {
            order: "02",
            label: "Belum dinilai",
            value: periode?.berkas_diumumkan_pada ? akhir.belum : berkas.belum,
            sublabel: periode?.berkas_diumumkan_pada ? "Hasil akhir" : "Seleksi berkas",
            variant: "warning",
            icon: <ClockCountdown className="w-5 h-5" />,
            loading: memuat,
          },
          { order: "03", label: "Lolos berkas", value: berkas.ya, variant: "info", icon: <FileText className="w-5 h-5" />, loading: memuat },
          { order: "04", label: "Diterima", value: akhir.ya, variant: "success", icon: <SealCheck className="w-5 h-5" />, loading: memuat },
        ]}
      />

      {pesan && (
        <div
          role={pesan.jenis === "galat" ? "alert" : "status"}
          className={`p-3 border text-xs flex items-start gap-2 ${
            pesan.jenis === "galat"
              ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300"
              : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          <span className="flex-1 min-w-0 break-words">{pesan.teks}</span>
          <button type="button" onClick={() => setPesan(null)} aria-label="Tutup pesan" className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Bagian Open Recruitment" className="flex gap-1">
          {TAB.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 max-lg:min-h-10 text-xs font-semibold cursor-pointer border ${
                tab === t.id
                  ? "bg-[#00296E] dark:bg-[#38BDF8] border-transparent text-white dark:text-[#001740]"
                  : "bg-white dark:bg-[#001740] border-[#00296E]/15 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab !== "periode" && semuaPeriode.length > 1 && (
          <select
            aria-label="Periode yang ditampilkan"
            value={periode?.id}
            onChange={(e) => {
              setMemuat(true);
              setPilihan(e.target.value);
            }}
            className={`${KELAS_INPUT} w-auto!`}
          >
            {semuaPeriode.map((p) => (
              <option key={p.id} value={p.id}>
                Periode {p.nama}
                {p.aktif ? " (aktif)" : ""}
              </option>
            ))}
          </select>
        )}
      </div>

      {memuat || galatMuat ? (
        <div className={KELAS_KOTAK} role={galatMuat && !memuat ? "alert" : "status"}>
          <Kosong>{memuat ? "Memuat data..." : `${galatMuat} Bila modul ini baru dipasang, pastikan migration 20270105 sudah dijalankan.`}</Kosong>
        </div>
      ) : tab === "periode" ? (
        <PeriodeTab periode={semuaPeriode} onUbah={setFormPeriode} onTersimpan={tersimpan} catat={catat} />
      ) : !periode ? (
        <div className={KELAS_KOTAK}>
          <Kosong>Belum ada periode. Mulai dengan tombol Periode baru.</Kosong>
        </div>
      ) : (
        <>
          <div className={`${KELAS_KOTAK} divide-y sm:divide-y-0 sm:divide-x sm:grid sm:grid-cols-2 divide-[#00296E]/10 dark:divide-white/5`}>
            {(["berkas", "akhir"] as const).map(barisUmumkan)}
          </div>
          {tab === "pendaftar" ? (
            <PendaftarTab daftar={daftar} onBuka={setDibuka} />
          ) : (
            <WawancaraTab periode={periode} daftar={daftar} onBuka={setDibuka} />
          )}
        </>
      )}

      {dibuka && periode && (
        <NilaiModal
          key={dibuka.id}
          periode={periode}
          pendaftar={dibuka}
          daftar={daftar}
          hariIni={hariIni}
          onTutup={() => setDibuka(null)}
          onTersimpan={tersimpan}
          catat={catat}
        />
      )}
      {formPeriode && (
        <PeriodeModal
          key={formPeriode === "baru" ? "baru" : formPeriode.id}
          periode={formPeriode === "baru" ? null : formPeriode}
          onTutup={() => setFormPeriode(null)}
          onTersimpan={tersimpan}
          catat={catat}
        />
      )}
      <DashboardModal
        open={!!diumumkan}
        onClose={() => setDiumumkan(null)}
        title={diumumkan ? `Umumkan ${NAMA_TAHAP[diumumkan]}` : ""}
        variant="konfirmasi"
        busy={sibuk}
        footer={
          <>
            <button type="button" onClick={() => setDiumumkan(null)} disabled={sibuk} className={KELAS_TOMBOL}>
              Batal
            </button>
            <button type="button" onClick={kirimUmumkan} disabled={sibuk} className={KELAS_TOMBOL_UTAMA}>
              {sibuk ? "Mengumumkan..." : "Umumkan"}
            </button>
          </>
        }
      >
        {ringkas && (
          <p className="text-xs text-slate-700 dark:text-slate-300">
            {ringkas.ya} {diumumkan === "berkas" ? "lolos" : "diterima"}, {ringkas.tidak} tidak. Hasil langsung terlihat pendaftar dan tidak bisa ditarik kembali.
          </p>
        )}
      </DashboardModal>
    </div>
  );
}
