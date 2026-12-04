"use client";

import type { ReactNode } from "react";
import type { ContentStatus, DashboardTabKey } from "@/lib/types/auth";
import type { BeritaItem } from "@/lib/types/berita";
import type { ContentPlanItem } from "@/lib/types/content-planner";
import type { AgendaKalender } from "@/lib/types/kalender";
import type { ApresiasiSubmisiItem } from "@/lib/types/apresiasi";
import type { SuratArsipItem } from "@/lib/types/persuratan";
import type { OverviewAspirasiItem } from "@/components/dashboard/overview-manager";
import { isInCurrentWeek, kelompokkanBeritaSaya } from "@/lib/utils/dashboard-personal";
import SectionFrame from "./section-frame";

type Nav = { onNavigateTab: (tab: DashboardTabKey) => void };

const MAKS_BARIS = 5;

function Baris({ items, kosong }: { items: { key: string; utama: ReactNode; samping?: ReactNode; bawah?: ReactNode }[]; kosong: string }) {
  if (items.length === 0) return <p className="text-xs text-slate-500 dark:text-slate-400">{kosong}</p>;
  return (
    <ul className="divide-y divide-[#00296E]/10 dark:divide-white/10">
      {items.slice(0, MAKS_BARIS).map((it) => (
        <li key={it.key} className="py-2 first:pt-0 last:pb-0">
          <div className="flex items-start justify-between gap-3 text-xs">
            <span className="min-w-0 text-slate-800 dark:text-slate-200 font-medium">{it.utama}</span>
            {it.samping && <span className="shrink-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">{it.samping}</span>}
          </div>
          {it.bawah && <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{it.bawah}</div>}
        </li>
      ))}
    </ul>
  );
}

const LABEL_STATUS_BERITA: Record<ContentStatus, string> = {
  draft: "Draf",
  pending_review: "Menunggu review",
  rejected: "Perlu revisi",
  published: "Terbit",
};

export function BeritaSayaSection({ beritaList, userId, onNavigateTab }: Nav & { beritaList: BeritaItem[]; userId?: string }) {
  const grup = kelompokkanBeritaSaya(beritaList, userId);
  const urutan: ContentStatus[] = ["rejected", "pending_review", "draft", "published"];
  const total = urutan.reduce((n, s) => n + grup[s].length, 0);
  return (
    <SectionFrame title="Berita saya" tab="berita" onNavigateTab={onNavigateTab} count={total}>
      <dl className="grid grid-cols-4 border-b border-[#00296E]/15 dark:border-white/10 pb-3 mb-3">
        {urutan.map((s) => (
          <div key={s}>
            <dt className="text-[10px] uppercase text-slate-500 dark:text-slate-400">{LABEL_STATUS_BERITA[s]}</dt>
            <dd className={`font-mono text-lg font-bold ${s === "rejected" && grup[s].length > 0 ? "text-rose-600 dark:text-rose-400" : "text-[#00296E] dark:text-white"}`}>
              {grup[s].length}
            </dd>
          </div>
        ))}
      </dl>
      <Baris
        kosong={total === 0 ? "Belum ada berita yang Anda tulis." : "Tidak ada berita yang perlu ditindaklanjuti."}
        items={[...grup.rejected, ...grup.pending_review, ...grup.draft].map((b) => ({
          key: String(b.id),
          utama: b.title,
          samping: LABEL_STATUS_BERITA[b.status || "draft"],
          bawah: b.status === "rejected" && b.catatan_revisi ? `Catatan: ${b.catatan_revisi}` : undefined,
        }))}
      />
    </SectionFrame>
  );
}

export function AntreanReviewSection({ beritaList, onNavigateTab }: Nav & { beritaList: BeritaItem[] }) {
  const antrean = beritaList
    .filter((b) => b.status === "pending_review")
    .sort((a, b) => (a.created_at || "").localeCompare(b.created_at || ""));
  return (
    <SectionFrame title="Antrean review berita" tab="berita" onNavigateTab={onNavigateTab} count={antrean.length}>
      <Baris
        kosong="Tidak ada berita yang menunggu review."
        items={antrean.map((b) => ({ key: String(b.id), utama: b.title, samping: b.author }))}
      />
    </SectionFrame>
  );
}

