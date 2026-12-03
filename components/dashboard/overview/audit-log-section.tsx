"use client";

import { Clock } from "@phosphor-icons/react";
import type { DashboardTabKey } from "@/lib/types/auth";
import type { AuditLogItem } from "@/lib/types/audit-log";

interface AuditLogSectionProps {
  overviewAuditLogs: AuditLogItem[];
  loadingOverviewAuditLogs: boolean;
  onNavigateTab: (tab: DashboardTabKey) => void;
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
            className="text-xs font-bold text-[#0094E0] dark:text-[#38BDF8] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Lihat Seluruh Log &rarr;</span>
          </button>
      </div>

      <div className="overflow-x-auto">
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
                const timeStr = (() => {
                  try {
                    const d = new Date(log.created_at);
                    return isNaN(d.getTime())
                      ? log.created_at
                      : d.toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                          timeZone: "Asia/Jakarta",
                        });
                  } catch {
                    return log.created_at;
                  }
                })();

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
                      {log.status === "berhasil" && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px] uppercase">
                          BERHASIL
                        </span>
                      )}
                      {log.status === "peringatan" && (
                        <span className="text-amber-600 dark:text-amber-400 font-mono text-[11px] uppercase">
                          PERINGATAN
                        </span>
                      )}
                      {log.status === "gagal" && (
                        <span className="text-rose-600 dark:text-rose-400 font-mono text-[11px] uppercase">
                          GAGAL
                        </span>
                      )}
                      {log.status !== "berhasil" &&
                        log.status !== "peringatan" &&
                        log.status !== "gagal" && (
                          <span className="text-slate-600 dark:text-slate-400 font-mono text-[11px] uppercase">
                            {log.status}
                          </span>
                        )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
