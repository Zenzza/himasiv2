"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Caveat } from "next/font/google";
import {
  BookOpen,
  CalendarBlank,
  MagnifyingGlass,
  Sparkle,
  CheckCircle,
  WarningCircle,
  Info,
  X,
  ArrowCounterClockwise,
  Clock,
} from "@phosphor-icons/react";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import FilterChipsRow from "@/components/dashboard/ui/filter-chips-row";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import DashboardMetricStrip, { type MetricItem } from "@/components/dashboard/ui/dashboard-metric-strip";
import {
  type ContentPlanItem,
  type ContentPlanInput,
  type PlatformKonten,
  PLATFORM_OPTIONS,
  getProgressForStatus,
  getStatusForProgress,
} from "@/lib/types/content-planner";
import {
  getContentPlans,
  createContentPlan,
  updateContentPlan,
  deleteContentPlan,
  toggleContentPlanDone,
  subscribeToContentPlans,
  isSupabaseConfigured,
  resetContentPlansStorageToDefault,
} from "@/lib/supabase/content-planner";
import { recordAuditLog } from "@/lib/supabase/audit-log";
import { formatDateToYYYYMMDD } from "@/lib/utils/calendar-week";
import {
  gabungKonten,
  hitungAngka,
  kontenPerTanggal,
  rentangTahun,
  ringkasBulan,
  saringKonten,
} from "@/lib/utils/content-planner-tampilan";
import { type UserRole, canAccessTab } from "@/lib/types/auth";
import { BukuMinggu } from "@/components/dashboard/content-planner/buku-minggu";
import { IkonPlatform } from "@/components/dashboard/content-planner/ikon-platform";
import { KalenderDinding } from "@/components/dashboard/content-planner/kalender-dinding";
import { PanelHari } from "@/components/dashboard/content-planner/panel-hari";
import gaya from "@/components/dashboard/content-planner/content-planner.module.css";
import { ContentModal } from "@/components/dashboard/content-planner/content-modal";

// Tulisan tangan di kalender, hanya dimuat bersama halaman ini
const caveat = Caveat({ subsets: ["latin"], variable: "--font-tulis", preload: false });

export interface ContentPlannerManagerProps {
  currentUserRole?: UserRole;
  currentUserName?: string;
}

