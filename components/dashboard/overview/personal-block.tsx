"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle, ClockCountdown, FirstAidKit, PencilSimple, QrCode, UserCheck, UserCircle, X } from "@phosphor-icons/react";
import DashboardMetricStrip, { type MetricItem } from "@/components/dashboard/ui/dashboard-metric-strip";
import { ROLE_LABELS, ROLE_BADGE_STYLES, type UserRole } from "@/lib/types/auth";
import type { PengurusMember } from "@/lib/data/pengurus";
import type { AbsensiRecord } from "@/components/absensi/admin-qr-scanner";
import { hitungKehadiranSaya } from "@/lib/utils/dashboard-personal";
import SectionFrame from "./section-frame";
import EditProfilModal from "./edit-profil-modal";
import type { HasilProfilSaya } from "@/lib/supabase/profil-saya";

const PengurusQrCard = dynamic(() => import("@/components/absensi/pengurus-qr-card"), { ssr: false });

interface PersonalBlockProps {
  nama: string;
  email?: string | null;
  role: UserRole;
  pengurus: PengurusMember | null;
  absensiLogs: AbsensiRecord[];
  totalKegiatan: number;
  userId?: string;
  onProfilDiubah?: (hasil: HasilProfilSaya) => void;
}

export default function PersonalBlock({ nama, email, role, pengurus, absensiLogs, totalKegiatan, userId, onProfilDiubah }: PersonalBlockProps) {
  const [qrOpen, setQrOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const kehadiran = useMemo(
    () => (pengurus ? hitungKehadiranSaya(absensiLogs, pengurus.nim, totalKegiatan) : null),
    [pengurus, absensiLogs, totalKegiatan]
  );
  const riwayat = useMemo(
    () => (pengurus ? absensiLogs.filter((l) => l.nim === pengurus.nim).slice(0, 5) : []),
    [pengurus, absensiLogs]
  );

  useEffect(() => {
    if (!qrOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setQrOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [qrOpen]);

  const metrics: MetricItem[] = kehadiran
    ? [
        {
          order: "01.",
          label: "KEHADIRAN SAYA",
          value: kehadiran.persen === null ? "—" : `${kehadiran.persen}%`,
          sublabel: `dari ${totalKegiatan} kegiatan`,
          variant: "success",
          icon: <CheckCircle />,
        },
        { order: "02.", label: "HADIR", value: kehadiran.hadir, sublabel: "Kegiatan", variant: "info", icon: <UserCheck /> },
        { order: "03.", label: "TERLAMBAT", value: kehadiran.terlambat, sublabel: "Kegiatan", variant: "warning", icon: <ClockCountdown /> },
        { order: "04.", label: "IZIN / SAKIT", value: kehadiran.izin + kehadiran.sakit, sublabel: "Kegiatan", variant: "default", icon: <FirstAidKit /> },
      ]
    : [];

  return (
    <>
      {kehadiran && <DashboardMetricStrip columns={4} metrics={metrics} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 xl:gap-6">
        <div className={pengurus ? undefined : "lg:col-span-2"}>
          <SectionFrame title="Profil saya">
            <div className="flex gap-4 items-start">
              {pengurus?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pengurus.image} alt="" className="w-16 h-16 object-cover rounded-none border border-[#00296E]/15 dark:border-white/10 shrink-0" />
              ) : (
                <UserCircle className="w-16 h-16 text-[#00296E]/40 dark:text-white/30 shrink-0" />
              )}
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-extrabold text-base text-[#00296E] dark:text-white font-poppins truncate">{pengurus?.nama || nama}</p>
                {pengurus ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-mono">{pengurus.nim}</span> · {pengurus.jabatan} · {pengurus.divisi}
                  </p>
                ) : (
                  email && <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{email}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${ROLE_BADGE_STYLES[role]}`}>
                    {ROLE_LABELS[role]}
                  </span>
                  {pengurus && (
                    <button
                      type="button"
                      onClick={() => setQrOpen(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold border border-[#00296E]/25 dark:border-white/15 text-[#00296E] dark:text-[#38BDF8] hover:bg-[#00296E]/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Kartu QR saya
                    </button>
                  )}
                  {pengurus && userId && onProfilDiubah && (
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold border border-[#00296E]/25 dark:border-white/15 text-[#00296E] dark:text-[#38BDF8] hover:bg-[#00296E]/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <PencilSimple className="w-3.5 h-3.5" />
                      Edit profil
                    </button>
                  )}
                </div>
                {!pengurus && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 pt-1">
                    Akun belum tertaut ke data pengurus. Minta Super Admin menyamakan email di data pengurus.
                  </p>
                )}
              </div>
            </div>
          </SectionFrame>
        </div>

        {pengurus && (
          <div>
            <SectionFrame title="Riwayat presensi saya" count={riwayat.length}>
              {riwayat.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Belum ada catatan presensi.</p>
              ) : (
                <ul className="divide-y divide-[#00296E]/10 dark:divide-white/10">
                  {riwayat.map((l) => (
                    <li key={l.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                      <span className="truncate text-slate-800 dark:text-slate-200 font-medium">{l.kegiatan}</span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {l.status} · {l.waktu}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionFrame>
          </div>
        )}
      </div>

      {editOpen && pengurus && userId && onProfilDiubah && (
        <EditProfilModal
          userId={userId}
          namaAwal={pengurus.nama}
          fotoAwal={pengurus.image || undefined}
          onClose={() => setEditOpen(false)}
          onSaved={(hasil) => {
            onProfilDiubah(hasil);
            setEditOpen(false);
          }}
        />
      )}

      {qrOpen && pengurus && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setQrOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Kartu QR saya"
            className="relative w-full max-w-sm rounded-none overflow-hidden bg-white dark:bg-[#001438] p-4 sm:p-6 shadow-none border border-[#00296E]/20 dark:border-white/10 animate-in zoom-in-95 duration-200 text-slate-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="absolute top-4 right-4 z-20 p-2 rounded-none bg-black/40 hover:bg-black/60 text-white transition-colors cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
            <PengurusQrCard member={pengurus} onClose={() => setQrOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
