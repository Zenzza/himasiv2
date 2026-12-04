"use client";

import type { ReactNode } from "react";
import type { DashboardTabKey } from "@/lib/types/auth";

interface SectionFrameProps {
  title: string;
  tab?: DashboardTabKey;
  onNavigateTab?: (tab: DashboardTabKey) => void;
  count?: number;
  children: ReactNode;
}

// Bingkai hairline untuk kartu di Dasbor Ringkasan; h-full agar kartu satu baris sama tinggi
export default function SectionFrame({ title, tab, onNavigateTab, count, children }: SectionFrameProps) {
  return (
    <section className="h-full border border-[#00296E]/20 dark:border-white/10 bg-white dark:bg-[#001438] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between gap-2 px-4 xl:px-5 py-3 border-b border-[#00296E]/15 dark:border-white/10 bg-[#FAFBFC] dark:bg-[#001233]">
        <h3 className="text-[11px] font-bold text-[#00296E] dark:text-slate-200 uppercase tracking-wider font-poppins">
          {title}
          {count !== undefined && <span className="ml-1.5 font-mono text-slate-400">({count})</span>}
        </h3>
        {tab && onNavigateTab && (
          <button
            type="button"
            onClick={() => onNavigateTab(tab)}
            className="max-lg:min-h-10 max-lg:inline-flex max-lg:items-center text-xs font-bold text-[#0094E0] dark:text-[#38BDF8] hover:underline cursor-pointer shrink-0"
          >
            Buka tab &rarr;
          </button>
        )}
      </div>
      <div className="p-4 xl:p-5 flex-1">{children}</div>
    </section>
  );
}
