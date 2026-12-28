"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Trophy,
  Code,
  Briefcase,
  MagnifyingGlass,
  Funnel,
  CheckCircle,
  Clock,
  XCircle,
  WarningCircle,
  ArrowSquareOut,
  Plus,
  Trash,
  NotePencil,
  Star,
  Users,
  GraduationCap,
  Buildings,
  LinkSimple,
  FileText,
  Eye,
  ArrowsClockwise,
  Spinner,
  ShareNetwork,
  ArrowUpRight,
  X,
  Check,
  PaperPlaneTilt,
  Phone,
  Sparkle,
  UploadSimple,
} from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase/client";
import { slugify } from "@/lib/utils/slug";
import {
  type ApresiasiItem,
  type ApresiasiSubmisiItem,
  type ApresiasiCategory,
} from "@/lib/types/apresiasi";
import {
  type UserRole,
  canPublishContent,
  canEditPublishedContent,
} from "@/lib/types/auth";
import {
  getAllApresiasiSubmisi,
  updateApresiasiSubmisiStatus,
  deleteApresiasiSubmisi,
  getAllApresiasiShowcaseAdmin,
  createApresiasiShowcase,
  updateApresiasiShowcase,
  deleteApresiasiShowcase,
  approveAndPublishSubmisi,
} from "@/lib/supabase/apresiasi";
import { recordAuditLog } from "@/lib/supabase/audit-log";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import DashboardMetricStrip from "@/components/dashboard/ui/dashboard-metric-strip";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import FilterChipsRow from "@/components/dashboard/ui/filter-chips-row";
import { DataCard, DataCardList } from "@/components/dashboard/ui/data-card";

interface ApresiasiManagerProps {
  currentUserRole?: UserRole;
  currentUserName?: string;
}

