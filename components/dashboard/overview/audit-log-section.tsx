"use client";

import { Clock } from "@phosphor-icons/react";
import type { DashboardTabKey } from "@/lib/types/auth";
import type { AuditLogItem } from "@/lib/types/audit-log";
import { DataCard, DataCardList } from "@/components/dashboard/ui/data-card";

interface AuditLogSectionProps {
  overviewAuditLogs: AuditLogItem[];
  loadingOverviewAuditLogs: boolean;
  onNavigateTab: (tab: DashboardTabKey) => void;
}

function formatWaktu(createdAt: string) {
  try {
    const d = new Date(createdAt);
    return isNaN(d.getTime())
      ? createdAt
      : d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
  } catch {
    return createdAt;
  }
}

function StatusLog({ status }: { status: string }) {
  const warna =
    status === "berhasil"
      ? "text-emerald-600 dark:text-emerald-400"
      : status === "peringatan"
        ? "text-amber-600 dark:text-amber-400"
        : status === "gagal"
          ? "text-rose-600 dark:text-rose-400"
          : "text-slate-600 dark:text-slate-400";
  return <span className={`${warna} font-mono text-[11px] uppercase`}>{status}</span>;
}

export default function AuditLogSection({ overviewAuditLogs, loadingOverviewAuditLogs, onNavigateTab }: AuditLogSectionProps) {
  return (
    <div className="border border-[#00296E]/20 dark:border-white/10 bg-white dark:bg-[#001438] overflow-hidden">
      <div className="flex items-center justify-between px-4 xl:px-6 py-3 xl:py-3.5 border-b border-[#00296E]/15 dark:border-white/10 bg-[#FAFBFC] dark:bg-[#001233]">
        <span className="text-[11px] font-bold text-[#00296E] dark:text-slate-200 uppercase tracking-wider font-poppins flex items-center gap-2">
          <Clock className="w-3.5 h-3.5" />
          <span>Audit Log Aktivitas Terkini</span>
        </span>
                  <button
            type="button"
            onClick={() => onNavigateTab("audit-log")}
            className="max-lg:min-h-10 max-lg:inline-flex max-lg:items-center text-xs font-bold text-[#0094E0] dark:text-[#38BDF8] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Lihat Seluruh Log &rarr;</span>
          </button>
      </div>

      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#00296E]/15 dark:border-white/10 bg-[#FAFBFC] dark:bg-[#001233] text-[10px] font-extrabold text-[#00296E] dark:text-slate-200 uppercase tracking-wider">
              <th className="py-3 px-3.5 xl:px-6 font-bold">WAKTU</th>
              <th className="py-3 px-3.5 xl:px-6 font-bold">PENGURUS</th>
              <th className="py-3 px-3.5 xl:px-6 font-bold">AKSI MODUL</th>
              <th className="py-3 px-3.5 xl:px-6 font-bold text-right">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/5 font-medium">
            {loadingOverviewAuditLogs ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-slate-400 font-mono text-xs">
                  Memuat data audit log...
                </td>
              </tr>
            ) : overviewAuditLogs.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-slate-400 font-mono text-xs">
                  Belum ada catatan aktivitas tercatat.
                </td>
              </tr>
            ) : (
              overviewAuditLogs.map((log) => {
                const timeStr = formatWaktu(log.created_at);

                return (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3 px-3.5 xl:px-6 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {timeStr}
                    </td>
                    <td className="py-3 px-3.5 xl:px-6">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {log.pengurus_nama}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {log.pengurus_role}
                      </div>
                    </td>
                    <td className="py-3 px-3.5 xl:px-6 text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] border border-[#00296E]/10 dark:border-white/10 shrink-0">
                          {log.modul}
                        </span>
                        <span className="truncate">{log.aksi}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3.5 xl:px-6 text-right font-extrabold">
                      <StatusLog status={log.status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <DataCardList
        isEmpty={loadingOverviewAuditLogs || overviewAuditLogs.length === 0}
        empty={
          <p className="py-6 text-center text-slate-400 font-mono text-xs">
            {loadingOverviewAuditLogs ? "Memuat data audit log..." : "Belum ada catatan aktivitas tercatat."}
          </p>
        }
      >
        {overviewAuditLogs.map((log) => (
          <DataCard
            key={log.id}
            title={log.aksi}
            badges={
              <>
                <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] border border-[#00296E]/10 dark:border-white/10">
                  {log.modul}
                </span>
                <StatusLog status={log.status} />
              </>
            }
            meta={[
              { label: "Waktu", value: formatWaktu(log.created_at) },
              { label: "Pengurus", value: `${log.pengurus_nama} (${log.pengurus_role})` },
            ]}
          />
        ))}
      </DataCardList>
    </div>
  );
}
