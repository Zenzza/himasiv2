"use client";

import { useEffect, useMemo } from "react";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import { ROLE_LABELS, canAccessTab, getOverviewSections, type UserRole, type DashboardTabKey, type OverviewSectionKey } from "@/lib/types/auth";
import type { BeritaItem } from "@/lib/types/berita";
import type { KegiatanItem } from "@/components/absensi/rekap-absensi-view";
import type { AbsensiRecord } from "@/components/absensi/admin-qr-scanner";
import type { PengurusMember } from "@/lib/data/pengurus";
import type { AuditLogItem } from "@/lib/types/audit-log";
import IuranSaya from "@/components/dashboard/overview/iuran-saya";
import PersonalBlock from "@/components/dashboard/overview/personal-block";
import PresensiSection from "@/components/dashboard/overview/presensi-section";
import AuditLogSection from "@/components/dashboard/overview/audit-log-section";
import KontrolSistemSection from "@/components/dashboard/overview/kontrol-sistem-section";
import { useOverviewData } from "@/components/dashboard/overview/use-overview-data";
import { findPengurusByEmail } from "@/lib/utils/dashboard-personal";
import {
  AgendaSection,
  AntreanReviewSection,
  ApresiasiBaruSection,
  AspirasiTerbukaSection,
  BeritaSayaSection,
  KontenSection,
  SuratTtdSection,
} from "@/components/dashboard/overview/list-sections";

export interface OverviewAspirasiItem {
  id: string;
  email: string;
  angkatan: string;
  pesan: string;
  status: "baru" | "diproses" | "selesai" | string;
  created_at?: string;
  nomor_tiket?: string;
}

export interface OverviewManagerProps {
  beritaList: BeritaItem[];
  aspirasiList: OverviewAspirasiItem[];
  kegiatanList: KegiatanItem[];
  absensiLogs: AbsensiRecord[];
  studentPengurusList: PengurusMember[];
  activeKegiatan: KegiatanItem | null;
  setActiveKegiatan: (k: KegiatanItem) => void;
  onNavigateTab: (tab: DashboardTabKey) => void;
  onOpenTambahKegiatan: () => void;
  onRequestDeleteKegiatan: (k: KegiatanItem) => void;
  overviewAuditLogs: AuditLogItem[];
  loadingOverviewAuditLogs: boolean;
  currentUserRole?: UserRole;
  currentUserId?: string;
  currentUserEmail?: string;
  currentUserName: string;
  formatTanggalIndo: (dateStr: string) => string;
  onRefresh?: () => void;
  // Agar daftar pengurus di page ikut berubah setelah nama/foto diubah
  onPengurusDiubah?: (id: string, perubahan: { nama: string; image?: string }) => void;
  /** Kabinet yang ringkasannya ditampilkan (daftar surat per kabinet). */
  kabinetId?: string | null;
}

// Section tabel selebar baris; section daftar berbagi dua kolom
const SECTION_LEBAR: OverviewSectionKey[] = ["presensi_kegiatan", "audit_log"];

export default function OverviewManager({
  beritaList,
  aspirasiList,
  kegiatanList,
  absensiLogs,
  studentPengurusList,
  activeKegiatan,
  setActiveKegiatan,
  onNavigateTab,
  onOpenTambahKegiatan,
  onRequestDeleteKegiatan,
  overviewAuditLogs,
  loadingOverviewAuditLogs,
  currentUserRole = "misterius",
  currentUserId,
  currentUserEmail,
  currentUserName,
  formatTanggalIndo,
  onRefresh,
  onPengurusDiubah,
  kabinetId,
}: OverviewManagerProps) {
  const sections = getOverviewSections(currentUserRole);
  const { suratList, submisiList, agendaList, contentPlans } = useOverviewData(sections, kabinetId ?? null);
  const pengurusSaya = useMemo(
    () => findPengurusByEmail(studentPengurusList, currentUserEmail),
    [studentPengurusList, currentUserEmail]
  );

  useEffect(() => {
    const mainEl = document.querySelector("main");
    if (mainEl) mainEl.scrollTop = 0;
    if (typeof window !== "undefined") {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }, []);

  const renderSection = (key: OverviewSectionKey) => {
    switch (key) {
      case "berita_saya":
        return <BeritaSayaSection beritaList={beritaList} userId={currentUserId} onNavigateTab={onNavigateTab} />;
      case "antrean_review_berita":
        return <AntreanReviewSection beritaList={beritaList} onNavigateTab={onNavigateTab} />;
      case "konten_saya":
        return <KontenSection contentPlans={contentPlans} userId={currentUserId} mode="saya" onNavigateTab={onNavigateTab} />;
      case "konten_minggu_ini":
        return <KontenSection contentPlans={contentPlans} mode="minggu" onNavigateTab={onNavigateTab} />;
      case "agenda_kalender":
        return <AgendaSection agendaList={agendaList} formatTanggalIndo={formatTanggalIndo} onNavigateTab={onNavigateTab} />;
      case "apresiasi_baru":
        return <ApresiasiBaruSection submisiList={submisiList} onNavigateTab={onNavigateTab} />;
      case "aspirasi_terbuka":
        return <AspirasiTerbukaSection aspirasiList={aspirasiList} onNavigateTab={onNavigateTab} />;
      case "surat_tanda_tangan":
        return <SuratTtdSection suratList={suratList} onNavigateTab={onNavigateTab} />;
      case "presensi_kegiatan":
        return (
          <PresensiSection
            kegiatanList={kegiatanList}
            absensiLogs={absensiLogs}
            jumlahPengurus={studentPengurusList.length}
            activeKegiatan={activeKegiatan}
            setActiveKegiatan={setActiveKegiatan}
            onNavigateTab={onNavigateTab}
            onOpenTambahKegiatan={onOpenTambahKegiatan}
            onRequestDeleteKegiatan={onRequestDeleteKegiatan}
            formatTanggalIndo={formatTanggalIndo}
          />
        );
      case "audit_log":
        return (
          <AuditLogSection
            overviewAuditLogs={overviewAuditLogs}
            loadingOverviewAuditLogs={loadingOverviewAuditLogs}
            onNavigateTab={onNavigateTab}
          />
        );
      case "kontrol_sistem":
        return <KontrolSistemSection onNavigateTab={onNavigateTab} />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <DashboardPageHeader
        title={`Halo, ${pengurusSaya?.nama || currentUserName}`}
        subtitle={`${ROLE_LABELS[currentUserRole]} · Ringkasan pribadi dan jobdesk Anda`}
        onRefresh={onRefresh}
        primaryAction={
          canAccessTab(currentUserRole, "absensi")
            ? { label: "+ Kegiatan Baru", onClick: onOpenTambahKegiatan }
            : undefined
        }
        secondaryAction={{
          label: "Lihat Web Publik",
          onClick: () => window.open("/", "_blank"),
        }}
      />

      <PersonalBlock
        nama={currentUserName}
        email={currentUserEmail}
        role={currentUserRole}
        pengurus={pengurusSaya}
        absensiLogs={absensiLogs}
        totalKegiatan={kegiatanList.length}
        userId={currentUserId}
        onProfilDiubah={
          pengurusSaya && onPengurusDiubah
            ? (hasil) => onPengurusDiubah(pengurusSaya.id, { nama: hasil.nama, image: hasil.fotoUrl })
            : undefined
        }
      />

      <IuranSaya />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 xl:gap-6">
        {sections.map((key) => (
          <div key={key} className={SECTION_LEBAR.includes(key) ? "lg:col-span-2" : undefined}>
            {renderSection(key)}
          </div>
        ))}
      </div>
    </div>
  );
}
