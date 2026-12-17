"use client";

import { useMemo, useState } from "react";
import { CalendarBlank, CheckCircle, MagnifyingGlass, Plus, Scan, Trash } from "@phosphor-icons/react";
import type { DashboardTabKey } from "@/lib/types/auth";
import type { KegiatanItem } from "@/components/absensi/rekap-absensi-view";
import type { AbsensiRecord } from "@/components/absensi/admin-qr-scanner";
import { hitungRasioKabinet } from "@/lib/utils/dashboard-personal";
import { DataCard, DataCardList } from "@/components/dashboard/ui/data-card";

interface PresensiSectionProps {
  kegiatanList: KegiatanItem[];
  absensiLogs: AbsensiRecord[];
  jumlahPengurus: number;
  activeKegiatan: KegiatanItem | null;
  setActiveKegiatan: (k: KegiatanItem) => void;
  onNavigateTab: (tab: DashboardTabKey) => void;
  onOpenTambahKegiatan: () => void;
  onRequestDeleteKegiatan: (k: KegiatanItem) => void;
  formatTanggalIndo: (dateStr: string) => string;
}

export default function PresensiSection({
  kegiatanList,
  absensiLogs,
  jumlahPengurus,
  activeKegiatan,
  setActiveKegiatan,
  onNavigateTab,
  onOpenTambahKegiatan,
  onRequestDeleteKegiatan,
  formatTanggalIndo,
}: PresensiSectionProps) {
  const [searchKegiatan, setSearchKegiatan] = useState("");

  const filteredKegiatan = useMemo(() => {
    if (!searchKegiatan.trim()) return kegiatanList;
    const q = searchKegiatan.toLowerCase();
    return kegiatanList.filter(
      (k) => k.nama.toLowerCase().includes(q) || k.tanggal.toLowerCase().includes(q) || k.jam.toLowerCase().includes(q)
    );
  }, [kegiatanList, searchKegiatan]);

  const rasioKabinet = useMemo(
    () => hitungRasioKabinet(absensiLogs, jumlahPengurus, kegiatanList.length),
    [absensiLogs, jumlahPengurus, kegiatanList.length]
  );

  return (
    <div className="bg-white dark:bg-[#001438] border border-[#00296E]/20 dark:border-white/10 overflow-hidden shadow-none">
      <div className="p-4 sm:p-5 border-b border-[#00296E]/15 dark:border-white/10 bg-[#FAFBFC] dark:bg-[#001233] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 max-lg:grid max-lg:grid-cols-[2.5rem_minmax(0,1fr)] max-lg:gap-y-1">
          <div className="w-8 h-8 max-lg:w-10 max-lg:h-10 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
            <CalendarBlank className="w-4 h-4 text-[#00296E] dark:text-[#38BDF8]" />
          </div>
          <div className="max-lg:contents">
            <h3 className="font-semibold text-sm text-[#00296E] dark:text-white uppercase tracking-wider font-poppins max-lg:col-start-2">
              Daftar Agenda Kegiatan Presensi <span className="font-mono text-xs text-slate-400">({kegiatanList.length})</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-lg:col-span-2">
              Kelola sesi kegiatan acara, status kehadiran, scan QR, dan cetak lembar rekap presensi.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-lg:col-span-2">
              Rasio presensi kabinet:{" "}
              <span className="font-mono font-bold text-[#00296E] dark:text-[#38BDF8]">
                {rasioKabinet === null ? "—" : `${rasioKabinet}%`}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0 max-lg:grid max-lg:grid-cols-3 max-lg:items-stretch max-lg:w-full">
          <div className="relative max-lg:col-span-3">
            <input
              type="text"
              placeholder="Cari kegiatan..."
              value={searchKegiatan}
              onChange={(e) => setSearchKegiatan(e.target.value)}
              className="w-40 sm:w-56 max-lg:w-full max-lg:min-h-10 pl-8 pr-3 py-1.5 text-xs rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
            />
            <MagnifyingGlass className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <button
            type="button"
            onClick={onOpenTambahKegiatan}
            className="max-lg:min-h-10 max-lg:justify-center max-lg:px-1.5 max-lg:text-[11px] max-lg:whitespace-nowrap px-3.5 py-1.5 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold tracking-wider uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-sky-300" />
            <span>Tambah</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("absensi")}
            className="max-lg:min-h-10 max-lg:justify-center max-lg:px-1.5 max-lg:text-[11px] max-lg:whitespace-nowrap px-3.5 py-1.5 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold tracking-wider uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Scan className="w-3.5 h-3.5" />
            <span>Scan QR</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("rekap-absensi")}
            className="max-lg:min-h-10 max-lg:justify-center max-lg:px-1.5 max-lg:text-[11px] max-lg:whitespace-nowrap px-3.5 py-1.5 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer"
          >
            Rekap PDF
          </button>
        </div>
      </div>

      {/* TABEL FORMAT DESKTOP */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#FAFBFC] dark:bg-[#00102B] border-b border-[#00296E]/15 dark:border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#00296E] dark:text-slate-300">
              <th className="py-3 px-4 w-12 text-center">No</th>
              <th className="py-3 px-4 min-w-[200px]">Nama Agenda Kegiatan</th>
              <th className="py-3 px-4 min-w-[150px]">Tanggal Pelaksanaan</th>
              <th className="py-3 px-4 min-w-[110px]">Waktu / Jam</th>
              <th className="py-3 px-4 text-center min-w-[140px]">Presensi Terdata</th>
              <th className="py-3 px-4 text-center min-w-[110px]">Status</th>
              <th className="py-3 px-4 text-right min-w-[160px]">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/10 text-xs">
            {filteredKegiatan.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400 dark:text-slate-500">
                  <CalendarBlank className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-1.5" />
                  <p className="font-semibold text-slate-600 dark:text-slate-300">Belum ada agenda kegiatan yang cocok.</p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Klik &quot;+ Tambah&quot; di atas untuk membuat agenda kegiatan baru.</p>
                </td>
              </tr>
            ) : (
              filteredKegiatan.map((k, index) => {
                const isActive = activeKegiatan?.id === k.id;
                const logCount = absensiLogs.filter(
                  (l) => l.kegiatan.trim().toLowerCase() === k.nama.trim().toLowerCase()
                ).length;

                return (
                  <tr
                    key={k.id}
                    className={`transition-colors hover:bg-[#00296E]/[0.02] dark:hover:bg-white/[0.03] ${
                      isActive ? "bg-[#00296E]/5 dark:bg-white/5" : ""
                    }`}
                  >
                    <td className="py-3 px-4 text-center font-mono text-slate-400 dark:text-slate-500 font-medium">
                      {index + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-none border border-[#00296E]/10 dark:border-white/10 bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                          <CalendarBlank className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-semibold text-slate-900 dark:text-white">{k.nama}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                      {formatTanggalIndo(k.tanggal)}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                      {k.jam}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-none text-[11px] font-mono border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        {logCount} / {jumlahPengurus} Hadir
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2.5 py-1 rounded-none text-[10px] font-mono uppercase tracking-wider ${
                          isActive
                            ? "border border-[#00296E]/20 dark:border-sky-400/30 bg-[#00296E]/10 dark:bg-sky-500/10 text-[#00296E] dark:text-[#38BDF8] font-bold"
                            : "border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {isActive ? "Sedang Dipindai" : "Tersimpan"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveKegiatan(k);
                            onNavigateTab("rekap-absensi");
                          }}
                          className="px-2.5 py-1 rounded-none bg-[#00296E] text-white hover:bg-[#001f54] text-[11px] font-semibold uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer"
                          title="Buka Rekap PDF untuk kegiatan ini"
                        >
                          <span>Buka Rekap</span>
                        </button>

                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveKegiatan(k);
                              onNavigateTab("absensi");
                            }}
                            className="px-2.5 py-1 rounded-none border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                            title="Pindai QR untuk kegiatan ini"
                          >
                            Scan QR
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onRequestDeleteKegiatan(k)}
                          className="p-1.5 rounded-none text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title={`Hapus agenda "${k.nama}"`}
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* KARTU MOBILE */}
      <DataCardList
        isEmpty={filteredKegiatan.length === 0}
        empty={<div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">Belum ada kegiatan ditemukan.</div>}
      >
        {filteredKegiatan.map((k, index) => {
          const isActive = activeKegiatan?.id === k.id;
          const logCount = absensiLogs.filter(
            (l) => l.kegiatan.trim().toLowerCase() === k.nama.trim().toLowerCase()
          ).length;

          return (
            <div key={k.id} className={isActive ? "bg-[#00296E]/5 dark:bg-white/5" : undefined}>
              <DataCard
                title={k.nama}
                badges={
                  <span
                    className={`px-2 py-0.5 rounded-none text-[9px] font-mono uppercase tracking-wider ${
                      isActive
                        ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                        : "bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {isActive ? "Sedang Dipindai" : "Tersimpan"}
                  </span>
                }
                meta={[
                  { label: "No", value: index + 1 },
                  { label: "Tanggal", value: formatTanggalIndo(k.tanggal) },
                  { label: "Jam", value: k.jam },
                  {
                    label: "Presensi",
                    value: (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {logCount} / {jumlahPengurus} Hadir
                      </span>
                    ),
                  },
                ]}
                actions={
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveKegiatan(k);
                        onNavigateTab("rekap-absensi");
                      }}
                      className="px-2.5 py-1.5 rounded-none bg-[#00296E] text-white text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      Buka Rekap
                    </button>
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveKegiatan(k);
                          onNavigateTab("absensi");
                        }}
                        className="px-2.5 py-1.5 rounded-none border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
                      >
                        Scan QR
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRequestDeleteKegiatan(k)}
                      className="min-w-10 justify-center p-1.5 rounded-none text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title={`Hapus agenda "${k.nama}"`}
                      aria-label={`Hapus agenda "${k.nama}"`}
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  </>
                }
              />
            </div>
          );
        })}
      </DataCardList>
    </div>
  );
}