export function KontenSection({
  contentPlans,
  userId,
  mode,
  onNavigateTab,
}: Nav & { contentPlans: ContentPlanItem[]; userId?: string; mode: "saya" | "minggu" }) {
  const hariIni = new Date();
  const items = contentPlans
    .filter((c) => isInCurrentWeek(c.tanggal, hariIni) && (mode === "minggu" || (!!userId && c.created_by === userId)))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  return (
    <SectionFrame
      title={mode === "saya" ? "Konten saya minggu ini" : "Rencana konten minggu ini"}
      tab="content-planner"
      onNavigateTab={onNavigateTab}
      count={items.length}
    >
      <Baris
        kosong={mode === "saya" ? "Tidak ada konten Anda minggu ini." : "Belum ada konten terjadwal minggu ini."}
        items={items.map((c) => ({
          key: c.id,
          utama: c.topik,
          samping: `${c.status} · ${c.progress}%`,
          bawah: `${c.platform} · ${c.konsep} · ${c.tanggal}`,
        }))}
      />
    </SectionFrame>
  );
}

export function AgendaSection({ agendaList, onNavigateTab, formatTanggalIndo }: Nav & { agendaList: AgendaKalender[]; formatTanggalIndo: (d: string) => string }) {
  const d = new Date();
  const hariIni = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const mendatang = agendaList
    .filter((a) => (a.tanggal_selesai || a.tanggal_mulai) >= hariIni)
    .sort((a, b) => a.tanggal_mulai.localeCompare(b.tanggal_mulai));
  return (
    <SectionFrame title="Agenda mendatang" tab="kalender" onNavigateTab={onNavigateTab} count={mendatang.length}>
      <Baris
        kosong="Belum ada agenda mendatang."
        items={mendatang.map((a) => ({ key: a.id, utama: a.judul, samping: formatTanggalIndo(a.tanggal_mulai), bawah: a.lokasi }))}
      />
    </SectionFrame>
  );
}

export function ApresiasiBaruSection({ submisiList, onNavigateTab }: Nav & { submisiList: ApresiasiSubmisiItem[] }) {
  const baru = submisiList.filter((s) => s.status === "pending");
  return (
    <SectionFrame title="Submisi apresiasi baru" tab="apresiasi" onNavigateTab={onNavigateTab} count={baru.length}>
      <Baris kosong="Tidak ada submisi yang menunggu." items={baru.map((s) => ({ key: s.id, utama: s.title, samping: s.studentName }))} />
    </SectionFrame>
  );
}

export function AspirasiTerbukaSection({ aspirasiList, onNavigateTab }: Nav & { aspirasiList: OverviewAspirasiItem[] }) {
  const terbuka = aspirasiList.filter((a) => a.status === "baru" || a.status === "diproses");
  return (
    <SectionFrame title="Aspirasi terbuka" tab="aspirasi" onNavigateTab={onNavigateTab} count={terbuka.length}>
      <Baris
        kosong="Tidak ada aspirasi yang terbuka."
        items={terbuka.map((a) => ({ key: a.id, utama: <span className="line-clamp-2">{a.pesan}</span>, samping: a.status }))}
      />
    </SectionFrame>
  );
}

export function SuratTtdSection({ suratList, onNavigateTab }: Nav & { suratList: SuratArsipItem[] }) {
  const menunggu = suratList.filter((s) => s.status === "menunggu_ttd");
  return (
    <SectionFrame title="Surat menunggu tanda tangan" tab="persuratan" onNavigateTab={onNavigateTab} count={menunggu.length}>
      <Baris
        kosong="Tidak ada surat yang menunggu tanda tangan."
        items={menunggu.map((s) => ({ key: s.id, utama: s.perihal, samping: s.nomor_surat, bawah: s.tujuan_pengirim }))}
      />
    </SectionFrame>
  );
}