export default function ContentPlannerManager({
  currentUserRole = "medkominfo",
  currentUserName = "Tim Medkominfo",
}: ContentPlannerManagerProps) {
  const actorName = currentUserName || (currentUserRole === "super_admin" ? "Super Admin" : "Tim Medkominfo");
  // Wewenang role: Seluruh pengurus aktif di dashboard memiliki akses kolaborasi penuh secara realtime
  const canManage = canAccessTab(currentUserRole, "content-planner");

  // Data utama & Loading State
  const [plans, setPlans] = useState<ContentPlanItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [gagalMuat, setGagalMuat] = useState<boolean>(false);
  const [menyimpan, setMenyimpan] = useState<ReadonlySet<string>>(new Set());
  const [isRealtimeActive, setIsRealtimeActive] = useState<boolean>(() => isSupabaseConfigured());

  // Filter State
  const [selectedPlatform, setSelectedPlatform] = useState<string>("All");
  const hariIni = formatDateToYYYYMMDD(new Date());
  const [tanggal, setTanggal] = useState<string>(hariIni);
  const [aktifId, setAktifId] = useState<string | null>(null);
  const [tampilan, setTampilan] = useState<"kalender" | "minggu">("kalender");
  const tahun = Number(tanggal.slice(0, 4));
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Pastikan posisi tampilan Content Planner selalu berada di paling atas saat dimuat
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

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ContentPlanItem | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Dialog Konfirmasi Hapus
  const [deleteCandidate, setDeleteCandidate] = useState<ContentPlanItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  // 1. Membaca Rencana Konten dari Service Supabase / Fallback Offline
  const permintaan = useRef(0);
  const tahunDimuat = useRef<number | null>(null);
  const perubahan = useRef(0);
  const loadPlans = useCallback(async () => {
    const nomor = ++permintaan.current;
    setIsLoading(true);
    try {
      let data: ContentPlanItem[];
      let sebelum: number;
      // Ada perubahan selagi menunggu: jawabannya bisa sudah usang, jadi dibaca ulang
      do {
        sebelum = perubahan.current;
        data = await getContentPlans(rentangTahun(tahun));
        // Tahun bisa berganti selagi menunggu; hanya jawaban terakhir yang dipakai
        if (nomor !== permintaan.current) return;
      } while (sebelum !== perubahan.current);
      setPlans(data);
      setGagalMuat(false);
    } catch (err) {
      if (nomor !== permintaan.current) return;
      console.error("[content-planner] Gagal memuat data:", err);
      setGagalMuat(true);
    } finally {
      if (nomor === permintaan.current) setIsLoading(false);
    }
  }, [tahun]);

  // Load awal dan saat tahun yang dibuka berganti
  useEffect(() => {
    if (tahunDimuat.current === tahun) return;
    tahunDimuat.current = tahun;
    void Promise.resolve().then(() => {
      void loadPlans();
    });
  }, [tahun, loadPlans]);

  // 2. Berlangganan Realtime WebSocket Supabase
  useEffect(() => {
    const unsubscribe = subscribeToContentPlans((payload) => {
      perubahan.current++;
      if (payload.eventType === "INSERT" && payload.new) {
        setPlans((prev) => gabungKonten(prev, payload.new!));
        showToast(`Konten baru disinkronkan: ${payload.new.topik.slice(0, 35)}...`);
      } else if (payload.eventType === "UPDATE" && payload.new) {
        setPlans((prev) => gabungKonten(prev, payload.new!));
      } else if (payload.eventType === "DELETE" && payload.old) {
        setPlans((prev) => prev.filter((p) => p.id !== payload.old!.id));
        showToast("Rencana konten diperbarui (dihapus oleh pengurus lain).");
      }
    });

    return () => {
      unsubscribe();
    };
  }, [showToast]);

  // 3. Saringan platform dan pencarian di sisi klien
  const filteredPlans = useMemo(
    () => saringKonten(plans, selectedPlatform, searchQuery),
    [plans, selectedPlatform, searchQuery]
  );
  const konten = useMemo(() => kontenPerTanggal(filteredPlans), [filteredPlans]);
  const kontenHari = konten.get(tanggal) ?? [];
  const terbuka = (kontenHari.find((p) => p.id === aktifId) ?? kontenHari[0])?.id ?? null;

  const pindahKe = (t: string, id: string | null = null) => {
    setTanggal(t);
    setAktifId(id);
  };

  // Di layar sempit panel ada di bawah kalender, jadi pilihan pengguna tidak terlihat tanpa digulir
  const gulirKePanel = (selalu = false) => {
    requestAnimationFrame(() => {
      const panel = document.getElementById("panel-hari");
      const kalender = panel?.parentElement?.previousElementSibling;
      if (!panel || !kalender) return;
      const diBawah = panel.getBoundingClientRect().top >= kalender.getBoundingClientRect().bottom;
      if (!selalu && !diBawah) return;
      const tenang = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      panel.scrollIntoView({ behavior: tenang ? "auto" : "smooth", block: "nearest" });
    });
  };

  const bukaDiKalender = (t: string, id: string | null = null) => {
    pindahKe(t, id);
    setTampilan("kalender");
    gulirKePanel(tampilan === "minggu");
  };

  // Konten yang baru disimpan harus terlihat, meski saringan sedang menyembunyikannya
  const tampilkanTersimpan = (item: ContentPlanItem) => {
    perubahan.current++;
    setPlans((prev) => gabungKonten(prev, item));
    pindahKe(item.tanggal, item.id);
    if (saringKonten([item], selectedPlatform, searchQuery).length === 0) {
      setSelectedPlatform("All");
      setSearchQuery("");
    }
  };

  // 4. CRUD Handlers: Simpan (Create / Update)
  const handleSaveModal = async (input: ContentPlanInput, id?: string) => {
    setIsSubmitting(true);
    try {
      if (id) {
        const updated = await updateContentPlan(id, input);
        tampilkanTersimpan(updated);
        recordAuditLog({
          pengurus_nama: actorName,
          pengurus_role: currentUserRole,
          modul: "content-planner",
          aksi: `Memperbarui rencana konten: ${updated.topik}`,
          status: "berhasil",
          detail: `Status: ${updated.status}, Progress: ${updated.progress}%, Tanggal: ${updated.tanggal}`,
        }).catch((err) => console.warn("[content-planner] Gagal mencatat audit log update:", err));
        showToast("Rencana konten berhasil diperbarui.");
      } else {
        const created = await createContentPlan(input);
        recordAuditLog({
          pengurus_nama: actorName,
          pengurus_role: currentUserRole,
          modul: "content-planner",
          aksi: `Membuat rencana konten: ${created.topik}`,
          status: "berhasil",
          detail: `Platform: ${created.platform}, Tipe: ${created.tipe_konten}, Tanggal: ${created.tanggal}`,
        }).catch((err) => console.warn("[content-planner] Gagal mencatat audit log create:", err));
        tampilkanTersimpan(created);
        showToast(
          canManage
            ? "Jadwal konten baru berhasil ditambahkan."
            : "Ide konten berhasil diajukan ke tim Medkominfo."
        );
      }
      setIsModalOpen(false);
      setEditingItem(null);
      setModalDefaultDate(undefined);
    } catch (err) {
      console.error("[content-planner] Gagal menyimpan:", err);
      showToast("Gagal disimpan. Isian Anda masih ada di formulir, silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Perubahan cepat: tampil seketika, satu simpanan per konten, dan dikembalikan bila ditolak
  const simpanCepat = async (
    id: string,
    updates: Partial<ContentPlanInput>,
    kirim: () => Promise<ContentPlanItem>
  ): Promise<ContentPlanItem | null> => {
    const lama = plans.find((p) => p.id === id);
    if (!lama || menyimpan.has(id)) return null;
    const asal = Object.fromEntries(Object.keys(updates).map((k) => [k, lama[k as keyof ContentPlanItem]]));
    setMenyimpan((prev) => new Set(prev).add(id));
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    try {
      const updated = await kirim();
      perubahan.current++;
      setPlans((prev) => gabungKonten(prev, updated));
      return updated;
    } catch (err) {
      console.error("[content-planner] Gagal menyimpan perubahan cepat:", err);
      setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...asal } : p)));
      showToast("Gagal disimpan. Perubahan dibatalkan.");
      return null;
    } finally {
      setMenyimpan((prev) => {
        const sisa = new Set(prev);
        sisa.delete(id);
        return sisa;
      });
    }
  };

  // 5. Quick Update (Inline Edit Topic, Dropdown Type, Concept, Status, Progress, dsb.)
  const handleQuickUpdate = async (id: string, updates: Partial<ContentPlanInput>) => {
    const finalUpdates: Partial<ContentPlanInput> = { ...updates };

    // Keterhubungan dua arah secara realtime antara Status <-> Progress Bar
    if (finalUpdates.status && finalUpdates.progress === undefined) {
      finalUpdates.progress = getProgressForStatus(finalUpdates.status);
      finalUpdates.is_done = finalUpdates.status === "Publish";
    } else if (finalUpdates.progress !== undefined && !finalUpdates.status) {
      finalUpdates.status = getStatusForProgress(finalUpdates.progress);
      finalUpdates.is_done = finalUpdates.progress === 100;
    }

    const updated = await simpanCepat(id, finalUpdates, () => updateContentPlan(id, finalUpdates));
    if (!updated) return;
    recordAuditLog({
      pengurus_nama: actorName,
      pengurus_role: currentUserRole,
      modul: "content-planner",
      aksi: `Memperbarui status/progres konten: ${updated.topik}`,
      status: "berhasil",
      detail: `Status: ${updated.status}, Progres: ${updated.progress}%`,
    }).catch((err) => console.warn("[content-planner] Gagal mencatat audit log quick update:", err));
    showToast("Data konten berhasil diperbarui.");
  };

  // 6. Toggle Selesai (Done / Published)
  const handleToggleDone = async (id: string, isDone: boolean) => {
    const updates: Partial<ContentPlanInput> = {
      is_done: isDone,
      progress: isDone ? 100 : 75,
      status: isDone ? "Publish" : "Review",
    };

    const updated = await simpanCepat(id, updates, () => toggleContentPlanDone(id, isDone));
    if (!updated) return;
    recordAuditLog({
      pengurus_nama: actorName,
      pengurus_role: currentUserRole,
      modul: "content-planner",
      aksi: isDone
        ? `Menyelesaikan publikasi konten: ${updated.topik}`
        : `Membatalkan status selesai konten: ${updated.topik}`,
      status: "berhasil",
      detail: `Status: ${updated.status}, Progress: ${updated.progress}%`,
    }).catch((err) => console.warn("[content-planner] Gagal mencatat audit log toggle done:", err));
    showToast(
      isDone
        ? "Konten ditandai Selesai (100% Publish)."
        : "Status selesai konten dibatalkan (Kembali ke Review 75%)."
    );
  };

  // 7. Hapus Konten
  const confirmDelete = async (id: string) => {
    const targetItem = plans.find((p) => p.id === id);
    setDeleting(true);
    try {
      await deleteContentPlan(id);
      perubahan.current++;
      recordAuditLog({
        pengurus_nama: actorName,
        pengurus_role: currentUserRole,
        modul: "content-planner",
        aksi: `Menghapus rencana konten: ${targetItem?.topik || id}`,
        status: "berhasil",
        detail: targetItem
          ? `Platform: ${targetItem.platform}, Tanggal: ${targetItem.tanggal}`
          : `ID: ${id}`,
      }).catch((err) => console.warn("[content-planner] Gagal mencatat audit log delete:", err));
      setPlans((prev) => prev.filter((p) => p.id !== id));
      showToast("Rencana konten berhasil dihapus.");
      setDeleteCandidate(null);
    } catch (err) {
      console.error("[content-planner] Delete error:", err);
      showToast("Gagal dihapus. Konten masih ada di kalender.");
    } finally {
      setDeleting(false);
    }
  };

  // 8. Buka modal untuk tanggal tertentu, atau untuk mengubah konten
  const handleAddForDate = (dateStr: string) => {
    setEditingItem(null);
    setModalDefaultDate(dateStr);
    setIsModalOpen(true);
  };
  const handleEdit = (item: ContentPlanItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  // 9. Reset Mock Data untuk kemudahan demo & pengujian
  const handleResetSeed = () => {
    const defaultData = resetContentPlansStorageToDefault();
    // Muatan dari database yang masih berjalan, atau karena tahun berganti, tidak boleh menimpa data acuan
    permintaan.current++;
    tahunDimuat.current = Number(defaultData[0].tanggal.slice(0, 4));
    setIsLoading(false);
    setGagalMuat(false);
    setPlans(defaultData);
    setSelectedPlatform("All");
    pindahKe(defaultData[0].tanggal);
    showToast("Data rencana konten direset ke acuan operasional tahun 2026.");
  };

  // Metrik Terhitung untuk DashboardMetricStrip
  const angka = useMemo(() => hitungAngka(plans, tahun, selectedPlatform), [plans, tahun, selectedPlatform]);

  const metricItems: MetricItem[] = [
    {
      order: "01.",
      label: "TOTAL RENCANA",
      value: angka.total,
      sublabel: "Jadwal",
      variant: "default",
      icon: <CalendarBlank className="w-4 h-4" />,
    },
    {
      order: "02.",
      label: "SUDAH PUBLISH",
      value: angka.publish,
      sublabel: "Tayang",
      variant: "success",
      icon: <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
    },
    {
      order: "03.",
      label: "DALAM PRODUKSI",
      value: angka.produksi,
      sublabel: "Proses",
      variant: "info",
      icon: <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
    },
    {
      order: "04.",
      label: "IDE & DRAF",
      value: angka.draf,
      sublabel: "Rancangan",
      variant: "warning",
      icon: <Sparkle className="w-4 h-4 text-amber-500" />,
    },
  ];

  const memuat = isLoading || gagalMuat;
  const disaring = selectedPlatform !== "All" || searchQuery.trim() !== "";
  const ringkas = ringkasBulan(filteredPlans, tanggal, hariIni);
  const kelasChip = (aktif: boolean) =>
    `inline-flex items-center gap-1.5 px-3 lg:h-10 text-[13px] font-medium rounded-none border transition-colors cursor-pointer [&_svg]:text-[17px] ${
      aktif
        ? "bg-[#00296E] text-white border-[#00296E] dark:bg-[#38BDF8] dark:text-[#001740] dark:border-[#38BDF8]"
        : "bg-white dark:bg-[#001438] text-slate-600 dark:text-slate-300 border-[#00296E]/15 dark:border-white/10 hover:text-[#00296E] dark:hover:text-white"
    }`;

  return (
    <div className="space-y-6">
      {/* 1. HEADER ACUAN STANDARDISASI */}
      <DashboardPageHeader
        title="CONTENT PLANNING & EDITORIAL MATRIX"
        subtitle="Papan kalender editorial Divisi Medkominfo tersinkronisasi real-time multi-pengurus."
        badge={
          // hanya keadaan tidak tersambung yang perlu diberitahukan
          isRealtimeActive ? undefined : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 text-[10px] font-mono tracking-wider font-bold">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              OFFLINE LOCAL MODE
            </span>
          )
        }
        onRefresh={loadPlans}
        refreshLoading={isLoading}
        secondaryAction={{
          label: "Reset Acuan",
          icon: <ArrowCounterClockwise className="w-3.5 h-3.5" />,
          onClick: handleResetSeed,
        }}
        primaryAction={{
          label: canManage ? "+ Tambah Jadwal Konten" : "+ Ajukan Ide Konten",
          onClick: () => {
            setEditingItem(null);
            setModalDefaultDate(undefined);
            setIsModalOpen(true);
          },
        }}
      />

      {/* 2. SWISS HAIRLINE METRIC STRIP (4 KOLOM) */}
      <DashboardMetricStrip columns={4} metrics={metricItems} />

      {gagalMuat && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 text-sm text-red-800 dark:text-red-200"
        >
          <p>Data konten gagal dimuat. Yang tampil mungkin belum lengkap.</p>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void loadPlans()}
            className="min-h-10 px-3.5 border border-current font-semibold cursor-pointer disabled:opacity-60"
          >
            {isLoading ? "Memuat..." : "Coba lagi"}
          </button>
        </div>
      )}

      {/* 3. BARIS ALAT, KALENDER, DAN BUKU MINGGUAN */}
      <div className={`${gaya.akar} ${caveat.variable} space-y-6`}>
        <div className="flex flex-wrap items-center gap-3">
          <FilterChipsRow ariaLabel="Filter platform" activeKey={selectedPlatform} className="gap-1.5 p-0.5 -m-0.5 scroll-p-0.5">
            <button
              type="button"
              aria-pressed={selectedPlatform === "All"}
              onClick={() => setSelectedPlatform("All")}
              className={kelasChip(selectedPlatform === "All")}
            >
              Semua
            </button>
            {PLATFORM_OPTIONS.map((plat) => (
              <button
                key={plat}
                type="button"
                aria-pressed={selectedPlatform === plat}
                onClick={() => setSelectedPlatform(plat)}
                className={kelasChip(selectedPlatform === plat)}
              >
                <IkonPlatform platform={plat} />
                {plat}
              </button>
            ))}
          </FilterChipsRow>

          <div className="relative ml-auto max-lg:ml-0 max-lg:flex-1 max-sm:basis-full">
            <MagnifyingGlass aria-hidden className="absolute left-3 top-3 text-base text-slate-500 dark:text-slate-400 pointer-events-none" />
            <input
              type="search"
              aria-label="Cari topik"
              placeholder="Cari topik"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full lg:w-48 min-w-40 bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 text-slate-900 dark:text-white pl-9 pr-3 text-[13px] max-sm:text-base rounded-none placeholder:text-slate-500 dark:placeholder:text-slate-400"
            />
          </div>

          <div
            role="group"
            aria-label="Tampilan"
            className="flex max-sm:w-full border border-[#00296E]/15 dark:border-white/10 bg-white dark:bg-[#001438] p-[3px]"
          >
            {(
              [
                ["kalender", "Kalender", CalendarBlank],
                ["minggu", "Minggu", BookOpen],
              ] as const
            ).map(([kunci, label, Ikon]) => (
              <button
                key={kunci}
                type="button"
                aria-pressed={tampilan === kunci}
                onClick={() => setTampilan(kunci)}
                className={`max-lg:min-h-10 flex items-center gap-1.5 px-3 py-1 text-xs font-medium lg:h-[34px] max-sm:flex-1 max-sm:justify-center rounded-none transition-colors cursor-pointer ${
                  tampilan === kunci
                    ? "bg-[#00296E] text-white dark:bg-[#38BDF8] dark:text-[#001740]"
                    : "text-slate-600 dark:text-slate-300 hover:text-[#00296E] dark:hover:text-white"
                }`}
              >
                <Ikon aria-hidden className="text-[17px]" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {tampilan === "kalender" ? (
          <div className={gaya.duaKolom}>
            <KalenderDinding
              konten={konten}
              tanggal={tanggal}
              hariIni={hariIni}
              aktifId={terbuka}
              memuat={memuat}
              onPindah={pindahKe}
              onPilihTanggal={bukaDiKalender}
              onPilihKonten={(item) => bukaDiKalender(item.tanggal, item.id)}
              onBukaMinggu={(t) => {
                pindahKe(t);
                setTampilan("minggu");
              }}
            />
            <PanelHari
              konten={konten}
              tanggal={tanggal}
              hariIni={hariIni}
              aktifId={terbuka}
              ringkas={ringkas}
              disaring={disaring}
              memuat={memuat}
              canManage={canManage}
              menyimpan={menyimpan}
              onPilihTanggal={pindahKe}
              onPilihKonten={(item) => bukaDiKalender(item.tanggal, item.id)}
              onStatus={(item, status) => void handleQuickUpdate(item.id, { status })}
              onUbah={handleEdit}
              onHapus={setDeleteCandidate}
              onTambah={handleAddForDate}
            />
          </div>
        ) : (
          <BukuMinggu
            konten={konten}
            tanggal={tanggal}
            hariIni={hariIni}
            memuat={memuat}
            canManage={canManage}
            menyimpan={menyimpan}
            onPilihTanggal={pindahKe}
            onBukaTanggal={bukaDiKalender}
            onBukaKonten={(item) => bukaDiKalender(item.tanggal, item.id)}
            onUbahCepat={(id, updates) => void handleQuickUpdate(id, updates)}
            onCentang={(id, selesai) => void handleToggleDone(id, selesai)}
            onUbah={handleEdit}
            onTambah={handleAddForDate}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL FORMULIR KONTEN (TAMBAH / EDIT / AJUKAN IDE)                         */}
      {/* ========================================================================= */}
      <ContentModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
          setModalDefaultDate(undefined);
        }}
        onSave={handleSaveModal}
        initialData={editingItem}
        defaultDate={modalDefaultDate}
        defaultPlatform={selectedPlatform === "All" ? "TikTok" : (selectedPlatform as PlatformKonten)}
        currentUserRole={currentUserRole}
        isSubmitting={isSubmitting}
      />

      {/* ========================================================================= */}
      {/* DIALOG KONFIRMASI HAPUS                                                   */}
      {/* ========================================================================= */}
      <DashboardModal
        open={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        title="Konfirmasi Hapus Rencana Konten"
        variant="konfirmasi"
        size="md"
        busy={deleting}
        icon={<WarningCircle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400" />}
        footer={
          <>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteCandidate(null)}
              className="px-3.5 py-1.5 border border-slate-300 dark:border-[#00296E]/40 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:text-white text-xs font-mono rounded-none transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => deleteCandidate && confirmDelete(deleteCandidate.id)}
              className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs font-mono rounded-none transition-colors cursor-pointer shadow-none disabled:opacity-50"
            >
              {deleting ? "Menghapus..." : "Hapus Permanen"}
            </button>
          </>
        }
      >
        {deleteCandidate && (
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Apakah Anda yakin ingin menghapus slot konten berikut dari kalender editorial?
            <span className="block mt-2 p-2 bg-slate-50 dark:bg-[#001740] border border-[#00296E]/20 dark:border-[#00296E]/40 font-mono text-slate-800 dark:text-white text-[11px]">
              {deleteCandidate.platform} • CW {deleteCandidate.calendar_week} ({deleteCandidate.tanggal})
              <br />
              <span className="font-bold text-slate-900 dark:text-slate-100 mt-1 block">
                &quot;{deleteCandidate.topik}&quot;
              </span>
            </span>
          </p>
        )}
      </DashboardModal>

      {/* ========================================================================= */}
      {/* TOAST NOTIFICATION (SWISS FLOATING)                                       */}
      {/* ========================================================================= */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[110] bg-white dark:bg-[#001740] text-slate-900 dark:text-white border border-[#00296E]/30 dark:border-[#38BDF8]/40 px-4 py-3 rounded-none shadow-2xl flex items-center gap-3 font-mono text-xs max-w-md animate-in fade-in slide-in-from-bottom-2 transition-colors">
          <Info className="w-4 h-4 text-[#0094E0] dark:text-[#38BDF8] shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white ml-auto"
            title="Tutup pemberitahuan"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
