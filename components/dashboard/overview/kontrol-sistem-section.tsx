"use client";

import type { ReactNode } from "react";
import { Users, Database, ImageIcon, ShieldCheck } from "@phosphor-icons/react";
import type { DashboardTabKey } from "@/lib/types/auth";
import SectionFrame from "./section-frame";

const PINTASAN: { tab: DashboardTabKey; label: string; desc: string; icon: ReactNode }[] = [
  { tab: "users", label: "Manajemen Akun", desc: "Atur role dan akses pengurus", icon: <Users className="w-4 h-4" /> },
  { tab: "database", label: "Database Pengurus", desc: "Data, email, dan foto pengurus", icon: <Database className="w-4 h-4" /> },
  { tab: "banner", label: "Banner & Fitur Beranda", desc: "Atur hero desktop & mobile", icon: <ImageIcon className="w-4 h-4" /> },
  { tab: "audit-log", label: "Audit Log", desc: "Seluruh catatan aktivitas", icon: <ShieldCheck className="w-4 h-4" /> },
];

export default function KontrolSistemSection({ onNavigateTab }: { onNavigateTab: (tab: DashboardTabKey) => void }) {
  return (
    <SectionFrame title="Kontrol Sistem" tab="users" onNavigateTab={onNavigateTab}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {PINTASAN.map((p) => (
          <button
            key={p.tab}
            type="button"
            onClick={() => onNavigateTab(p.tab)}
            className="flex items-center gap-2.5 p-2.5 bg-slate-50/70 dark:bg-white/5 hover:bg-[#00296E]/5 dark:hover:bg-white/10 border border-[#00296E]/10 dark:border-white/10 transition-colors cursor-pointer text-left"
          >
            <span className="text-[#00296E] dark:text-[#38BDF8]">{p.icon}</span>
            <span>
              <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">{p.label}</span>
              <span className="block text-[10px] text-slate-400">{p.desc}</span>
            </span>
          </button>
        ))}
      </div>
    </SectionFrame>
  );
}