export default function ApresiasiManager({
  currentUserRole = "misterius",
  currentUserName = "Pengurus HIMASI",
}: ApresiasiManagerProps) {
  const canPublish = canPublishContent(currentUserRole);
  const canEdit = canEditPublishedContent(currentUserRole);

  const [activeSubTab, setActiveSubTab] = useState<"submisi" | "showcase">("submisi");

  // State Submisi
  const [submisiList, setSubmisiList] = useState<ApresiasiSubmisiItem[]>([]);
  const [loadingSubmisi, setLoadingSubmisi] = useState(true);
  const [submisiSearch, setSubmisiSearch] = useState("");
  const [submisiStatusFilter, setSubmisiStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [submisiCategoryFilter, setSubmisiCategoryFilter] = useState<"all" | ApresiasiCategory>("all");
  const [selectedSubmisi, setSelectedSubmisi] = useState<ApresiasiSubmisiItem | null>(null);

  // State Showcase
  const [showcaseList, setShowcaseList] = useState<ApresiasiItem[]>([]);
  const [loadingShowcase, setLoadingShowcase] = useState(true);
  const [showcaseSearch, setShowcaseSearch] = useState("");
  const [showcaseCategoryFilter, setShowcaseCategoryFilter] = useState<"all" | ApresiasiCategory>("all");
  const [editingShowcase, setEditingShowcase] = useState<ApresiasiItem | null>(null);
  const [isAddShowcaseOpen, setIsAddShowcaseOpen] = useState(false);

  // Modal Approve & Publish
  const [approveModalSubmisi, setApproveModalSubmisi] = useState<ApresiasiSubmisiItem | null>(null);
  const [approveCustomBadge, setApproveCustomBadge] = useState("");
  const [approveCustomImage, setApproveCustomImage] = useState("");

  // Modals Konfirmasi Hapus & Tolak
  const [showcaseToDelete, setShowcaseToDelete] = useState<ApresiasiItem | null>(null);
  const [submisiToReject, setSubmisiToReject] = useState<ApresiasiSubmisiItem | null>(null);
  const [submisiToDelete, setSubmisiToDelete] = useState<ApresiasiSubmisiItem | null>(null);

  // Toast / Feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // 1. Muat data Submisi
  const fetchSubmisi = useCallback(async () => {
    setLoadingSubmisi(true);
    try {
      const res = await getAllApresiasiSubmisi();
      setSubmisiList(res.data);
    } catch (err) {
      console.error("Gagal memuat submisi:", err);
    } finally {
      setLoadingSubmisi(false);
    }
  }, []);

  // 2. Muat data Showcase
  const fetchShowcase = useCallback(async () => {
    setLoadingShowcase(true);
    try {
      const res = await getAllApresiasiShowcaseAdmin();
      setShowcaseList(res.data);
    } catch (err) {
      console.error("Gagal memuat showcase:", err);
    } finally {
      setLoadingShowcase(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.all([getAllApresiasiSubmisi(), getAllApresiasiShowcaseAdmin()])
      .then(([submisi, showcase]) => {
        if (isMounted) {
          setSubmisiList(submisi.data);
          setShowcaseList(showcase.data);
          setLoadingSubmisi(false);
          setLoadingShowcase(false);
        }
      })
      .catch((err) => {
        console.warn("[ApresiasiManager] Load error:", err);
        if (isMounted) {
          setLoadingSubmisi(false);
          setLoadingShowcase(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Hitung jumlah pending
  const pendingCount = useMemo(() => {
    return submisiList.filter((s) => s.status === "pending").length;
  }, [submisiList]);

  // Filter Submisi
  const filteredSubmisi = useMemo(() => {
    return submisiList.filter((item) => {
      const matchStatus = submisiStatusFilter === "all" ? true : item.status === submisiStatusFilter;
      const matchCat = submisiCategoryFilter === "all" ? true : item.category === submisiCategoryFilter;
      const q = submisiSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.studentName.toLowerCase().includes(q) ||
        item.nim.toLowerCase().includes(q) ||
        item.organizerOrCompany.toLowerCase().includes(q);
      return matchStatus && matchCat && matchSearch;
    });
  }, [submisiList, submisiStatusFilter, submisiCategoryFilter, submisiSearch]);

  // Filter Showcase
  const filteredShowcase = useMemo(() => {
    return showcaseList.filter((item) => {
      const matchCat = showcaseCategoryFilter === "all" ? true : item.category === showcaseCategoryFilter;
      const q = showcaseSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.studentName.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q) ||
        item.organizerOrCompany.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [showcaseList, showcaseCategoryFilter, showcaseSearch]);

  // Aksi Konfirmasi Submisi: Tolak
  const handleConfirmRejectSubmisi = async () => {
    if (!submisiToReject) return;
    setIsProcessing(true);
    const rejectedItem = submisiToReject;
    try {
      const res = await updateApresiasiSubmisiStatus(rejectedItem.id, "rejected");
      showToast(res.message);
      recordAuditLog({
        modul: "apresiasi",
        aksi: `Menolak pengajuan apresiasi mahasiswa: "${rejectedItem.title}" (${rejectedItem.studentName})`,
        pengurus_nama: currentUserName || "Pengurus HIMASI",
        pengurus_role: currentUserRole,
        status: "peringatan",
        detail: JSON.stringify({
          submisiId: rejectedItem.id,
          mahasiswa: rejectedItem.studentName,
          nim: rejectedItem.nim,
          kategori: rejectedItem.category,
        }),
      }).catch((err) => console.warn("[apresiasi] Gagal mencatat audit log:", err));

      setSubmisiToReject(null);
      setSelectedSubmisi(null);
      fetchSubmisi();
    } catch (err) {
      showToast("Gagal menolak pengajuan.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Aksi Konfirmasi Submisi: Hapus
  const handleConfirmDeleteSubmisi = async () => {
    if (!submisiToDelete) return;
    setIsProcessing(true);
    const deletedItem = submisiToDelete;
    try {
      const res = await deleteApresiasiSubmisi(deletedItem.id);
      showToast(res.message);
      recordAuditLog({
        modul: "apresiasi",
        aksi: `Menghapus berkas pengajuan apresiasi: "${deletedItem.title}" (${deletedItem.studentName})`,
        pengurus_nama: currentUserName || "Pengurus HIMASI",
        pengurus_role: currentUserRole,
        status: "berhasil",
        detail: JSON.stringify({
          submisiId: deletedItem.id,
          mahasiswa: deletedItem.studentName,
          nim: deletedItem.nim,
        }),
      }).catch((err) => console.warn("[apresiasi] Gagal mencatat audit log:", err));

      setSubmisiToDelete(null);
      setSelectedSubmisi(null);
      fetchSubmisi();
    } catch (err) {
      showToast("Gagal menghapus pengajuan.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Buka Modal Approve & Publish
  const openApproveModal = (submisi: ApresiasiSubmisiItem) => {
    setApproveModalSubmisi(submisi);
    setApproveCustomBadge(
      submisi.category === "lomba"
        ? `Juara (${submisi.level || "Nasional"})`
        : submisi.category === "magang"
        ? "Magang & MSIB"
        : "Inovasi Mahasiswa"
    );
    setApproveCustomImage(
      submisi.category === "lomba"
        ? "https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=800&auto=format&fit=crop"
        : submisi.category === "magang"
        ? "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800&auto=format&fit=crop"
        : "https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=800&auto=format&fit=crop"
    );
  };

  // Jalankan Approve & Publish (ACC Submisi Mahasiswa)
  const handleConfirmApproveAndPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveModalSubmisi) return;

    setIsProcessing(true);
    const approvedItem = approveModalSubmisi;
    try {
      const res = await approveAndPublishSubmisi(approvedItem, {
        badge: approveCustomBadge.trim(),
        image: approveCustomImage.trim(),
      });
      showToast(res.message);
      recordAuditLog({
        modul: "apresiasi",
        aksi: `Menyetujui (ACC) & menerbitkan karya apresiasi: "${approvedItem.title}" (${approvedItem.studentName} - ${approvedItem.nim})`,
        pengurus_nama: currentUserName || "Pengurus HIMASI",
        pengurus_role: currentUserRole,
        status: "berhasil",
        detail: JSON.stringify({
          submisiId: approvedItem.id,
          mahasiswa: approvedItem.studentName,
          nim: approvedItem.nim,
          kategori: approvedItem.category,
          badge: approveCustomBadge.trim(),
        }),
      }).catch((err) => console.warn("[apresiasi] Gagal mencatat audit log:", err));

      setApproveModalSubmisi(null);
      setSelectedSubmisi(null);
      fetchSubmisi();
      fetchShowcase();
    } catch (err) {
      showToast("Terjadi kendala saat menyetujui pengajuan.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Aksi Konfirmasi Showcase: Hapus
  const handleConfirmDeleteShowcase = async () => {
    if (!showcaseToDelete) return;
    setIsProcessing(true);
    const deletedShowcase = showcaseToDelete;
    try {
      const res = await deleteApresiasiShowcase(deletedShowcase.id);
      showToast(res.message);
      recordAuditLog({
        modul: "apresiasi",
        aksi: `Menghapus karya prestasi dari etalase showcase: "${deletedShowcase.title}" (${deletedShowcase.studentName})`,
        pengurus_nama: currentUserName || "Pengurus HIMASI",
        pengurus_role: currentUserRole,
        status: "berhasil",
        detail: JSON.stringify({
          showcaseId: deletedShowcase.id,
          mahasiswa: deletedShowcase.studentName,
        }),
      }).catch((err) => console.warn("[apresiasi] Gagal mencatat audit log:", err));

      setShowcaseToDelete(null);
      fetchShowcase();
    } catch (err) {
      showToast("Gagal menghapus item showcase.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Aksi Showcase: Toggle Featured
  const handleToggleFeatured = async (item: ApresiasiItem) => {
    setIsProcessing(true);
    try {
      const res = await updateApresiasiShowcase(item.id, { featured: !item.featured });
      showToast(res.message);
      recordAuditLog({
        modul: "apresiasi",
        aksi: `${!item.featured ? "Menetapkan" : "Mencabut"} karya "${item.title}" sebagai Karya Unggulan (Featured)`,
        pengurus_nama: currentUserName || "Pengurus HIMASI",
        pengurus_role: currentUserRole,
        status: "berhasil",
      }).catch((err) => console.warn("[apresiasi] Gagal mencatat audit log:", err));

      fetchShowcase();
    } catch (err) {
      showToast("Gagal mengubah status featured.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notifikasi */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[110] px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 flex items-center gap-2 animate-in slide-in-from-bottom-2 duration-150">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Utama Manajemen Apresia-SI */}
      <DashboardPageHeader
        title="Manajemen Apresia-SI & Prestasi"
        subtitle="Kurasi formulir pengajuan mandiri mahasiswa, setujui prestasi, dan kelola galeri karya yang tampil di halaman publik."
        publicUrl="/apresiasi"
        publicLabel="Lihat Halaman Publik"
        onRefresh={() => {
          fetchSubmisi();
          fetchShowcase();
        }}
        refreshLoading={loadingSubmisi || loadingShowcase}
        primaryAction={
          canPublish
            ? {
                label: "+ Tambah Prestasi Baru",
                onClick: () => {
                  setActiveSubTab("showcase");
                  setIsAddShowcaseOpen(true);
                },
              }
            : undefined
        }
      />

      {/* Grid Statistik Metrik (Swiss Hairline Strip) */}
      <DashboardMetricStrip
        metrics={[
          {
            order: "01.",
            label: "TOTAL SUBMISI MASUK",
            value: submisiList.length,
            sublabel: "Pengajuan",
            icon: <FileText className="w-4 h-4" />,
            loading: loadingSubmisi,
          },
          {
            order: "02.",
            label: "SUBMISI MENUNGGU",
            value: pendingCount,
            sublabel: pendingCount > 0 ? "Perlu Review" : "Selesai",
            variant: pendingCount > 0 ? "warning" : "default",
            icon: <Clock className="w-4 h-4" />,
            loading: loadingSubmisi,
          },
          {
            order: "03.",
            label: "GALERI SHOWCASE",
            value: showcaseList.length,
            sublabel: "Publikasi",
            variant: "success",
            icon: <Trophy className="w-4 h-4" />,
            loading: loadingShowcase,
          },
        ]}
      />

      {/* Navigasi Sub-Tab: "Submisi Mahasiswa" & "Galeri Showcase" */}
      <div className="flex border-b border-[#00296E]/20 dark:border-white/10 gap-6 text-xs sm:text-sm font-bold">
        <button
          type="button"
          onClick={() => setActiveSubTab("submisi")}
          className={`max-lg:min-h-10 max-lg:items-end pb-3 flex items-center gap-2 transition-all cursor-pointer relative ${
            activeSubTab === "submisi"
              ? "text-[#00296E] dark:text-[#38BDF8] border-b-2 border-[#00296E] dark:border-[#38BDF8]"
              : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Submisi Mahasiswa</span>
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-none text-[10px] font-extrabold bg-amber-500 text-white shadow-none font-mono">
              {pendingCount} Menunggu
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("showcase")}
          className={`max-lg:min-h-10 max-lg:items-end pb-3 flex items-center gap-2 transition-all cursor-pointer relative ${
            activeSubTab === "showcase"
              ? "text-[#00296E] dark:text-[#38BDF8] border-b-2 border-[#00296E] dark:border-[#38BDF8]"
              : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
          }`}
        >
          <Trophy className="w-4 h-4 text-amber-500" />
          <span>Galeri Showcase Publik</span>
          <span className="px-2 py-0.5 rounded-none text-[10px] font-extrabold bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-mono">
            {showcaseList.length} Item
          </span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* KONTEN SUB-TAB 1: SUBMISI MAHASISWA */}
      {/* =================================================================== */}
      {activeSubTab === "submisi" && (
        <div className="space-y-4">
          {/* Controls: Filter Status, Kategori & Search */}
          <div className="bg-white dark:bg-[#001438] p-4 rounded-none border border-[#00296E]/20 dark:border-white/10 shadow-none flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Filter Status Pills */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-2 min-w-0 max-w-full">
            <FilterChipsRow ariaLabel="Filter status pengajuan" activeKey={submisiStatusFilter} className="gap-1.5 scrollbar-none">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "pending", label: "Menunggu" },
                  { id: "approved", label: "Disetujui" },
                  { id: "rejected", label: "Ditolak" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={submisiStatusFilter === tab.id}
                  onClick={() => setSubmisiStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-none text-xs font-semibold transition-colors shrink-0 cursor-pointer uppercase tracking-wider ${
                    submisiStatusFilter === tab.id
                      ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001438] font-bold"
                      : "bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </FilterChipsRow>

            <div className="hidden lg:block h-4 w-px bg-slate-200 dark:bg-white/15 mx-1" />

            <FilterChipsRow ariaLabel="Filter kategori pengajuan" activeKey={submisiCategoryFilter} className="gap-1.5">
              {(
                [
                  { id: "all", label: "Semua Kategori" },
                  { id: "lomba", label: "Lomba" },
                  { id: "karya", label: "Karya" },
                  { id: "magang", label: "Magang" },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={submisiCategoryFilter === cat.id}
                  onClick={() => setSubmisiCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-none text-xs font-semibold transition-colors shrink-0 cursor-pointer uppercase tracking-wider ${
                    submisiCategoryFilter === cat.id
                      ? "bg-sky-100 dark:bg-sky-950/60 text-[#00296E] dark:text-sky-300 border border-sky-200 dark:border-sky-500/40 font-bold"
                      : "bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </FilterChipsRow>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-64 shrink-0">
              <MagnifyingGlass className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={submisiSearch}
                onChange={(e) => setSubmisiSearch(e.target.value)}
                placeholder="Cari pengaju, NIM, judul..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-none border border-[#00296E]/20 dark:border-white/20 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
              />
            </div>
          </div>

          {/* Daftar Tabel Submisi */}
          <div className="bg-white dark:bg-[#001438] rounded-none border border-[#00296E]/20 dark:border-white/10 shadow-none overflow-hidden">
            {loadingSubmisi ? (
              <div className="py-12 text-center text-xs text-slate-400">
                <Spinner className="w-6 h-6 animate-spin mx-auto text-[#0094E0] dark:text-[#38BDF8] mb-2" />
                <span>Memuat data pengajuan mahasiswa...</span>
              </div>
            ) : filteredSubmisi.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                <FileText className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                <p className="font-semibold text-slate-600 dark:text-slate-300">Tidak ada data submisi yang sesuai.</p>
                <p className="text-[11px] text-slate-400 mt-1">Coba ubah kata kunci atau filter status di atas.</p>
              </div>
            ) : (
              <>
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#FAFBFC] dark:bg-[#001233] border-b border-[#00296E]/20 dark:border-white/10 text-[#00296E] dark:text-slate-200 uppercase tracking-wider font-semibold text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Status &amp; Kategori</th>
                      <th className="py-3 px-4">Mahasiswa &amp; Kontak</th>
                      <th className="py-3 px-4">Judul Prestasi / Karya</th>
                      <th className="py-3 px-4">Penyelenggara / Mitra</th>
                      <th className="py-3 px-4">Bukti / Link</th>
                      <th className="py-3 px-4 text-right">Aksi Tindak Lanjut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/5 text-xs">
                    {filteredSubmisi.map((item) => (
                      <tr key={item.id} className="hover:bg-[#00296E]/[0.02] dark:hover:bg-white/[0.03] transition-colors">
                        {/* Status & Kategori */}
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="space-y-1">
                            {item.status === "pending" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 uppercase font-mono">
                                <Clock className="w-3 h-3 text-amber-500" />
                                <span>Menunggu</span>
                              </span>
                            )}
                            {item.status === "approved" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 uppercase font-mono">
                                <CheckCircle className="w-3 h-3 text-emerald-500" />
                                <span>Disetujui</span>
                              </span>
                            )}
                            {item.status === "rejected" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 uppercase font-mono">
                                <XCircle className="w-3 h-3 text-rose-500" />
                                <span>Ditolak</span>
                              </span>
                            )}
                            <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mt-1">
                              {item.category === "lomba" ? (
                                <Trophy className="w-3 h-3 text-amber-500" />
                              ) : item.category === "karya" ? (
                                <Code className="w-3 h-3 text-cyan-500" />
                              ) : (
                                <Briefcase className="w-3 h-3 text-emerald-500" />
                              )}
                              <span className="capitalize">{item.category}</span>
                            </div>
                          </div>
                        </td>

                        {/* Mahasiswa & Kontak */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-bold text-slate-800 dark:text-white text-xs">
                            {item.studentName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            NIM: <span className="font-mono">{item.nim}</span> &bull; Angk. {item.batch}
                          </div>
                          {item.teamMembers && (
                            <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 truncate max-w-[180px]">
                              Tim: {item.teamMembers}
                            </div>
                          )}
                          <div className="text-[11px] text-[#0094E0] font-medium mt-1 flex items-center gap-1">
                            <Phone className="w-3 h-3 shrink-0" />
                            <a
                              href={`https://wa.me/${item.contact.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline"
                            >
                              {item.contact}
                            </a>
                          </div>
                        </td>

                        {/* Judul Prestasi / Karya */}
                        <td className="py-3.5 px-4 align-top max-w-xs">
                          <div className="font-bold text-[#00296E] leading-snug">
                            {item.title}
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                            {item.description}
                          </p>
                        </td>

                        {/* Penyelenggara / Mitra */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-semibold text-slate-700">
                            {item.organizerOrCompany}
                          </div>
                          {item.level && (
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              Tingkat: {item.level}
                            </span>
                          )}
                        </td>

                        {/* Bukti & Tautan */}
                        <td className="py-3.5 px-4 align-top whitespace-nowrap space-y-1">
                          {item.proofUrl && (
                            <a
                              href={item.proofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline block"
                            >
                              <ArrowSquareOut className="w-3 h-3" />
                              <span>Sertifikat / Bukti</span>
                            </a>
                          )}
                          {item.linkDemoOrRepo && (
                            <a
                              href={item.linkDemoOrRepo}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:underline block"
                            >
                              <LinkSimple className="w-3 h-3" />
                              <span>Live / Repo</span>
                            </a>
                          )}
                          {!item.proofUrl && !item.linkDemoOrRepo && (
                            <span className="text-[11px] text-slate-400">-</span>
                          )}
                        </td>

                        {/* Aksi */}
                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Tombol Detail */}
                            <button
                              type="button"
                              onClick={() => setSelectedSubmisi(item)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
                              title="Tinjau Detail Pengajuan"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Tombol Setujui & Publikasikan (Khusus Medkominfo / Super Admin) */}
                            {canPublish && item.status !== "approved" && (
                              <button
                                type="button"
                                onClick={() => openApproveModal(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                                title="Setujui dan terbitkan ke Galeri Showcase"
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>Setujui</span>
                              </button>
                            )}

                            {/* Tombol Tolak (Khusus Medkominfo / Super Admin) */}
                            {canPublish && item.status === "pending" && (
                              <button
                                type="button"
                                onClick={() => setSubmisiToReject(item)}
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Tolak Pengajuan"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Tombol Hapus */}
                            <button
                              type="button"
                              onClick={() => setSubmisiToDelete(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Hapus Pengajuan"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <DataCardList>
                {filteredSubmisi.map((item) => (
                  <DataCard
                    key={item.id}
                    title={item.title}
                    badges={
                      <>
                        {item.status === "pending" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 uppercase font-mono">
                            <Clock className="w-3 h-3 text-amber-500" />
                            <span>Menunggu</span>
                          </span>
                        )}
                        {item.status === "approved" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 uppercase font-mono">
                            <CheckCircle className="w-3 h-3 text-emerald-500" />
                            <span>Disetujui</span>
                          </span>
                        )}
                        {item.status === "rejected" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 uppercase font-mono">
                            <XCircle className="w-3 h-3 text-rose-500" />
                            <span>Ditolak</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          {item.category === "lomba" ? (
                            <Trophy className="w-3 h-3 text-amber-500" />
                          ) : item.category === "karya" ? (
                            <Code className="w-3 h-3 text-cyan-500" />
                          ) : (
                            <Briefcase className="w-3 h-3 text-emerald-500" />
                          )}
                          <span className="capitalize">{item.category}</span>
                        </span>
                      </>
                    }
                    meta={[
                      { label: "Mahasiswa", value: item.studentName },
                      { label: "NIM", value: `${item.nim} \u2022 Angk. ${item.batch}` },
                      ...(item.teamMembers ? [{ label: "Tim", value: item.teamMembers }] : []),
                      {
                        label: "Kontak",
                        value: (
                          <a
                            href={`https://wa.me/${item.contact.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0094E0] hover:underline break-all"
                          >
                            {item.contact}
                          </a>
                        ),
                      },
                      { label: "Penyelenggara", value: item.organizerOrCompany },
                      ...(item.level ? [{ label: "Tingkat", value: item.level }] : []),
                      {
                        label: "Bukti",
                        value:
                          item.proofUrl || item.linkDemoOrRepo ? (
                            <span className="flex flex-col gap-1">
                              {item.proofUrl && (
                                <a
                                  href={item.proofUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-blue-600 dark:text-sky-300 hover:underline break-all"
                                >
                                  <ArrowSquareOut className="w-3 h-3 shrink-0" />
                                  <span>Sertifikat / Bukti</span>
                                </a>
                              )}
                              {item.linkDemoOrRepo && (
                                <a
                                  href={item.linkDemoOrRepo}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:underline break-all"
                                >
                                  <LinkSimple className="w-3 h-3 shrink-0" />
                                  <span>Live / Repo</span>
                                </a>
                              )}
                            </span>
                          ) : (
                            "-"
                          ),
                      },
                    ]}
                    actions={
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedSubmisi(item)}
                          className="min-w-10 justify-center p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
                          title="Tinjau Detail Pengajuan"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canPublish && item.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => openApproveModal(item)}
                            className="gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                            title="Setujui dan terbitkan ke Galeri Showcase"
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>Setujui</span>
                          </button>
                        )}
                        {canPublish && item.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => setSubmisiToReject(item)}
                            className="min-w-10 justify-center p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Tolak Pengajuan"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSubmisiToDelete(item)}
                          className="min-w-10 justify-center p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Hapus Pengajuan"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </>
                    }
                  />
                ))}
              </DataCardList>
              </>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* KONTEN SUB-TAB 2: GALERI SHOWCASE PUBLIK */}
      {/* =================================================================== */}
      {activeSubTab === "showcase" && (
        <div className="space-y-4">
          {/* Controls: Filter Kategori & Search */}
          <div className="bg-white dark:bg-[#001438] p-4 rounded-none border border-[#00296E]/20 dark:border-white/10 shadow-none flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="min-w-0 max-w-full">
            <FilterChipsRow ariaLabel="Filter kategori showcase" activeKey={showcaseCategoryFilter} className="gap-1.5 scrollbar-none">
              {(
                [
                  { id: "all", label: "Semua Kategori" },
                  { id: "lomba", label: "🏆 Pemenang Lomba" },
                  { id: "karya", label: "💻 Karya & Inovasi" },
                  { id: "magang", label: "💼 Magang & MSIB" },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={showcaseCategoryFilter === cat.id}
                  onClick={() => setShowcaseCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-none text-xs font-semibold transition-colors shrink-0 cursor-pointer uppercase tracking-wider ${
                    showcaseCategoryFilter === cat.id
                      ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001438] font-bold"
                      : "bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </FilterChipsRow>
            </div>

            <div className="relative w-full md:w-64 shrink-0">
              <MagnifyingGlass className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={showcaseSearch}
                onChange={(e) => setShowcaseSearch(e.target.value)}
                placeholder="Cari prestasi di showcase..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-none border border-[#00296E]/20 dark:border-white/20 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
              />
            </div>
          </div>

          {!canPublish && (
            <div className="p-3 bg-blue-50/70 dark:bg-sky-950/30 border border-blue-100 dark:border-sky-500/20 rounded-none flex items-center gap-2.5 text-xs text-blue-800 dark:text-sky-300">
              <Sparkle className="w-4 h-4 text-[#0094E0] dark:text-[#38BDF8] shrink-0" />
              <span>
                <strong>Mode Kontributor:</strong> Anda dapat meninjau galeri karya yang telah dipublikasikan. Untuk mengajukan karya baru, silakan ajukan melalui tab <em>Submisi Mahasiswa</em> untuk disetujui oleh tim Medkominfo.
              </span>
            </div>
          )}

          {/* Grid Kartu Showcase */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {loadingShowcase ? (
              <div className="col-span-full py-12 text-center text-xs text-slate-400">
                <Spinner className="w-6 h-6 animate-spin mx-auto text-[#0094E0] dark:text-[#38BDF8] mb-2" />
                <span>Memuat data galeri showcase...</span>
              </div>
            ) : filteredShowcase.length === 0 ? (
              <div className="col-span-full py-12 text-center text-xs text-slate-400 bg-white dark:bg-[#001438] rounded-none border border-[#00296E]/20 dark:border-white/10">
                <Trophy className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                <p className="font-semibold text-slate-600 dark:text-slate-300">Tidak ada karya yang sesuai filter.</p>
              </div>
            ) : (
              filteredShowcase.map((item) => (
                <div
                  key={item.id}
                  className="bg-white dark:bg-[#001438] rounded-none border border-[#00296E]/20 dark:border-white/10 shadow-none overflow-hidden flex flex-col justify-between hover:border-[#00296E] dark:hover:border-[#38BDF8] transition-all"
                >
                  {/* Foto Thumbnail */}
                  <div className="relative aspect-[16/9] w-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=800&auto=format&fit=crop";
                      }}
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1">
                      <span
                        className={`px-2 py-0.5 rounded-none text-[9px] font-bold uppercase tracking-wider text-white shadow-none font-mono ${
                          item.category === "lomba"
                            ? "bg-amber-500"
                            : item.category === "karya"
                            ? "bg-[#0094E0]"
                            : "bg-emerald-600"
                        }`}
                      >
                        {item.categoryLabel}
                      </span>
                    </div>

                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                      {/* Featured Star Toggle */}
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(item)}
                        className={`p-1.5 rounded-none backdrop-blur-md shadow-none transition-colors cursor-pointer max-lg:flex max-lg:items-center max-lg:justify-center max-lg:min-w-10 max-lg:min-h-10 ${
                          item.featured
                            ? "bg-amber-400 text-amber-950"
                            : "bg-black/40 hover:bg-black/60 text-white"
                        }`}
                        title={item.featured ? "Hapus dari Unggulan" : "Tandai sebagai Unggulan"}
                      >
                        <Star className={`w-3.5 h-3.5 ${item.featured ? "fill-amber-950" : ""}`} />
                      </button>
                    </div>

                    <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] text-white font-semibold drop-shadow-sm font-mono">
                      <span className="bg-black/60 px-2 py-0.5 rounded-none backdrop-blur-xs">
                        {item.badge}
                      </span>
                      {item.level && (
                        <span className="bg-black/60 px-2 py-0.5 rounded-none backdrop-blur-xs">
                          {item.level}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Info Konten */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                        <Users className="w-3 h-3 text-[#0094E0] dark:text-[#38BDF8]" />
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{item.studentName}</span>
                        <span>&bull;</span>
                        <span>Angk. {item.batch}</span>
                      </div>

                      <h4 className="text-xs sm:text-sm font-bold text-[#00296E] dark:text-white line-clamp-2 leading-snug">
                        {item.title}
                      </h4>

                      <div className="mt-1 text-[11px] text-[#0094E0] dark:text-[#38BDF8] font-medium flex items-center gap-1">
                        <Buildings className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.organizerOrCompany}</span>
                      </div>

                      <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {/* Footer Kartu & Aksi Edit / Hapus */}
                    <div className="mt-4 pt-3 border-t border-[#00296E]/15 dark:border-white/10 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-400 font-mono">
                        ❤️ {item.likes} apresiasi
                      </span>

                      {canEdit ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingShowcase(item)}
                            className="p-1.5 rounded-none border border-[#00296E]/20 dark:border-white/20 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer max-lg:flex max-lg:items-center max-lg:justify-center max-lg:min-w-10 max-lg:min-h-10"
                            title="Edit Karya/Prestasi"
                          >
                            <NotePencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowcaseToDelete(item)}
                            className="p-1.5 rounded-none border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer max-lg:flex max-lg:items-center max-lg:justify-center max-lg:min-w-10 max-lg:min-h-10"
                            title="Hapus dari Showcase"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium px-2 py-0.5 rounded-none bg-slate-100 dark:bg-white/10">
                          Terkurasi Medkominfo
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 1: DETAIL SUBMISI MAHASISWA */}
      {/* =================================================================== */}
      {selectedSubmisi && (
        <DashboardModal
          open
          onClose={() => setSelectedSubmisi(null)}
          size="xl"
          title={selectedSubmisi.title}
          subtitle="Detail Pengajuan Mahasiswa"
          footer={
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedSubmisi(null)}
                className="px-4 py-2 rounded-none bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-white/15 transition-colors border border-slate-200 dark:border-white/10 cursor-pointer disabled:opacity-50 max-lg:min-h-10"
              >
                Tutup
              </button>

              <div className="flex flex-wrap items-center gap-2">
            {canPublish && selectedSubmisi.status === "pending" && (
              <button
                type="button"
                onClick={() => {
                  const item = selectedSubmisi;
                  setSelectedSubmisi(null);
                  setSubmisiToReject(item);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none border border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-bold transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Tolak Pengajuan</span>
              </button>
            )}
            {canPublish && selectedSubmisi.status !== "approved" && (
              <button
                type="button"
                onClick={() => {
                  const item = selectedSubmisi;
                  setSelectedSubmisi(null);
                  openApproveModal(item);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-none bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-none cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Setujui & Terbitkan</span>
              </button>
            )}
            {!canPublish && (
              <span className="text-xs text-slate-400 italic">
                Kurasi & persetujuan dilakukan oleh Medkominfo.
              </span>
            )}
              </div>
            </div>
          }
        >
          <div className="space-y-3 max-lg:space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 max-lg:gap-4 max-lg:p-4 max-lg:[&>div>span:first-child]:mb-1 bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 rounded-none [&>div]:min-w-0">
              <div>
                <span className="text-slate-400 dark:text-slate-400 block text-[10px]">Nama Pengaju:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedSubmisi.studentName}</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-slate-400 block text-[10px]">NIM & Angkatan:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedSubmisi.nim} ({selectedSubmisi.batch})</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-slate-400 block text-[10px]">Kontak WhatsApp/Email:</span>
                <span className="block break-all font-bold text-[#00296E] dark:text-[#38BDF8]">{selectedSubmisi.contact}</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-slate-400 block text-[10px]">Kategori & Tingkat:</span>
                <span className="font-bold capitalize text-slate-800 dark:text-slate-200">
                  {selectedSubmisi.category} &bull; {selectedSubmisi.level || "Nasional"}
                </span>
              </div>
              {selectedSubmisi.teamMembers && (
                <div className="sm:col-span-2">
                  <span className="text-slate-400 dark:text-slate-400 block text-[10px]">Anggota Tim:</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">{selectedSubmisi.teamMembers}</span>
                </div>
              )}
            </div>

            <div>
              <span className="text-slate-400 dark:text-slate-400 block text-[10px] font-bold uppercase">
                Penyelenggara / Mitra Perusahaan:
              </span>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 max-lg:mt-2">{selectedSubmisi.organizerOrCompany}</p>
            </div>

            <div>
              <span className="text-slate-400 dark:text-slate-400 block text-[10px] font-bold uppercase">
                Deskripsi Inovasi / Capaian:
              </span>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5 max-lg:mt-2 whitespace-pre-line bg-slate-50 dark:bg-white/5 p-3 max-lg:p-4 rounded-none border border-[#00296E]/15 dark:border-white/10">
                {selectedSubmisi.description}
              </p>
            </div>

            <div className="space-y-1.5 max-lg:space-y-2 pt-2 max-lg:pt-0">
              <span className="text-slate-400 dark:text-slate-400 block text-[10px] font-bold uppercase">
                Tautan Bukti & Demo:
              </span>
              <div className="flex flex-wrap gap-2">
                {!selectedSubmisi.proofUrl && !selectedSubmisi.linkDemoOrRepo && (
                  <p className="text-slate-500 dark:text-slate-400 italic">Tidak ada tautan yang dilampirkan.</p>
                )}
                {selectedSubmisi.proofUrl && (
                  <a
                    href={selectedSubmisi.proofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800 font-semibold text-xs hover:bg-blue-100 dark:hover:bg-blue-900/50"
                  >
                    <ArrowSquareOut className="w-3.5 h-3.5" />
                    <span>Buka Bukti Sertifikat / Dokumen</span>
                  </a>
                )}
                {selectedSubmisi.linkDemoOrRepo && (
                  <a
                    href={selectedSubmisi.linkDemoOrRepo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 font-semibold text-xs hover:bg-slate-200 dark:hover:bg-white/15"
                  >
                    <LinkSimple className="w-3.5 h-3.5" />
                    <span>Buka Tautan Demo / Repository</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </DashboardModal>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: KONFIRMASI SETUJUI & TERBITKAN KE SHOWCASE */}
      {/* =================================================================== */}
      {approveModalSubmisi && (
        <DashboardModal
          open
          onClose={() => setApproveModalSubmisi(null)}
          busy={isProcessing}
          title="Setujui & Terbitkan ke Apresia-SI"
          subtitle="Konfirmasi Publikasi Showcase"
          footer={
            <>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setApproveModalSubmisi(null)}
                className="px-4 py-2 rounded-none bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-white/15 transition-colors border border-slate-200 dark:border-white/10 cursor-pointer disabled:opacity-50 max-lg:min-h-10"
              >
                Batal
              </button>
              <button
                type="submit"
                form="apresiasi-approve-form"
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-none bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-none transition-all disabled:opacity-50 cursor-pointer max-lg:min-h-10"
              >
                {isProcessing ? (
                  <Spinner className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 stroke-[3]" />
                )}
                <span>Terbitkan Sekarang</span>
              </button>
            </>
          }
        >
          <form id="apresiasi-approve-form" onSubmit={handleConfirmApproveAndPublish} className="space-y-4 text-xs">
          <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-none space-y-1">
            <span className="font-bold text-emerald-900 dark:text-emerald-300 block">Karya yang Disetujui:</span>
            <p className="text-emerald-800 dark:text-emerald-200 font-semibold">{approveModalSubmisi.title}</p>
            <p className="text-emerald-700 dark:text-emerald-400 text-[11px]">
              Oleh: {approveModalSubmisi.studentName} ({approveModalSubmisi.nim}) &bull; Angk. {approveModalSubmisi.batch}
            </p>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
              Label Badge Tampilan di Kartu <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={approveCustomBadge}
              onChange={(e) => setApproveCustomBadge(e.target.value)}
              placeholder="Contoh: Juara 1 Nasional / MSIB Batch 6"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
            <span className="text-[10px] text-slate-400 dark:text-slate-400 mt-0.5 block">
              Badge ini akan langsung tampil di pojok kanan atas foto kartu galeri.
            </span>
          </div>

          {/* Unggah Foto Banner / Dokumentasi Showcase */}
          <ApresiasiImageUpload
            label="Foto Banner / Dokumentasi Showcase"
            image={approveCustomImage}
            onChange={setApproveCustomImage}
            slugHint={approveModalSubmisi.title}
            required
          />
          </form>
        </DashboardModal>
      )}

      {/* =================================================================== */}
      {/* MODAL 3: TAMBAH ATAU EDIT KARYA DI GALERI SHOWCASE */}
      {/* =================================================================== */}
      {(isAddShowcaseOpen || editingShowcase) && (
        <ShowcaseFormModal
          initialItem={editingShowcase}
          onClose={() => {
            setIsAddShowcaseOpen(false);
            setEditingShowcase(null);
          }}
          onSuccess={(msg) => {
            showToast(msg);
            setIsAddShowcaseOpen(false);
            setEditingShowcase(null);
            fetchShowcase();
          }}
        />
      )}

      {/* =================================================================== */}
      {/* MODAL 4: KONFIRMASI HAPUS SHOWCASE */}
      {/* =================================================================== */}
      {showcaseToDelete && (
        <DashboardModal
          open
          onClose={() => setShowcaseToDelete(null)}
          variant="konfirmasi"
          size="sm"
          busy={isProcessing}
          icon={<Trash className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
          title="Hapus Prestasi dari Showcase?"
          footer={
            <>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setShowcaseToDelete(null)}
                className="px-4 py-2 rounded-none bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-white/15 transition-colors border border-slate-200 dark:border-white/10 cursor-pointer disabled:opacity-50 max-lg:min-h-10"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmDeleteShowcase}
                className="px-4 py-2 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-none flex items-center gap-1.5 cursor-pointer disabled:opacity-50 max-lg:min-h-10"
              >
                {isProcessing ? (
                  <>
                    <Spinner className="w-3.5 h-3.5 animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash className="w-3.5 h-3.5" />
                    <span>Ya, Hapus</span>
                  </>
                )}
              </button>
            </>
          }
        >
          <div className="text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
            Anda akan menghapus karya berikut dari galeri publik Apresia-SI:
          </p>

          <div className="mt-4 p-3.5 rounded-none bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 text-left space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-none border border-amber-200 dark:border-amber-800/50 inline-block">
              {showcaseToDelete.badge}
            </span>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              {showcaseToDelete.title}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Oleh: <strong className="text-slate-700 dark:text-slate-300">{showcaseToDelete.studentName}</strong> (Angk. {showcaseToDelete.batch})
            </p>
          </div>

          <div className="mt-3.5 p-2.5 rounded-none bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[11px] font-medium text-left">
            Item ini tidak akan tampil lagi di halaman publik /apresiasi.
          </div>
          </div>
        </DashboardModal>
      )}

      {/* =================================================================== */}
      {/* MODAL 5: KONFIRMASI TOLAK SUBMISI */}
      {/* =================================================================== */}
      {submisiToReject && (
        <DashboardModal
          open
          onClose={() => setSubmisiToReject(null)}
          variant="konfirmasi"
          size="sm"
          busy={isProcessing}
          icon={<XCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
          title="Tolak Pengajuan Prestasi?"
          footer={
            <>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setSubmisiToReject(null)}
                className="px-4 py-2 rounded-none bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-white/15 transition-colors border border-slate-200 dark:border-white/10 cursor-pointer disabled:opacity-50 max-lg:min-h-10"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmRejectSubmisi}
                className="px-4 py-2 rounded-none bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-none flex items-center gap-1.5 cursor-pointer disabled:opacity-50 max-lg:min-h-10"
              >
                {isProcessing ? (
                  <>
                    <Spinner className="w-3.5 h-3.5 animate-spin" />
                    <span>Menolak...</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tolak Pengajuan</span>
                  </>
                )}
              </button>
            </>
          }
        >
          <div className="text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
            Pengajuan ini tidak akan diterbitkan ke showcase dan statusnya akan diubah menjadi &quot;Ditolak&quot;:
          </p>

          <div className="mt-4 p-3.5 rounded-none bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 text-left space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 capitalize">
              Kategori: {submisiToReject.category}
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              {submisiToReject.title}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Pengaju: <strong className="text-slate-700 dark:text-slate-300">{submisiToReject.studentName}</strong> ({submisiToReject.nim})
            </p>
          </div>
          </div>
        </DashboardModal>
      )}

      {/* =================================================================== */}
      {/* MODAL 6: KONFIRMASI HAPUS SUBMISI */}
      {/* =================================================================== */}
      {submisiToDelete && (
        <DashboardModal
          open
          onClose={() => setSubmisiToDelete(null)}
          variant="konfirmasi"
          size="sm"
          busy={isProcessing}
          icon={<Trash className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
          title="Hapus Data Pengajuan?"
          footer={
            <>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setSubmisiToDelete(null)}
                className="px-4 py-2 rounded-none bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-white/15 transition-colors border border-slate-200 dark:border-white/10 cursor-pointer disabled:opacity-50 max-lg:min-h-10"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmDeleteSubmisi}
                className="px-4 py-2 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-none flex items-center gap-1.5 cursor-pointer disabled:opacity-50 max-lg:min-h-10"
              >
                {isProcessing ? (
                  <>
                    <Spinner className="w-3.5 h-3.5 animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash className="w-3.5 h-3.5" />
                    <span>Hapus Permanen</span>
                  </>
                )}
              </button>
            </>
          }
        >
          <div className="text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
            Data submisi berikut akan dihapus secara permanen dari sistem database:
          </p>

          <div className="mt-4 p-3.5 rounded-none bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 text-left space-y-1">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              {submisiToDelete.title}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Oleh: <strong className="text-slate-700 dark:text-slate-300">{submisiToDelete.studentName}</strong> ({submisiToDelete.nim})
            </p>
          </div>
          </div>
        </DashboardModal>
      )}
    </div>
  );
}

// Sub-komponen Unggah Foto Apresiasi (Storage Supabase + Canvas Compression + Fallback)
function ApresiasiImageUpload({
  label = "Foto Dokumentasi / Banner",
  image,
  onChange,
  slugHint = "karya",
  required = true,
}: {
  label?: string;
  image: string;
  onChange: (val: string) => void;
  slugHint?: string;
  required?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlField, setShowUrlField] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setStatusWithTimeout = (
    type: "success" | "error",
    text: string,
    durationMs = 3500
  ) => {
    setUploadStatus({ type, text });
    if (durationMs > 0) {
      setTimeout(() => {
        setUploadStatus((prev) => (prev?.text === text ? null : prev));
      }, durationMs);
    }
  };

  const processAndUpload = async (file: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setStatusWithTimeout("error", "Hanya berkas gambar (JPG, PNG, WebP) yang diperbolehkan.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setStatusWithTimeout("error", "Ukuran berkas maksimal 5MB.");
      return;
    }

    setUploading(true);
    setUploadStatus(null);

    try {
      // 1. Kompresi gambar client-side dengan Canvas HTML5 (sisi terpanjang 1920px, JPEG 0.85)
      const { optimizedBlob, base64Url } = await new Promise<{
        optimizedBlob: Blob;
        base64Url: string;
      }>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = document.createElement("img");
          img.onload = () => {
            const maxW = 1920;
            const maxH = 1920;
            let width = img.width;
            let height = img.height;

            if (width > maxW) {
              height = Math.round((height * maxW) / width);
              width = maxW;
            }
            if (height > maxH) {
              width = Math.round((width * maxH) / height);
              height = maxH;
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              resolve({
                optimizedBlob: file,
                base64Url: (e.target?.result as string) || "",
              });
              return;
            }

            ctx.drawImage(img, 0, 0, width, height);
            const b64 = canvas.toDataURL("image/jpeg", 0.85);
            canvas.toBlob(
              (blob) => {
                resolve({
                  optimizedBlob: blob || file,
                  base64Url: b64,
                });
              },
              "image/jpeg",
              0.85
            );
          };
          img.onerror = reject;
          img.src = (e.target?.result as string) || "";
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Tampilkan pratinjau instan langsung di UI
      onChange(base64Url);

      // 2. Unggah ke Supabase Storage (bucket 'foto-berita' dengan fallback ke 'foto-pengurus')
      const cleanSlug = slugify(slugHint || "showcase") || "showcase";
      const filePath = `apresiasi_${cleanSlug}_${Date.now()}.jpg`;

      let uploadedUrl = "";
      try {
        const { data, error } = await supabase.storage
          .from("foto-berita")
          .upload(filePath, optimizedBlob, {
            contentType: "image/jpeg",
            cacheControl: "3600",
            upsert: true,
          });

        if (!error && data) {
          const { data: pubData } = supabase.storage
            .from("foto-berita")
            .getPublicUrl(filePath);
          uploadedUrl = pubData?.publicUrl || "";
        } else {
          // Fallback ke bucket foto-pengurus
          const { data: pData, error: pError } = await supabase.storage
            .from("foto-pengurus")
            .upload(`apresiasi_${filePath}`, optimizedBlob, {
              contentType: "image/jpeg",
              cacheControl: "3600",
              upsert: true,
            });
          if (!pError && pData) {
            const { data: pubData } = supabase.storage
              .from("foto-pengurus")
              .getPublicUrl(`apresiasi_${filePath}`);
            uploadedUrl = pubData?.publicUrl || "";
          }
        }
      } catch (storageErr) {
        console.warn("Catatan upload storage apresiasi (fallback ke base64):", storageErr);
      }

      if (uploadedUrl) {
        onChange(uploadedUrl);
        setStatusWithTimeout("success", "Foto dokumentasi berhasil diunggah ke Supabase Storage!");
      } else {
        setStatusWithTimeout("success", "Foto berhasil diproses & siap disimpan!");
      }
    } catch (err) {
      console.error("Gagal memproses upload foto apresiasi:", err);
      setStatusWithTimeout("error", "Gagal memproses berkas foto.");
    } finally {
      setUploading(false);
      setIsDragging(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-slate-700 dark:text-slate-300 font-bold text-xs">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setShowUrlField(!showUrlField)}
          className="text-[11px] font-semibold text-[#0094E0] dark:text-[#38BDF8] hover:underline cursor-pointer"
        >
          {showUrlField ? "Sembunyikan Input URL" : "Input URL Manual"}
        </button>
      </div>

      {/* Input File Tersembunyi */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            processAndUpload(file);
          }
          e.target.value = "";
        }}
      />

      {image ? (
        /* Pratinjau Foto Terpasang */
        <div className="relative rounded-none border border-[#00296E]/20 dark:border-white/10 overflow-hidden bg-slate-100 dark:bg-black/30 group">
          <div className="relative w-full aspect-[16/8] sm:aspect-[16/7] overflow-hidden bg-slate-200 dark:bg-slate-900">
            <img
              src={image}
              alt="Preview Dokumentasi"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src =
                  "https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=800&auto=format&fit=crop";
              }}
            />

            {/* Status Badge */}
            <div className="absolute top-2.5 left-2.5 bg-[#00296E]/90 dark:bg-[#001438]/90 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-none border border-white/20 flex items-center gap-1.5">
              <CheckCircle className="w-3 h-3 text-emerald-400" />
              <span>Foto Siap Ditampilkan</span>
            </div>

            {/* Desktop Overlay Actions */}
            <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-3">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-none bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 border border-slate-300 shadow-none"
              >
                <UploadSimple className="w-3.5 h-3.5 text-[#0094E0]" />
                <span>Ganti Foto</span>
              </button>
              <button
                type="button"
                onClick={() => onChange("")}
                className="px-3 py-1.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-none"
              >
                <Trash className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            </div>
          </div>

          {/* Tombol Aksi Mobile */}
          <div className="flex sm:hidden items-center justify-between p-2 bg-white dark:bg-[#001438] border-t border-[#00296E]/15 dark:border-white/10">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="text-xs font-bold text-[#0094E0] dark:text-[#38BDF8] flex items-center gap-1 py-1 px-2 cursor-pointer disabled:opacity-50"
            >
              <UploadSimple className="w-3.5 h-3.5" />
              <span>Ganti Foto</span>
            </button>
            <button
              type="button"
              onClick={() => onChange("")}
              className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 py-1 px-2 cursor-pointer"
            >
              <Trash className="w-3.5 h-3.5" />
              <span>Hapus Foto</span>
            </button>
          </div>

          {/* Overlay Animasi Loading */}
          {uploading && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center text-white text-xs font-bold gap-2">
              <ArrowsClockwise className="w-6 h-6 animate-spin text-sky-300" />
              <span>Sedang mengompresi & mengunggah foto...</span>
            </div>
          )}
        </div>
      ) : (
        /* Area Dropzone Unggah Foto */
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) {
              processAndUpload(file);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-none border border-dashed p-6 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 ${
            isDragging
              ? "border-[#0094E0] bg-sky-50/80 dark:bg-sky-950/30"
              : "border-[#00296E]/20 dark:border-white/15 hover:border-[#0094E0] bg-slate-50 dark:bg-white/5"
          }`}
        >
          <div className="w-10 h-10 rounded-none bg-sky-50 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shadow-none">
            <UploadSimple className="w-5 h-5 text-[#0094E0] dark:text-[#38BDF8]" />
          </div>

          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {uploading ? "Sedang memproses foto..." : "Klik atau seret (drag & drop) berkas foto ke sini"}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-400 mt-0.5">
              Format: PNG, JPG, JPEG, atau WebP (maks. 5MB, otomatis dikompresi)
            </p>
          </div>

          <button
            type="button"
            disabled={uploading}
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="mt-1 px-3.5 py-1.5 rounded-none bg-[#00296E] dark:bg-[#38BDF8] hover:bg-[#001f54] dark:hover:bg-[#0284C7] text-white dark:text-[#001740] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-none"
          >
            <UploadSimple className="w-3.5 h-3.5 text-sky-300 dark:text-[#001740]" />
            <span>{uploading ? "Memproses..." : "Pilih Foto dari Perangkat"}</span>
          </button>

          {uploading && (
            <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 rounded-none flex flex-col items-center justify-center gap-2">
              <ArrowsClockwise className="w-6 h-6 animate-spin text-[#00296E] dark:text-[#38BDF8]" />
              <span className="text-xs font-bold text-slate-800 dark:text-white">
                Mengompresi & mengunggah gambar...
              </span>
            </div>
          )}
        </div>
      )}

      {/* Banner Notifikasi Status Upload */}
      {uploadStatus && (
        <div
          className={`p-2 rounded-none text-[11px] flex items-center gap-1.5 ${
            uploadStatus.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300"
          }`}
        >
          {uploadStatus.type === "success" ? (
            <CheckCircle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <WarningCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{uploadStatus.text}</span>
        </div>
      )}

      {/* Field Input URL Manual (Opsional / Toggle) */}
      {showUrlField && (
        <div className="mt-2 pt-2 border-t border-[#00296E]/10 dark:border-white/10 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Atau tempel tautan gambar langsung (URL):
            </span>
            <button
              type="button"
              onClick={() =>
                onChange(
                  "https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=800&auto=format&fit=crop"
                )
              }
              className="text-[10px] text-[#0094E0] dark:text-[#38BDF8] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Sparkle className="w-3 h-3" />
              <span>Gunakan Foto Contoh</span>
            </button>
          </div>
          <input
            type="url"
            value={image}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://images.unsplash.com/... atau tautan gambar langsung"
            className="w-full px-3 py-1.5 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
          />
        </div>
      )}
    </div>
  );
}

// Sub-komponen Modal Form Tambah/Edit Showcase
function ShowcaseFormModal({
  initialItem,
  onClose,
  onSuccess,
}: {
  initialItem: ApresiasiItem | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const isEditing = Boolean(initialItem);
  const [category, setCategory] = useState<ApresiasiCategory>(initialItem?.category || "lomba");
  const [title, setTitle] = useState(initialItem?.title || "");
  const [badge, setBadge] = useState(initialItem?.badge || "Juara 1 Nasional");
  const [studentName, setStudentName] = useState(initialItem?.studentName || "");
  const [teamMembers, setTeamMembers] = useState(initialItem?.teamMembers || "");
  const [nim, setNim] = useState(initialItem?.nim || "");
  const [batch, setBatch] = useState(initialItem?.batch || "2024");
  const [organizerOrCompany, setOrganizerOrCompany] = useState(initialItem?.organizerOrCompany || "");
  const [level, setLevel] = useState<"Kampus" | "Regional" | "Nasional" | "Internasional">(
    (initialItem?.level as "Kampus" | "Regional" | "Nasional" | "Internasional") || "Nasional"
  );
  const [description, setDescription] = useState(initialItem?.description || "");
  const [fullStory, setFullStory] = useState(initialItem?.fullStory || "");
  const [mentorOrLecturer, setMentorOrLecturer] = useState(initialItem?.mentorOrLecturer || "");
  const [image, setImage] = useState(
    initialItem?.image ||
      "https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=800&auto=format&fit=crop"
  );
  const [liveUrl, setLiveUrl] = useState(initialItem?.liveUrl || "");
  const [githubUrl, setGithubUrl] = useState(initialItem?.githubUrl || "");
  const [proofUrl, setProofUrl] = useState(initialItem?.proofUrl || "");
  const [featured, setFeatured] = useState(initialItem?.featured ?? false);

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image.trim()) {
      alert("Foto dokumentasi / banner wajib diunggah atau diisi.");
      return;
    }
    setSaving(true);

    try {
      if (isEditing && initialItem) {
        const res = await updateApresiasiShowcase(initialItem.id, {
          category,
          title: title.trim(),
          badge: badge.trim(),
          studentName: studentName.trim(),
          teamMembers: teamMembers.trim() || undefined,
          nim: nim.trim() || undefined,
          batch,
          organizerOrCompany: organizerOrCompany.trim(),
          level,
          description: description.trim(),
          fullStory: fullStory.trim() || undefined,
          mentorOrLecturer: mentorOrLecturer.trim() || undefined,
          image: image.trim(),
          liveUrl: liveUrl.trim() || undefined,
          githubUrl: githubUrl.trim() || undefined,
          proofUrl: proofUrl.trim() || undefined,
          featured,
        });
        onSuccess(res.message);
      } else {
        const res = await createApresiasiShowcase({
          category,
          title: title.trim(),
          badge: badge.trim(),
          studentName: studentName.trim(),
          teamMembers: teamMembers.trim() || undefined,
          nim: nim.trim() || undefined,
          batch,
          organizerOrCompany: organizerOrCompany.trim(),
          level,
          description: description.trim(),
          fullStory: fullStory.trim() || undefined,
          mentorOrLecturer: mentorOrLecturer.trim() || undefined,
          image: image.trim(),
          liveUrl: liveUrl.trim() || undefined,
          githubUrl: githubUrl.trim() || undefined,
          proofUrl: proofUrl.trim() || undefined,
          featured,
          categoryLabel:
            category === "lomba"
              ? "Juara Lomba"
              : category === "magang"
              ? "Magang & MSIB"
              : "Karya Aplikasi",
        });
        onSuccess(res.message);
      }
    } catch (err) {
      console.error("Gagal simpan item showcase:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardModal
      open
      onClose={onClose}
      size="2xl"
      busy={saving}
      title={isEditing ? initialItem?.title : "Formulir Showcase Apresia-SI"}
      subtitle={isEditing ? "Perbarui Prestasi" : "Tambah Karya / Prestasi Baru"}
      footer={
        <>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 rounded-none bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-white/15 transition-colors border border-slate-200 dark:border-white/10 cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="apresiasi-showcase-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-none bg-[#00296E] dark:bg-[#38BDF8] hover:bg-[#001f52] dark:hover:bg-[#0284C7] text-white dark:text-[#001740] font-bold text-xs shadow-none transition-all disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Spinner className="w-4 h-4 animate-spin text-white dark:text-[#001740]" />
            ) : (
              <Check className="w-4 h-4 text-[#38BDF8] dark:text-[#001740]" />
            )}
            <span>{isEditing ? "Simpan Perubahan" : "Terbitkan ke Galeri"}</span>
          </button>
        </>
      }
    >
      <form id="apresiasi-showcase-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* Kategori */}
        <div>
          <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
            Kategori Showcase <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setCategory("lomba")}
              className={`py-2 px-3 rounded-none border text-center font-bold cursor-pointer transition-colors ${
                category === "lomba"
                  ? "bg-[#00296E] text-white border-[#00296E] dark:bg-[#38BDF8] dark:text-[#001740] dark:border-[#38BDF8]"
                  : "bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10"
              }`}
            >
              🏆 Pemenang Lomba
            </button>
            <button
              type="button"
              onClick={() => setCategory("karya")}
              className={`py-2 px-3 rounded-none border text-center font-bold cursor-pointer transition-colors ${
                category === "karya"
                  ? "bg-[#00296E] text-white border-[#00296E] dark:bg-[#38BDF8] dark:text-[#001740] dark:border-[#38BDF8]"
                  : "bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10"
              }`}
            >
              💻 Karya & Inovasi
            </button>
            <button
              type="button"
              onClick={() => setCategory("magang")}
              className={`py-2 px-3 rounded-none border text-center font-bold cursor-pointer transition-colors ${
                category === "magang"
                  ? "bg-[#00296E] text-white border-[#00296E] dark:bg-[#38BDF8] dark:text-[#001740] dark:border-[#38BDF8]"
                  : "bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10"
              }`}
            >
              💼 Magang & MSIB
            </button>
          </div>
        </div>

        {/* Judul & Badge */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
              Judul Capaian / Karya <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Juara 1 UI/UX Hackathon"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
              Badge / Teks Label <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="Contoh: Juara 1 Nasional / MSIB Batch 6"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
        </div>

        {/* Nama Mahasiswa / Tim & NIM */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
              Nama Mahasiswa / Ketua <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Contoh: Muhammad Fadhil"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">NIM (Opsional)</label>
            <input
              type="text"
              value={nim}
              onChange={(e) => setNim(e.target.value)}
              placeholder="231150002"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
        </div>

        {/* Angkatan & Anggota Tim */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Angkatan</label>
            <select
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            >
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Anggota Tim (Opsional)</label>
            <input
              type="text"
              value={teamMembers}
              onChange={(e) => setTeamMembers(e.target.value)}
              placeholder="Anindya Putri, Zahra Salsabila"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
        </div>

        {/* Penyelenggara / Mitra & Tingkat */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
              Penyelenggara / Tempat Magang <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={organizerOrCompany}
              onChange={(e) => setOrganizerOrCompany(e.target.value)}
              placeholder="Contoh: Kemendikbudristek / Bank Mandiri"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Tingkat Prestasi</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as "Kampus" | "Regional" | "Nasional" | "Internasional")}
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            >
              <option value="Kampus">Kampus</option>
              <option value="Regional">Regional</option>
              <option value="Nasional">Nasional</option>
              <option value="Internasional">Internasional</option>
            </select>
          </div>
        </div>

        {/* Gambar Banner / Unggah Dokumentasi */}
        <ApresiasiImageUpload
          label="Foto Dokumentasi / Banner"
          image={image}
          onChange={setImage}
          slugHint={title || studentName || "karya"}
          required
        />

        {/* Deskripsi Singkat */}
        <div>
          <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
            Deskripsi Singkat (Tampil di Kartu) <span className="text-red-500">*</span>
          </label>
          <textarea
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ringkasan prestasi atau karya dalam 1-2 kalimat..."
            className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs resize-none"
          />
        </div>

        {/* Cerita Lengkap & Dosen Pembina */}
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
              Cerita Lengkap / Kisah Inovasi (Tampil di Modal Detail)
            </label>
            <textarea
              rows={3}
              value={fullStory}
              onChange={(e) => setFullStory(e.target.value)}
              placeholder="Latar belakang inovasi, teknologi yang digunakan, serta dampak pencapaian..."
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs resize-none"
            />
          </div>
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Dosen Pembimbing / Lab (Opsional)</label>
            <input
              type="text"
              value={mentorOrLecturer}
              onChange={(e) => setMentorOrLecturer(e.target.value)}
              placeholder="Contoh: Dosen Pembina HIMASI / Laboratorium Komputasi"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
        </div>

        {/* Tautan Live, GitHub & Bukti */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Live Demo URL</label>
            <input
              type="url"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">GitHub Repo URL</label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Bukti / Sertifikat URL</label>
            <input
              type="text"
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="Link Drive / dokumen"
              className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] text-xs"
            />
          </div>
        </div>

        {/* Toggle Featured */}
        <div className="pt-2 flex items-center gap-2">
          <input
            type="checkbox"
            id="featured-check"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="rounded-none text-[#00296E] dark:text-[#38BDF8] focus:ring-[#00296E]"
          />
          <label htmlFor="featured-check" className="font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
            Tandai sebagai Karya Unggulan (Featured) di Galeri
          </label>
        </div>
      </form>
    </DashboardModal>
  );
}

