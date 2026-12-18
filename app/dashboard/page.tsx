"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  SquaresFour,
  ChatTeardropText,
  Newspaper,
  CalendarBlank,
  Users,
  Database,
  SignOut,
  Sparkle,
  MagnifyingGlass,
  Funnel,
  CheckCircle,
  Clock,
  WarningCircle,
  ArrowSquareOut,
  ArrowsClockwise,
  Trash,
  CaretLeft,
  CaretRight,
  TrendUp,
  FileCode,
  Copy,
  Check,
  List,
  X,
  XCircle,
  Plus,
  ShieldWarning,
  ShieldCheck,
  User,
  ArrowUpRight,
  QrCode,
  Scan,
  IdentificationCard,
  UserCheck,
  DownloadSimple,
  Printer,
  CaretDown,
  FileXls,
  FileText,
  Eye,
  Table as TableIcon,
  NotePencil,
  UserPlus,
  Image as ImageIcon,
  UploadSimple,
  Camera,
  FolderSimple,
  FolderOpen,
  Desktop,
  DeviceMobile,
  MapPin,
  TShirt,
  Trophy,
  Medal,
  Lock,
  LockOpen,
  Sun,
  Moon,
  MegaphoneSimple,
} from "@phosphor-icons/react";
import {
  DEFAULT_HERO_BANNER,
  getHeroBannerConfig,
  saveHeroBannerConfig,
  resetHeroBannerConfig,
  type HeroBannerConfig,
} from "@/lib/constants/banner";
import {
  type FiturUtamaSectionConfig,
  type FiturItemConfig,
  DEFAULT_FITUR_UTAMA,
  saveFiturUtamaConfig,
  fetchFiturUtamaFromSupabase,
} from "@/lib/constants/fitur-utama";
import { supabase } from "@/lib/supabase/client";
import {
  DAFTAR_PENGURUS_HIMASI,
  DAFTAR_DIVISI,
  generateQrToken,
  sortPengurusMembers,
  type PengurusMember,
} from "@/lib/data/pengurus";
import type { BarisPengurusImpor } from "@/lib/utils/impor-pengurus";
import type { Kabinet } from "@/lib/types/kabinet";
import { ambilAnggota, ambilKabinet, hapusAnggota, imporAnggota, setAktif, tambahAnggota, tampilkanPublik, tutupKabinet, ubahIdentitas, ubahKeanggotaan, type BarisImporRpc } from "@/lib/supabase/kabinet";
import { TAB_KUNCI_REKSABUDAYA, kabinetEfektif, pilihKabinetAwal } from "@/lib/utils/kabinet";
import KabinetSelector from "@/components/dashboard/kabinet-selector";
import KelolaKabinetModal from "@/components/dashboard/kelola-kabinet-modal";
import dynamic from "next/dynamic";
import type { AbsensiRecord } from "@/components/absensi/admin-qr-scanner";
import OverviewManager from "@/components/dashboard/overview-manager";
import AkunTanpaRole from "@/components/dashboard/akun-tanpa-role";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import DashboardMetricStrip from "@/components/dashboard/ui/dashboard-metric-strip";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import FilterChipsRow from "@/components/dashboard/ui/filter-chips-row";

// Sumber tunggal kelompok navigasi: tab atas dan sidebar
const KELOMPOK_TAB = {
  berita: ["berita", "apresiasi", "aspirasi"],
  organisasi: ["kartu-qr", "kalender", "dokumen", "persuratan", "kas", "voting", "content-planner", "shortlink", "sertifikat"],
  presensi: ["absensi", "rekap-absensi"],
  sistem: ["banner", "database", "users", "audit-log"],
} as const;

const TabLoadingFallback = () => (
  <div className="w-full min-h-[320px] rounded-3xl bg-white/60 dark:bg-[#00173d]/50 border border-slate-200/80 dark:border-white/10 p-8 flex items-center justify-center animate-pulse">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-slate-200 dark:border-slate-700 border-t-[#0094e0] animate-spin" />
      <span className="text-xs text-slate-400 font-medium tracking-wide">Memuat modul dashboard...</span>
    </div>
  </div>
);

// Dipecah per tab agar pustaka berat (html5-qrcode, qrcode) tidak ikut dimuat di awal
const AdminQrScanner = dynamic(() => import("@/components/absensi/admin-qr-scanner"), {
  loading: TabLoadingFallback,
  ssr: false,
});
const ImporPengurusModal = dynamic(() => import("@/components/dashboard/impor-pengurus-modal"), { ssr: false });
const PengurusQrCard = dynamic(() => import("@/components/absensi/pengurus-qr-card"), {
  loading: TabLoadingFallback,
  ssr: false,
});
const AspirasiManager = dynamic(() => import("@/components/dashboard/aspirasi-manager"), {
  loading: TabLoadingFallback,
});
const ApresiasiManager = dynamic(() => import("@/components/dashboard/apresiasi-manager"), {
  loading: TabLoadingFallback,
});
const UserManager = dynamic(() => import("@/components/dashboard/user-manager"), {
  loading: TabLoadingFallback,
});
const PersuratanManager = dynamic(() => import("@/components/dashboard/persuratan-manager"), {
  loading: TabLoadingFallback,
});
const ContentPlannerManager = dynamic(() => import("@/components/dashboard/content-planner-manager"), {
  loading: TabLoadingFallback,
});
const AuditLogManager = dynamic(() => import("@/components/dashboard/audit-log-manager"), {
  loading: TabLoadingFallback,
});
const ShortlinkManager = dynamic(() => import("@/components/dashboard/shortlink-manager"), {
  loading: TabLoadingFallback,
});
const SertifikatManager = dynamic(() => import("@/components/dashboard/sertifikat-manager"), {
  loading: TabLoadingFallback,
});
const KasManager = dynamic(() => import("@/components/dashboard/kas/kas-manager"), {
  loading: TabLoadingFallback,
});
const PopupManager = dynamic(() => import("@/components/dashboard/popup-manager"), {
  loading: TabLoadingFallback,
});
const DokumenManager = dynamic(() => import("@/components/dashboard/dokumen-manager"), {
  loading: TabLoadingFallback,
});
const VotingManager = dynamic(() => import("@/components/dashboard/voting-manager"), {
  loading: TabLoadingFallback,
});
const BeritaManager = dynamic(() => import("@/components/dashboard/berita-manager"), {
  loading: TabLoadingFallback,
  ssr: false,
});
const KalenderManager = dynamic(() => import("@/components/dashboard/kalender-manager"), {
  loading: TabLoadingFallback,
  ssr: false,
});
const CommandPalette = dynamic(() => import("@/components/dashboard/command-palette"), {
  ssr: false,
});
import DashboardTabErrorBoundary from "@/components/dashboard/dashboard-error-boundary";
import OfflineBanner from "@/components/dashboard/offline-banner";
const RekapAbsensiView = dynamic(() => import("@/components/absensi/rekap-absensi-view"), {
  loading: TabLoadingFallback,
});
import { getAuditLogs, recordAuditLog } from "@/lib/supabase/audit-log";
import { labelBulan, mulaiIuranBaru } from "@/lib/utils/kas";
import type { AuditLogItem } from "@/lib/types/audit-log";
import {
  type UserRole,
  type ContentStatus,
  type DashboardTabKey,
  canAccessTab,
  canPublishContent,
  canEditPublishedContent,
  ROLE_LABELS,
  ROLE_BADGE_STYLES,
} from "@/lib/types/auth";
import { getCurrentUserProfile } from "@/lib/supabase/users";
import {
  type KegiatanItem,
  formatTanggalIndo,
} from "@/components/absensi/rekap-absensi-view";
import { type BeritaItem } from "@/lib/types/berita";
import { getAllBeritaAdmin } from "@/lib/supabase/berita";
import {
  type DokumenOrganisasi,
  DEFAULT_DOKUMEN_ORGANISASI,
} from "@/lib/types/dokumen";
import {
  getDokumenOrganisasi,
  uploadDokumenPdf,
  createDokumen,
  updateDokumen,
  deleteDokumen,
} from "@/lib/supabase/dokumen";
import { FOTO_DEFAULT, pakaiFotoDefault } from "@/lib/utils/foto-default";

interface AspirasiItem {
  id: string;
  email: string;
  angkatan: string;
  pesan: string;
  status: "baru" | "diproses" | "selesai" | string;
  catatan_pengurus?: string | null;
  created_at: string;
}

// Cadangan bila tabel aspirasi belum ada
const fallbackAspirasi: AspirasiItem[] = [
  {
    id: "demo-1",
    email: "mahasiswa.2024@atmaluhur.ac.id",
    angkatan: "2024",
    pesan: "Mohon penambahan stopkontak dan perbaikan AC di laboratorium komputer lantai 2 gedung utama agar praktikum pemrograman lebih nyaman.",
    status: "baru",
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: "demo-2",
    email: "si.alumni@atmaluhur.ac.id",
    angkatan: "2022",
    pesan: "Apakah bisa diadakan webinar sharing alumni mengenai persiapan karir Product Management dan UI/UX Designer di industri?",
    status: "diproses",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: "demo-3",
    email: "teguh.2023@atmaluhur.ac.id",
    angkatan: "2023",
    pesan: "Jadwal tentir UTS untuk mata kuliah Basis Data Lanjut apakah bisa diumumkan H-7 sebelum ujian?",
    status: "selesai",
    catatan_pengurus: "Sudah dikoordinasikan dengan Divisi Litbang untuk tentir online via Zoom.",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(),
  },
];

const TAB_TITLES: Record<string, { label: string; code: string }> = {
  overview: { label: "Dasbor Ringkasan", code: "01. RIN" },
  absensi: { label: "Presensi QR Kegiatan", code: "02. ABS" },
  "rekap-absensi": { label: "Rekap & Riwayat Absensi", code: "03. RKP" },
  "kartu-qr": { label: "Kartu QR Pengurus", code: "04. QRC" },
  voting: { label: "CMS E-Voting", code: "05. EVT" },
  berita: { label: "Manajemen Berita", code: "06. BRT" },
  apresiasi: { label: "Apresia-SI Mahasiswa", code: "07. APR" },
  aspirasi: { label: "Aspirasi Mahasiswa", code: "08. ASP" },
  kalender: { label: "Kalender Agenda", code: "09. KAL" },
  dokumen: { label: "Dokumen Organisasi", code: "10. DOK" },
  persuratan: { label: "Tata Persuratan", code: "11. SRT" },
  kas: { label: "Kas Organisasi", code: "12. KAS" },
  "content-planner": { label: "Content Planner", code: "13. PLN" },
  shortlink: { label: "Shortlink HIMASI", code: "14. LNK" },
  banner: { label: "Hero Banner Beranda", code: "15. BNR" },
  database: { label: "Basis Data Supabase", code: "16. DBS" },
  users: { label: "Manajemen Pengguna", code: "17. USR" },
  "audit-log": { label: "Audit Log Aktivitas", code: "18. LOG" },
  sertifikat: { label: "Sertifikat", code: "19. SRF" },
};

const FITUR_LOAD_ERROR =
  "Pengaturan live tidak dapat dimuat, jadi belum bisa diubah. Periksa koneksi internet, lalu coba lagi. Jika tetap gagal, hubungi admin.";
const FITUR_SAVE_ERROR =
  "Database tidak mengonfirmasi penyimpanan. Jangan anggap perubahan ini sudah tampil untuk pengunjung. Periksa koneksi atau hak akses Anda, muat ulang halaman, lalu coba lagi.";

export default function DashboardPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<DashboardTabKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchStartXRef.current = touch.clientX;
      touchStartYRef.current = touch.clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (touchStartXRef.current === null || touchStartYRef.current === null) return;
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartXRef.current;
      const deltaY = touch.clientY - touchStartYRef.current;

      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
        if (deltaX < 0 && sidebarOpen) {
          setSidebarOpen(false);
        } else if (deltaX > 0 && !sidebarOpen && touchStartXRef.current < 45) {
          setSidebarOpen(true);
        }
      }

      touchStartXRef.current = null;
      touchStartYRef.current = null;
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [sidebarOpen]);
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>("misterius");
  const [currentUserKabinetId, setCurrentUserKabinetId] = useState<string | null>(null);

  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("himasi-admin-theme") as "light" | "dark" | null;
      let initialTheme: "light" | "dark" = "light";
      if (savedTheme === "dark" || savedTheme === "light") {
        initialTheme = savedTheme;
      } else if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        initialTheme = "dark";
      }

      setTheme(initialTheme);
      if (initialTheme === "dark") {
        document.documentElement.classList.add("dark");
        document.body.classList.add("dark");
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        document.body.classList.remove("dark");
        document.documentElement.removeAttribute("data-theme");
      }
    } catch {
      // Fallback safe for SSR
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    try {
      localStorage.setItem("himasi-admin-theme", nextTheme);
      if (nextTheme === "dark") {
        document.documentElement.classList.add("dark");
        document.body.classList.add("dark");
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        document.body.classList.remove("dark");
        document.documentElement.removeAttribute("data-theme");
      }
    } catch {
      // Safe fallback
    }
  };

  const [bannerConfig, setBannerConfig] = useState<HeroBannerConfig>(DEFAULT_HERO_BANNER);
  const [formDesktopImage, setFormDesktopImage] = useState(DEFAULT_HERO_BANNER.desktopImage);
  const [formMobileImage, setFormMobileImage] = useState(DEFAULT_HERO_BANNER.mobileImage);
  const [formDesktopPos, setFormDesktopPos] = useState(DEFAULT_HERO_BANNER.desktopPosition || "object-[center_65%]");
  const [formMobilePos, setFormMobilePos] = useState(DEFAULT_HERO_BANNER.mobilePosition || "object-center");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile" | "split">("split");

  const supabaseProjectId = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    return url ? url.replace(/^https?:\/\//, "").split(".")[0] : "supabase-project";
  }, []);

  useEffect(() => {
    const loaded = getHeroBannerConfig();
    setBannerConfig(loaded);
    setFormDesktopImage(loaded.desktopImage);
    setFormMobileImage(loaded.mobileImage);
    setFormDesktopPos(loaded.desktopPosition || "object-[center_65%]");
    setFormMobilePos(loaded.mobilePosition || "object-center");
  }, []);

  const [homeSubTab, setHomeSubTab] = useState<"banner" | "fitur" | "popup">("banner");

  const mainContentRef = useRef<HTMLElement | null>(null);

  const forceScrollTop = useCallback(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = 0;
      try {
        mainContentRef.current.scrollTo({ top: 0, left: 0, behavior: "instant" });
      } catch {
        // Fallback
      }
    }

    if (typeof document !== "undefined") {
      const mainEl = document.querySelector("main");
      if (mainEl) {
        mainEl.scrollTop = 0;
      }
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
      }
      if (document.body) {
        document.body.scrollTop = 0;
      }
    }

    if (typeof window !== "undefined") {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }, []);

  const handleTabChange = useCallback((tab: DashboardTabKey) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (tab === "overview") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", tab);
      }
      window.history.replaceState(null, "", url.toString());
    }
    forceScrollTop();
    requestAnimationFrame(forceScrollTop);
    setTimeout(forceScrollTop, 50);
    setTimeout(forceScrollTop, 150);
  }, [forceScrollTop]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as DashboardTabKey | null;
    if (tabParam && canAccessTab(currentUserRole, tabParam)) {
      setActiveTab(tabParam);
    }

    const handlePopState = () => {
      const p = new URLSearchParams(window.location.search);
      const currentTab = (p.get("tab") as DashboardTabKey) || "overview";
      if (canAccessTab(currentUserRole, currentTab)) {
        setActiveTab(currentTab);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [currentUserRole]);

  useEffect(() => {
    forceScrollTop();
    const rafId = requestAnimationFrame(forceScrollTop);
    const rafId2 = requestAnimationFrame(() => requestAnimationFrame(forceScrollTop));
    const timer1 = setTimeout(forceScrollTop, 50);
    const timer2 = setTimeout(forceScrollTop, 150);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(rafId2);
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [activeTab, homeSubTab, forceScrollTop]);

  const [fiturConfig, setFiturConfig] = useState<FiturUtamaSectionConfig>(DEFAULT_FITUR_UTAMA);
  const [savingFitur, setSavingFitur] = useState(false);
  // Ref mengunci seketika; state terlambat untuk klik ganda
  const savingFiturRef = useRef(false);
  const [fiturLoaded, setFiturLoaded] = useState(false);
  const [fiturError, setFiturError] = useState<string | null>(null);

  // Baru bisa diubah setelah data live termuat, agar nilai default tidak menimpanya
  const loadFiturConfig = useCallback(() => {
    fetchFiturUtamaFromSupabase().then((live) => {
      if (live) setFiturConfig(live);
      setFiturLoaded(Boolean(live));
      setFiturError(live ? null : FITUR_LOAD_ERROR);
    });
  }, []);

  useEffect(() => {
    loadFiturConfig();
  }, [loadFiturConfig]);

  const [isAbsensiFolderOpen, setIsAbsensiFolderOpen] = useState(true);
  const isAbsensiActive =
    activeTab === "absensi" ||
    activeTab === "rekap-absensi" ||
    activeTab === "kartu-qr";

  useEffect(() => {
    if (isAbsensiActive) {
      setIsAbsensiFolderOpen(true);
    }
  }, [isAbsensiActive]);

  const [user, setUser] = useState<{ email?: string; id?: string; full_name?: string } | null>(
    null
  );
  const [authLoading, setAuthLoading] = useState(true);
  // Mencegah kilasan halaman misterius sebelum role termuat
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const bolehMuatData = profileLoaded && canAccessTab(currentUserRole, "overview");
  const tabPertama = (grup: keyof typeof KELOMPOK_TAB) =>
    KELOMPOK_TAB[grup].find((tab) => canAccessTab(currentUserRole, tab));
  const [currentUserName, setCurrentUserName] = useState<string>("Pengurus HIMASI");

  const [aspirasiList, setAspirasiList] = useState<AspirasiItem[]>([]);
  const [loadingAspirasi, setLoadingAspirasi] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAspirasi, setSelectedAspirasi] = useState<AspirasiItem | null>(null);
  const [isUsingFallback, setIsUsingFallback] = useState(false);

  const [kegiatanList, setKegiatanList] = useState<KegiatanItem[]>([]);
  const [activeKegiatan, setActiveKegiatan] = useState<KegiatanItem | null>(null);
  const [loadingKegiatan, setLoadingKegiatan] = useState(true);
  const [isTambahKegiatanModalOpen, setIsTambahKegiatanModalOpen] = useState(false);
  const [formNamaKegiatan, setFormNamaKegiatan] = useState("");
  const [formTanggalKegiatan, setFormTanggalKegiatan] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [formJamKegiatan, setFormJamKegiatan] = useState("09:00 WIB");
  const [absensiLogs, setAbsensiLogs] = useState<AbsensiRecord[]>([]);

  const [kegiatanToDelete, setKegiatanToDelete] = useState<KegiatanItem | null>(null);
  const [deletingKegiatan, setDeletingKegiatan] = useState(false);
  const [searchKegiatanOverview, setSearchKegiatanOverview] = useState("");

  const filteredKegiatanOverview = useMemo(() => {
    if (!searchKegiatanOverview.trim()) return kegiatanList;
    const q = searchKegiatanOverview.toLowerCase();
    return kegiatanList.filter(
      (k) =>
        k.nama.toLowerCase().includes(q) ||
        k.tanggal.includes(q) ||
        k.jam.toLowerCase().includes(q)
    );
  }, [kegiatanList, searchKegiatanOverview]);

  const [overviewAuditLogs, setOverviewAuditLogs] = useState<AuditLogItem[]>([]);
  const [loadingOverviewAuditLogs, setLoadingOverviewAuditLogs] = useState(false);

  const [aspirasiToDelete, setAspirasiToDelete] = useState<AspirasiItem | null>(null);
  const [deletingAspirasi, setDeletingAspirasi] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((cur) => (cur === message ? null : cur));
    }, 3500);
  };

  const [beritaList, setBeritaList] = useState<BeritaItem[]>([]);
  const [loadingBerita, setLoadingBerita] = useState(true);

  const fetchBerita = useCallback(async () => {
    setLoadingBerita(true);
    try {
      const data = await getAllBeritaAdmin();
      setBeritaList(data);
    } catch (err) {
      console.error("Fetch berita error:", err);
    } finally {
      setLoadingBerita(false);
    }
  }, []);

  useEffect(() => {
    if (!bolehMuatData) return;
    fetchBerita();
  }, [fetchBerita, bolehMuatData]);

  const handleSaveBanner = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updated = saveHeroBannerConfig({
      desktopImage: formDesktopImage.trim() || DEFAULT_HERO_BANNER.desktopImage,
      mobileImage: formMobileImage.trim() || DEFAULT_HERO_BANNER.mobileImage,
      desktopPosition: formDesktopPos,
      mobilePosition: formMobilePos,
    });
    setBannerConfig(updated);
    recordAuditLog({
      modul: "banner",
      aksi: "Menyimpan konfigurasi Hero Banner beranda",
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log save banner:", err));
    showToast("Berhasil menyimpan konfigurasi Hero Banner Desktop & Mobile!");
  };

  const handleResetBanner = () => {
    const def = resetHeroBannerConfig();
    setBannerConfig(def);
    setFormDesktopImage(def.desktopImage);
    setFormMobileImage(def.mobileImage);
    setFormDesktopPos(def.desktopPosition || "object-[center_65%]");
    setFormMobilePos(def.mobilePosition || "object-center");
    recordAuditLog({
      modul: "banner",
      aksi: "Mereset konfigurasi Hero Banner ke bawaan",
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "peringatan",
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log reset banner:", err));
    showToast("Hero Banner berhasil di-reset ke konfigurasi bawaan.");
  };

  const persistFitur = async (next: FiturUtamaSectionConfig, successMessage: string) => {
    if (savingFiturRef.current) return false;
    savingFiturRef.current = true;
    setSavingFitur(true);
    const saved = await saveFiturUtamaConfig(next);
    savingFiturRef.current = false;
    setSavingFitur(false);
    setFiturError(saved ? null : FITUR_SAVE_ERROR);
    if (saved) showToast(successMessage);
    return saved;
  };

  const handleToggleFiturItem = async (id: string) => {
    const toggle = (config: FiturUtamaSectionConfig) => ({
      ...config,
      items: config.items.map((item) => (item.id === id ? { ...item, isOpen: !item.isOpen } : item)),
    });
    if (!(await persistFitur(toggle(fiturConfig), "Status fitur berhasil diperbarui & disinkronkan ke beranda!"))) return;
    setFiturConfig(toggle);
  };

  const handleToggleFiturSection = async (showSection: boolean) => {
    const successMessage = showSection
      ? "Section Fitur Utama kini AKTIF di halaman beranda!"
      : "Section Fitur Utama DISEMBUNYIKAN dari beranda.";
    if (!(await persistFitur({ ...fiturConfig, showSection }, successMessage))) return;
    setFiturConfig((prev) => ({ ...prev, showSection }));
  };

  const handleUpdateFiturItemField = (id: string, field: keyof FiturItemConfig, value: any) => {
    setFiturConfig((prev) => {
      const updatedItems = prev.items.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            [field]: value,
          };
        }
        return item;
      });
      return { ...prev, items: updatedItems };
    });
  };

  const handleSaveAllFitur = async () => {
    if (!(await persistFitur(fiturConfig, "Pengaturan Fitur Utama berhasil disimpan & tersinkronisasi!"))) return;
    recordAuditLog({
      modul: "banner",
      aksi: "Menyimpan & menyinkronkan seluruh pengaturan Fitur Utama beranda",
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log save fitur:", err));
  };

  const handleResetFitur = async () => {
    if (!(await persistFitur(DEFAULT_FITUR_UTAMA, "Fitur Utama berhasil di-reset ke pengaturan bawaan."))) return;
    setFiturConfig(DEFAULT_FITUR_UTAMA);
    recordAuditLog({
      modul: "banner",
      aksi: "Mereset pengaturan Fitur Utama ke pengaturan bawaan",
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "peringatan",
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log reset fitur:", err));
  };

  const [selectedPengurusCard, setSelectedPengurusCard] = useState<PengurusMember | null>(null);
  const [divisiFilterCard, setDivisiFilterCard] = useState<string>("SEMUA");
  const [searchPengurus, setSearchPengurus] = useState("");

  const [kabinetList, setKabinetList] = useState<Kabinet[]>([]);
  const [kabinetPilihan, setKabinetPilihan] = useState<Kabinet | null>(null);
  const kabinetAktif = kabinetEfektif(activeTab, kabinetPilihan, kabinetList);
  const kabinetAktifId = kabinetAktif?.id ?? null;
  const kabinetTertutup = !!kabinetAktif?.ditutup_pada;
  const reksabudayaId = kabinetList.find((k) => k.kode === "reksabudaya")?.id ?? null;
  const modulTerkunci = TAB_KUNCI_REKSABUDAYA.includes(activeTab);
  const kabinetTanpaAkses = modulTerkunci && reksabudayaId !== null && currentUserRole !== "super_admin" && currentUserKabinetId !== reksabudayaId;

  const pilihKabinet = (k: Kabinet) => {
    setKabinetPilihan(k);
    try {
      localStorage.setItem("himasi_kabinet_pilihan", k.id);
    } catch {}
  };

  const muatUlangKabinet = async () => {
    const daftar = await ambilKabinet();
    setKabinetList(daftar);
    setKabinetPilihan((sekarang) => daftar.find((k) => k.id === sekarang?.id) ?? sekarang);
  };

  const handleTampilkanPublik = async (id: string) => {
    await tampilkanPublik(id);
    await muatUlangKabinet();
    const nama = kabinetList.find((k) => k.id === id)?.nama ?? "kabinet";
    showToast(`Halaman publik kini menampilkan ${nama}.`);
    recordAuditLog({
      modul: "kartu-qr",
      aksi: `Mengalihkan halaman publik ke kabinet ${nama}`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log alih publik:", err));
  };

  const handleTutupKabinet = async (id: string, tutup: boolean) => {
    await tutupKabinet(id, tutup);
    await muatUlangKabinet();
    const nama = kabinetList.find((k) => k.id === id)?.nama ?? "kabinet";
    showToast(tutup ? `${nama} ditutup.` : `${nama} dibuka kembali.`);
    recordAuditLog({
      modul: "kartu-qr",
      aksi: `${tutup ? "Menutup" : "Membuka kembali"} kabinet ${nama}`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log tutup kabinet:", err));
  };

  const kabinetBolehDiubah = () => {
    if (!kabinetAktifId) {
      showToast("Pilih kabinet terlebih dahulu.");
      return false;
    }
    if (kabinetTertutup) {
      showToast("Kabinet ini sudah ditutup.");
      return false;
    }
    return true;
  };

  const [pengurusList, setPengurusList] = useState<PengurusMember[]>([]);
  const [loadingPengurus, setLoadingPengurus] = useState(false);
  const [pengurusDariDatabase, setPengurusDariDatabase] = useState(false);
  const pengurusListRef = useRef<PengurusMember[]>(pengurusList);

  useEffect(() => {
    pengurusListRef.current = pengurusList;
  }, [pengurusList]);

  // Buang cache lokal lama agar data terhapus tidak muncul lagi
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("himasi_kegiatan_list");
        localStorage.removeItem("himasi_absensi_logs");
        localStorage.removeItem("himasi_pengurus_list");
      } catch (e) {
        console.warn("Purge cache warning:", e);
      }
    }
  }, []);

  const [isPengurusModalOpen, setIsPengurusModalOpen] = useState(false);
  const [isImporPengurusOpen, setIsImporPengurusOpen] = useState(false);
  const [isKelolaKabinetOpen, setIsKelolaKabinetOpen] = useState(false);
  const [editingPengurus, setEditingPengurus] = useState<PengurusMember | null>(null);
  const [formPengurusNama, setFormPengurusNama] = useState("");
  const [formPengurusNim, setFormPengurusNim] = useState("");
  const [formPengurusDivisi, setFormPengurusDivisi] = useState<string>("BPH");
  const [formPengurusJabatan, setFormPengurusJabatan] = useState("");
  const [formPengurusEmail, setFormPengurusEmail] = useState("");
  const [formPengurusImage, setFormPengurusImage] = useState<string>(FOTO_DEFAULT);
  const [formPengurusToken, setFormPengurusToken] = useState("");
  const [formPengurusUrutan, setFormPengurusUrutan] = useState<number>(0);
  const [formPengurusKeanggotaan, setFormPengurusKeanggotaan] = useState<"" | "lama" | "baru">("");
  const [pengurusToToggle, setPengurusToToggle] = useState<PengurusMember | null>(null);
  const [tampilkanDemisioner, setTampilkanDemisioner] = useState(false);
  const [savingPengurus, setSavingPengurus] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pengurusToDelete, setPengurusToDelete] = useState<PengurusMember | null>(null);
  const [deletingPengurus, setDeletingPengurus] = useState(false);

  const [dokumenList, setDokumenList] = useState<DokumenOrganisasi[]>(DEFAULT_DOKUMEN_ORGANISASI);
  const [loadingDokumen, setLoadingDokumen] = useState(false);
  const [isDokumenModalOpen, setIsDokumenModalOpen] = useState(false);
  const [editingDokumen, setEditingDokumen] = useState<DokumenOrganisasi | null>(null);
  const [dokumenToDelete, setDokumenToDelete] = useState<DokumenOrganisasi | null>(null);
  const [deletingDokumen, setDeletingDokumen] = useState(false);
  const [savingDokumen, setSavingDokumen] = useState(false);
  const [savingKegiatan, setSavingKegiatan] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const [formDokumenJudul, setFormDokumenJudul] = useState("");
  const [formDokumenDeskripsi, setFormDokumenDeskripsi] = useState("");
  const [formDokumenFileUrl, setFormDokumenFileUrl] = useState("");
  const [formDokumenFileName, setFormDokumenFileName] = useState("");
  const [formDokumenFileSize, setFormDokumenFileSize] = useState("");
  const [formDokumenUrutan, setFormDokumenUrutan] = useState<number>(1);
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);

  const [copiedSQL, setCopiedSQL] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const basicUser = {
            email: session.user.email,
            id: session.user.id,
            full_name:
              session.user.user_metadata?.full_name ||
              session.user.email?.split("@")[0] ||
              "Pengurus HIMASI",
          };
          setUser(basicUser);

          const profile = await getCurrentUserProfile(basicUser);
          if (profile) {
            setProfileLoaded(true);
            setProfileError(false);
            setCurrentUserRole(profile.role);
            setCurrentUserKabinetId(profile.kabinet_id ?? null);
            if (profile.nama_lengkap) {
              setCurrentUserName(profile.nama_lengkap);
            } else {
              setCurrentUserName(basicUser.full_name);
            }
          } else {
            // Gagal memuat: pakai role lama; pemuatan pertama tampilkan galat
            setProfileError(true);
          }
        } else {
          setUser(null);
          setCurrentUserRole("misterius");
          setCurrentUserKabinetId(null);
          setProfileLoaded(false);
          setCurrentUserName("Pengurus HIMASI");
        }
      } catch (err) {
        console.warn("Gagal mengambil sesi:", err);
      } finally {
        setAuthLoading(false);
      }
    };

    fetchUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const basicUser = {
          email: session.user.email,
          id: session.user.id,
          full_name:
            session.user.user_metadata?.full_name ||
            session.user.email?.split("@")[0] ||
            "Pengurus HIMASI",
        };
        setUser(basicUser);

        const profile = await getCurrentUserProfile(basicUser);
        if (profile) {
          setProfileLoaded(true);
          setProfileError(false);
          setCurrentUserRole(profile.role);
          setCurrentUserKabinetId(profile.kabinet_id ?? null);
          if (profile.nama_lengkap) {
            setCurrentUserName(profile.nama_lengkap);
          } else {
            setCurrentUserName(basicUser.full_name);
          }
        } else {
          // Gagal memuat: pakai role lama; pemuatan pertama tampilkan galat
          setProfileError(true);
        }
      } else {
        setUser(null);
        setCurrentUserRole("misterius");
        setCurrentUserKabinetId(null);
        setProfileLoaded(false);
        setCurrentUserName("Pengurus HIMASI");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    // Tanpa akses sama sekali: halaman misterius, bukan 403
    if (!authLoading && user && profileLoaded && canAccessTab(currentUserRole, "overview") && !canAccessTab(currentUserRole, activeTab)) {
      router.push("/error/403");
    }
  }, [activeTab, currentUserRole, authLoading, user, profileLoaded, router]);

  const fetchAspirasi = useCallback(async () => {
    setLoadingAspirasi(true);
    try {
      const { data, error } = await supabase
        .from("aspirasi")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Supabase fetch error, memakai fallback data:", error.message);
        setAspirasiList(fallbackAspirasi);
        setIsUsingFallback(true);
      } else if (data && data.length > 0) {
        setAspirasiList(data);
        setIsUsingFallback(false);
      } else {
        setAspirasiList(fallbackAspirasi);
        setIsUsingFallback(true);
      }
    } catch (err) {
      console.warn("Gagal koneksi tabel Supabase:", err);
      setAspirasiList(fallbackAspirasi);
      setIsUsingFallback(true);
    } finally {
      setLoadingAspirasi(false);
    }
  }, []);

  useEffect(() => {
    if (!bolehMuatData) return;
    fetchAspirasi();
  }, [fetchAspirasi, bolehMuatData]);

  const fetchOverviewAuditLogs = useCallback(async () => {
    setLoadingOverviewAuditLogs(true);
    try {
      const logs = await getAuditLogs({ limit: 4 });
      setOverviewAuditLogs(logs);
    } catch (err) {
      console.warn("Gagal mengambil audit log overview:", err);
    } finally {
      setLoadingOverviewAuditLogs(false);
    }
  }, []);

  useEffect(() => {
    if (bolehMuatData && activeTab === "overview") {
      fetchOverviewAuditLogs();
    }
  }, [activeTab, fetchOverviewAuditLogs, bolehMuatData]);

  const fetchKegiatan = useCallback(async () => {
    setLoadingKegiatan(true);
    let loaded: KegiatanItem[] = [];

    try {
      const { data, error } = await supabase
        .from("kegiatan_absensi")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        const seen = new Set<string>();
        const uniqueItems: KegiatanItem[] = [];

        for (const row of data) {
          const key = `${(row.nama_kegiatan || "").trim().toLowerCase()}_${row.tanggal}`;
          if (!seen.has(key)) {
            seen.add(key);
            uniqueItems.push({
              id: row.id,
              nama: row.nama_kegiatan,
              tanggal: row.tanggal,
              jam: row.jam || row.keterangan || "09:00 WIB",
            });
          }
        }
        loaded = uniqueItems;
      }
    } catch (err) {
      console.warn("Koneksi Supabase kegiatan_absensi:", err);
    }

    setKegiatanList(loaded);

    if (loaded.length > 0) {
      setActiveKegiatan((prev) => {
        if (prev && loaded.some((k) => k.id === prev.id)) return prev;
        return loaded[0];
      });
    } else {
      setActiveKegiatan(null);
    }
    setLoadingKegiatan(false);
  }, []);

  const fetchAbsensiLogs = useCallback(async () => {
    let logs: AbsensiRecord[] = [];

    try {
      const { data, error } = await supabase
        .from("absensi_log")
        .select("*")
        .order("waktu_scan", { ascending: false });

      if (!error && data) {
        const currentPengurus =
          pengurusListRef.current && pengurusListRef.current.length > 0
            ? pengurusListRef.current
            : DAFTAR_PENGURUS_HIMASI;

        logs = data.map((row) => {
          const pengurus =
            currentPengurus.find(
              (p) =>
                p.nim === row.nim ||
                p.nama.toLowerCase() === row.nama_pengurus.toLowerCase()
            ) ||
            DAFTAR_PENGURUS_HIMASI.find(
              (p) =>
                p.nim === row.nim ||
                p.nama.toLowerCase() === row.nama_pengurus.toLowerCase()
            );
          const scanTime = new Date(row.waktu_scan);
          const waktuFormat = isNaN(scanTime.getTime())
            ? "-"
            : scanTime.toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              });

          return {
            id: row.id,
            pengurusId: pengurus?.id || `pengurus-${row.nim}`,
            nama: row.nama_pengurus,
            nim: row.nim,
            divisi: row.divisi || pengurus?.divisi || "HIMASI",
            jabatan: pengurus?.jabatan || "Pengurus HIMASI",
            image: pengurus?.image || FOTO_DEFAULT,
            kegiatan: row.nama_kegiatan,
            waktu: waktuFormat,
            status: (row.status as AbsensiRecord["status"]) || "Hadir",
            catatan: row.catatan || undefined,
          };
        });
      }
    } catch (err) {
      console.warn("Koneksi Supabase absensi_log:", err);
    }

    setAbsensiLogs(logs);
  }, []);

  const fetchPengurus = useCallback(async () => {
    if (!kabinetAktifId) {
      setPengurusList([]);
      setPengurusDariDatabase(false);
      return;
    }
    setLoadingPengurus(true);
    try {
      setPengurusList(sortPengurusMembers(await ambilAnggota(kabinetAktifId)));
      setPengurusDariDatabase(true);
    } catch (err) {
      console.warn("Gagal memuat anggota kabinet:", err);
      setPengurusList([]);
      setPengurusDariDatabase(false);
    } finally {
      setLoadingPengurus(false);
    }
  }, [kabinetAktifId]);

  const fetchDokumenList = useCallback(async () => {
    setLoadingDokumen(true);
    try {
      const data = await getDokumenOrganisasi();
      setDokumenList(data);
    } catch (err) {
      console.warn("fetchDokumenList error:", err);
      setDokumenList(DEFAULT_DOKUMEN_ORGANISASI);
    } finally {
      setLoadingDokumen(false);
    }
  }, []);

  useEffect(() => {
    if (!bolehMuatData) return;
    let batal = false;
    ambilKabinet()
      .then((daftar) => {
        if (batal) return;
        setKabinetList(daftar);
        let tersimpanId: string | null = null;
        try {
          tersimpanId = localStorage.getItem("himasi_kabinet_pilihan");
        } catch {}
        setKabinetPilihan(
          pilihKabinetAwal(daftar, { superAdmin: currentUserRole === "super_admin", kabinetAkunId: currentUserKabinetId, tersimpanId })
        );
      })
      .catch((err) => console.warn("Gagal memuat daftar kabinet:", err));
    return () => {
      batal = true;
    };
  }, [bolehMuatData, currentUserRole, currentUserKabinetId]);

  useEffect(() => {
    if (!bolehMuatData) return;
    fetchKegiatan();
    fetchAbsensiLogs();
    fetchPengurus();
    fetchDokumenList();

    const channel = supabase
      .channel("himasi_realtime_dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "kegiatan_absensi" },
        () => {
          fetchKegiatan();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "absensi_log" },
        () => {
          fetchAbsensiLogs();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "aspirasi" },
        () => {
          fetchAspirasi();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pengurus" },
        () => {
          fetchPengurus();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "keanggotaan" },
        () => {
          fetchPengurus();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "dokumen_organisasi" },
        () => {
          fetchDokumenList();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchKegiatan, fetchAbsensiLogs, fetchAspirasi, fetchPengurus, fetchDokumenList, bolehMuatData]);

  const handleAttendanceSuccess = (record: AbsensiRecord) => {
    setAbsensiLogs((prev) => [record, ...prev]);
    showToast(`Presensi ${record.nama} (${record.status}) berhasil disimpan ke Supabase!`);
  };

  /** Koreksi manual dari Rekap bila scanner bermasalah. Tidak optimistis: galat dilempar agar modal menampilkannya. */
  const handleSimpanAbsensiManual = async (
    anggota: { id: string; nim: string; nama: string; divisi: string; jabatan: string; image: string },
    namaKegiatan: string,
    status: "Hadir" | "Terlambat" | "Izin" | "Sakit" | "Belum Hadir",
    catatan: string
  ) => {
    const kunci = namaKegiatan.trim().toLowerCase();
    const ada = absensiLogs.find((l) => l.nim === anggota.nim && l.kegiatan.trim().toLowerCase() === kunci);
    const namaDb = ada?.kegiatan ?? namaKegiatan.trim();

    if (status === "Belum Hadir") {
      if (ada) {
        const { error } = await supabase.from("absensi_log").delete().eq("nim", anggota.nim).eq("nama_kegiatan", namaDb);
        if (error) throw new Error(error.message);
        setAbsensiLogs((prev) => prev.filter((l) => l !== ada));
      }
    } else {
      const catatanFinal = `Manual oleh ${currentUserName}${catatan.trim() ? `: ${catatan.trim()}` : ""}`.slice(0, 300);
      if (ada) {
        const { error } = await supabase
          .from("absensi_log")
          .update({ status, catatan: catatanFinal })
          .eq("nim", anggota.nim)
          .eq("nama_kegiatan", namaDb);
        if (error) throw new Error(error.message);
        setAbsensiLogs((prev) => prev.map((l) => (l === ada ? { ...l, status, catatan: catatanFinal } : l)));
      } else {
        const sekarang = new Date();
        const { data, error } = await supabase
          .from("absensi_log")
          .insert([
            {
              nama_pengurus: anggota.nama,
              nim: anggota.nim,
              divisi: anggota.divisi,
              nama_kegiatan: namaDb,
              status,
              waktu_scan: sekarang.toISOString(),
              catatan: catatanFinal,
            },
          ])
          .select("id")
          .single();
        if (error) throw new Error(error.message);
        const record: AbsensiRecord = {
          id: String(data?.id ?? `manual-${Date.now()}`),
          pengurusId: anggota.id,
          nama: anggota.nama,
          nim: anggota.nim,
          divisi: anggota.divisi,
          jabatan: anggota.jabatan,
          image: anggota.image,
          kegiatan: namaDb,
          waktu: sekarang.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          status,
          catatan: catatanFinal,
        };
        setAbsensiLogs((prev) => [record, ...prev]);
      }
    }

    recordAuditLog({
      modul: "absensi",
      aksi: `Mengubah presensi secara manual: ${anggota.nama} (${anggota.nim})`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
      detail: `Kegiatan: ${namaDb}, Status: ${ada?.status ?? "Belum Hadir"} menjadi ${status}${catatan.trim() ? `, Catatan: ${catatan.trim()}` : ""}`,
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log presensi manual:", err));
    showToast(`Presensi ${anggota.nama} diubah menjadi ${status}.`);
  };

  const handleSimpanKegiatan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNamaKegiatan.trim()) return;

    const namaTrim = formNamaKegiatan.trim();
    const tglVal = formTanggalKegiatan || new Date().toISOString().split("T")[0];
    const jamVal = formJamKegiatan.trim() || "09:00 WIB";

    let generatedId = `keg-${Date.now()}`;
    let isDbSaved = false;

    setSavingKegiatan(true);
    try {
      const { data, error } = await supabase
        .from("kegiatan_absensi")
        .insert([
          {
            nama_kegiatan: namaTrim,
            tanggal: tglVal,
            jam: jamVal,
            keterangan: jamVal,
          },
        ])
        .select();

      if (!error && data && data.length > 0 && data[0].id) {
        generatedId = data[0].id;
        isDbSaved = true;
      } else if (error) {
        console.warn("Catatan simpan kegiatan ke Supabase:", error.message);
      }
    } catch (err) {
      console.warn("Catatan simpan kegiatan ke Supabase:", err);
    } finally {
      setSavingKegiatan(false);
    }

    const newKegiatan: KegiatanItem = {
      id: generatedId,
      nama: namaTrim,
      tanggal: tglVal,
      jam: jamVal,
    };

    setKegiatanList((prev) => {
      const filtered = prev.filter(
        (k) =>
          k.id !== generatedId &&
          !(k.nama.trim().toLowerCase() === namaTrim.toLowerCase() && k.tanggal === tglVal)
      );
      return [newKegiatan, ...filtered];
    });
    setActiveKegiatan(newKegiatan);

    setFormNamaKegiatan("");
    setFormTanggalKegiatan(new Date().toISOString().split("T")[0]);
    setFormJamKegiatan("09:00 WIB");
    setIsTambahKegiatanModalOpen(false);

    if (isDbSaved) {
      showToast(`Kegiatan "${namaTrim}" berhasil disimpan ke Database Cloud Supabase!`);
    } else {
      showToast(`Kegiatan "${namaTrim}" berhasil dibuat.`);
    }

    recordAuditLog({
      modul: "absensi",
      aksi: `Membuat kegiatan presensi baru: "${namaTrim}"`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
      detail: `Tanggal: ${tglVal}, Jam: ${jamVal}, DB: ${isDbSaved ? "Cloud" : "Lokal"}`,
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log buat kegiatan:", err));
  };

  const handleRequestDeleteKegiatan = (id: string) => {
    const target =
      kegiatanList.find((k) => k.id === id) ||
      (activeKegiatan?.id === id ? activeKegiatan : null);
    if (target) {
      setKegiatanToDelete(target);
    }
  };

  const handleDeleteKegiatan = (id: string) => {
    handleRequestDeleteKegiatan(id);
  };

  const handleConfirmDeleteKegiatan = async () => {
    if (!kegiatanToDelete) return;
    setDeletingKegiatan(true);

    const targetId = kegiatanToDelete.id;
    const targetNama = kegiatanToDelete.nama.trim();
    const targetNamaLower = targetNama.toLowerCase();

    setKegiatanList((prev) =>
      prev.filter(
        (k) => k.id !== targetId && k.nama.trim().toLowerCase() !== targetNamaLower
      )
    );

    setAbsensiLogs((prev) =>
      prev.filter((l) => l.kegiatan.trim().toLowerCase() !== targetNamaLower)
    );

    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("himasi_kegiatan_list");
        localStorage.removeItem("himasi_absensi_logs");
      } catch {}
    }

    setActiveKegiatan((prev) => {
      if (!prev) return null;
      if (prev.id === targetId || prev.nama.trim().toLowerCase() === targetNamaLower) {
        const remaining = kegiatanList.filter(
          (k) => k.id !== targetId && k.nama.trim().toLowerCase() !== targetNamaLower
        );
        return remaining.length > 0 ? remaining[0] : null;
      }
      return prev;
    });

    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
      if (isUuid) {
        await supabase.from("kegiatan_absensi").delete().eq("id", targetId);
      }
      if (targetNama) {
        await supabase.from("kegiatan_absensi").delete().ilike("nama_kegiatan", targetNama);
        await supabase.from("absensi_log").delete().ilike("nama_kegiatan", targetNama);
      }
    } catch (err) {
      console.warn("Catatan hapus kegiatan dari Supabase:", err);
    } finally {
      setDeletingKegiatan(false);
      setKegiatanToDelete(null);
      showToast(`Kegiatan "${targetNama}" berhasil dihapus.`);
    }

    recordAuditLog({
      modul: "absensi",
      aksi: `Menghapus kegiatan presensi: "${targetNama}"`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
      detail: `ID: ${targetId}`,
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log hapus kegiatan:", err));
  };

  const handleDeleteSingleAbsensiLog = async (nim: string, namaKegiatan: string) => {
    const updatedLogs = absensiLogs.filter(
      (l) =>
        !(
          l.nim === nim &&
          l.kegiatan.trim().toLowerCase() === namaKegiatan.trim().toLowerCase()
        )
    );
    setAbsensiLogs(updatedLogs);

    try {
      await supabase
        .from("absensi_log")
        .delete()
        .eq("nim", nim)
        .ilike("nama_kegiatan", namaKegiatan.trim());
    } catch (err) {
      console.warn("Gagal hapus log dari Supabase:", err);
    }

    recordAuditLog({
      modul: "absensi",
      aksi: `Mereset riwayat presensi pengurus NIM ${nim}`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
      detail: `Kegiatan: ${namaKegiatan}`,
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log reset presensi pengurus:", err));

    showToast(`Presensi pengurus NIM ${nim} berhasil direset.`);
  };

  const handleResetAllAbsensiLogs = async (namaKegiatan: string) => {
    const updatedLogs = absensiLogs.filter(
      (l) => l.kegiatan.trim().toLowerCase() !== namaKegiatan.trim().toLowerCase()
    );
    setAbsensiLogs(updatedLogs);

    try {
      await supabase
        .from("absensi_log")
        .delete()
        .ilike("nama_kegiatan", namaKegiatan.trim());
    } catch (err) {
      console.warn("Gagal reset log dari Supabase:", err);
    }

    recordAuditLog({
      modul: "absensi",
      aksi: `Mereset seluruh data presensi untuk kegiatan "${namaKegiatan}"`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log reset all presensi:", err));

    showToast(`Seluruh presensi kegiatan "${namaKegiatan}" berhasil dikosongkan.`);
  };

  const handleUpdateStatus = async (
    id: string,
    newStatus: "baru" | "diproses" | "selesai"
  ) => {
    try {
      if (!isUsingFallback) {
        const { error } = await supabase
          .from("aspirasi")
          .update({ status: newStatus })
          .eq("id", id);

        if (error) throw error;
      }

      setAspirasiList((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
      );
      if (selectedAspirasi && selectedAspirasi.id === id) {
        setSelectedAspirasi((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      showToast(`Status aspirasi berhasil diubah ke ${newStatus}.`);

      recordAuditLog({
        modul: "aspirasi",
        aksi: `Memperbarui status aspirasi mahasiswa menjadi "${newStatus}"`,
        pengurus_nama: currentUserName,
        pengurus_role: currentUserRole,
        status: "berhasil",
        detail: `ID: ${id}`,
      }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log update status aspirasi:", err));
    } catch (err) {
      showToast("Gagal memperbarui status: " + (err as Error).message);
    }
  };

  const handleDeleteAspirasi = (id: string) => {
    const target = aspirasiList.find((item) => item.id === id);
    if (target) {
      setAspirasiToDelete(target);
    }
  };

  const handleConfirmDeleteAspirasi = async () => {
    if (!aspirasiToDelete) return;
    setDeletingAspirasi(true);
    const id = aspirasiToDelete.id;
    try {
      if (!isUsingFallback) {
        const { error } = await supabase.from("aspirasi").delete().eq("id", id);
        if (error) throw error;
      }
      setAspirasiList((prev) => prev.filter((item) => item.id !== id));
      if (selectedAspirasi?.id === id) {
        setSelectedAspirasi(null);
      }
      showToast("Catatan aspirasi mahasiswa berhasil dihapus.");

      recordAuditLog({
        modul: "aspirasi",
        aksi: `Menghapus aspirasi mahasiswa (ID: ${id})`,
        pengurus_nama: currentUserName,
        pengurus_role: currentUserRole,
        status: "berhasil",
        detail: `Pengirim: ${aspirasiToDelete.email || "Anonim"} (Angkatan ${aspirasiToDelete.angkatan || "-"})`,
      }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log hapus aspirasi:", err));
    } catch (err) {
      showToast("Gagal menghapus aspirasi: " + (err as Error).message);
    } finally {
      setDeletingAspirasi(false);
      setAspirasiToDelete(null);
    }
  };

  const handleOpenTambahPengurus = () => {
    if (!kabinetBolehDiubah()) return;
    setEditingPengurus(null);
    setFormPengurusNama("");
    setFormPengurusNim("");
    setFormPengurusDivisi(DAFTAR_DIVISI[0] || "PEMBINA");
    setFormPengurusJabatan("");
    setFormPengurusEmail("");
    setFormPengurusImage(FOTO_DEFAULT);
    setFormPengurusToken("");
    setFormPengurusUrutan(0);
    setFormPengurusKeanggotaan("");
    setIsPengurusModalOpen(true);
  };

  const handleOpenEditPengurus = (member: PengurusMember) => {
    if (!kabinetBolehDiubah()) return;
    setEditingPengurus(member);
    setFormPengurusNama(member.nama);
    setFormPengurusNim(member.nim);
    setFormPengurusDivisi(member.divisi);
    setFormPengurusJabatan(member.jabatan);
    setFormPengurusEmail(member.email || `${member.nim}@mahasiswa.atmaluhur.ac.id`);
    setFormPengurusImage(member.image || FOTO_DEFAULT);
    setFormPengurusToken(member.qrToken || generateQrToken(member.nim));
    setFormPengurusUrutan(member.urutan != null ? member.urutan : 0);
    setFormPengurusKeanggotaan(member.keanggotaan ?? "lama");
    setIsPengurusModalOpen(true);
  };

  const processAndUploadImage = async (file: File) => {
    setUploadingImage(true);
    try {
      if (!file.type.startsWith("image/")) {
        showToast("File yang dipilih harus berupa gambar (JPG, PNG, atau WebP)");
        return;
      }

      const { optimizedBlob, base64Url } = await new Promise<{
        optimizedBlob: Blob;
        base64Url: string;
      }>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = document.createElement("img");
          img.onload = () => {
            const maxDim = 600;
            let width = img.width;
            let height = img.height;
            if (width > height) {
              if (width > maxDim) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              }
            } else {
              if (height > maxDim) {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              resolve({
                optimizedBlob: file,
                base64Url: e.target?.result as string,
              });
              return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            const b64 = canvas.toDataURL("image/jpeg", 0.82);
            canvas.toBlob(
              (blob) => {
                resolve({
                  optimizedBlob: blob || file,
                  base64Url: b64,
                });
              },
              "image/jpeg",
              0.82
            );
          };
          img.onerror = reject;
          img.src = e.target?.result as string;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      setFormPengurusImage(base64Url);

      const cleanNim = formPengurusNim.trim() || "pengurus";
      const filePath = `foto_${cleanNim}_${Date.now()}.jpg`;

      const { data, error } = await supabase.storage
        .from("foto-pengurus")
        .upload(filePath, optimizedBlob, {
          contentType: "image/jpeg",
          cacheControl: "3600",
          upsert: true,
        });

      if (!error && data) {
        const { data: publicUrlData } = supabase.storage
          .from("foto-pengurus")
          .getPublicUrl(filePath);

        if (publicUrlData?.publicUrl) {
          setFormPengurusImage(publicUrlData.publicUrl);
          showToast("Foto berhasil diunggah ke Supabase Storage!");
        }
      } else {
        // Cadangan Base64 bila bucket belum ada
        console.warn("Storage upload note (fallback to base64):", error?.message);
        showToast("Foto berhasil dimuat & siap disimpan!");
      }
    } catch (err) {
      console.error("Gagal memproses upload foto:", err);
      showToast("Gagal memproses file foto.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSavePengurus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kabinetBolehDiubah() || !kabinetAktifId) return;
    const cleanDivisi = formPengurusDivisi || "BPH";
    let cleanNim = formPengurusNim.trim();
    if (!cleanNim && cleanDivisi === "PEMBINA") {
      cleanNim = `PEMBINA-${Date.now().toString().slice(-6)}`;
    }

    if (!formPengurusNama.trim() || !cleanNim) {
      showToast("Nama lengkap dan NIM wajib diisi!");
      return;
    }

    const cleanNama = formPengurusNama.trim().toUpperCase();
    const cleanJabatan = formPengurusJabatan.trim() || `Pengurus ${cleanDivisi}`;
    const cleanEmail = formPengurusEmail.trim() || `${cleanNim}@mahasiswa.atmaluhur.ac.id`;
    const cleanImage = formPengurusImage.trim() || FOTO_DEFAULT;
    const cleanToken = formPengurusToken.trim() || generateQrToken(cleanNim);
    const cleanUrutan = formPengurusUrutan > 0 ? formPengurusUrutan : 0;
    const pilihStatus = cleanDivisi === "PEMBINA" ? "lama" : formPengurusKeanggotaan;
    if (!pilihStatus) {
      showToast("Pilih status keanggotaan: anggota lama atau anggota baru.");
      return;
    }

    const duplicate = pengurusList.some(
      (p) =>
        p.nim.toLowerCase() === cleanNim.toLowerCase() &&
        (!editingPengurus || p.id !== editingPengurus.id)
    );
    if (duplicate) {
      showToast(`Error: NIM "${cleanNim}" sudah terdaftar untuk anggota lain!`);
      return;
    }

    setSavingPengurus(true);
    try {
      if (editingPengurus) {
        if (!editingPengurus.keanggotaanId) {
          throw new Error("Data anggota belum termuat dari database. Muat ulang halaman.");
        }
        const identitasBerubah =
          cleanNama !== editingPengurus.nama || cleanEmail !== editingPengurus.email ||
          cleanImage !== editingPengurus.image || cleanToken !== editingPengurus.qrToken;
        // identitas milik orang, bukan kabinet: jangan disentuh bila tidak berubah (orang di dua kabinet hanya bisa diubah Super Admin)
        if (identitasBerubah) {
          await ubahIdentitas(editingPengurus.id, { nama: cleanNama, email: cleanEmail, fotoUrl: cleanImage, qrToken: cleanToken });
        }
        await ubahKeanggotaan(editingPengurus.keanggotaanId, { jabatan: cleanJabatan, divisi: cleanDivisi, urutan: cleanUrutan, status: pilihStatus });
        setSelectedPengurusCard((kartu) =>
          kartu && kartu.id === editingPengurus.id
            ? { ...kartu, nama: cleanNama, email: cleanEmail, image: cleanImage, qrToken: cleanToken, jabatan: cleanJabatan, divisi: cleanDivisi, urutan: cleanUrutan, keanggotaan: pilihStatus }
            : kartu
        );
        recordAuditLog({
          modul: "kartu-qr",
          aksi: `Memperbarui profil & QR token anggota: ${cleanNama} (${cleanNim})`,
          pengurus_nama: currentUserName,
          pengurus_role: currentUserRole,
          status: "berhasil",
          detail: `Kabinet: ${kabinetAktif?.nama}, Jabatan: ${cleanJabatan}, Divisi: ${cleanDivisi}, Email: ${cleanEmail}`,
        }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log update pengurus:", err));
        showToast(`Data pengurus "${cleanNama}" berhasil diperbarui!`);
      } else {
        await tambahAnggota(kabinetAktifId, {
          nim: cleanNim, nama: cleanNama, email: cleanEmail, fotoUrl: cleanImage, qrToken: cleanToken,
          jabatan: cleanJabatan, divisi: cleanDivisi, urutan: cleanUrutan, status: pilihStatus,
        });
        recordAuditLog({
          modul: "kartu-qr",
          aksi: `Menambahkan anggota pengurus & menerbitkan kartu QR: ${cleanNama} (${cleanNim})`,
          pengurus_nama: currentUserName,
          pengurus_role: currentUserRole,
          status: "berhasil",
          detail: `Kabinet: ${kabinetAktif?.nama}, Jabatan: ${cleanJabatan}, Divisi: ${cleanDivisi}, Email: ${cleanEmail}, Status: ${pilihStatus}`,
        }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log create pengurus:", err));
        showToast(`Anggota "${cleanNama}" berhasil ditambahkan ke ${kabinetAktif?.nama}!`);
      }
      await fetchPengurus();
      setIsPengurusModalOpen(false);
    } catch (err) {
      showToast(`Gagal menyimpan anggota: ${err instanceof Error ? err.message : "kesalahan tidak dikenal"}`);
    } finally {
      setSavingPengurus(false);
    }
  };

  const handleImporPengurus = async (baris: BarisPengurusImpor[]) => {
    if (!kabinetBolehDiubah() || !kabinetAktifId) throw new Error("Pilih kabinet yang terbuka untuk perubahan.");
    const hasil = await imporAnggota(
      kabinetAktifId,
      baris.map<BarisImporRpc>((b) => ({
        nim: b.nim,
        nama: b.nama,
        divisi: b.divisi,
        jabatan: b.jabatan,
        email: b.email,
        qr_token: generateQrToken(b.nim),
        keanggotaan: b.keanggotaan,
      }))
    );

    await fetchPengurus();
    const baru = baris.filter((b) => b.keanggotaan === "baru").length;
    showToast(`${hasil.dibuat + hasil.ditambahkan} anggota berhasil diimpor ke ${kabinetAktif?.nama}.`);
    recordAuditLog({
      modul: "kartu-qr",
      aksi: `Impor ${hasil.dibuat + hasil.ditambahkan} anggota pengurus ke ${kabinetAktif?.nama}`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
      detail: `Kartu baru: ${hasil.dibuat}, ditambahkan dari kabinet lain: ${hasil.ditambahkan}, dilewati: ${hasil.dilewati}. Status baru: ${baru}, lama: ${baris.length - baru}`,
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log impor pengurus:", err));
    return hasil;
  };

  const handleKonfirmasiToggleAktif = async () => {
    const member = pengurusToToggle;
    if (!member) return;
    const aktifBaru = member.aktif === false;
    if (!member.keanggotaanId) {
      showToast("Data anggota belum termuat dari database. Muat ulang halaman.");
      return;
    }
    setSavingPengurus(true);
    try {
      await setAktif(member.keanggotaanId, aktifBaru);
    } catch (err) {
      setSavingPengurus(false);
      showToast(`Gagal ${aktifBaru ? "mengaktifkan" : "menonaktifkan"} anggota: ${err instanceof Error ? err.message : "kesalahan tidak dikenal"}`);
      return;
    }
    setSavingPengurus(false);
    setPengurusList((daftar) => daftar.map((p) => (p.id === member.id ? { ...p, aktif: aktifBaru } : p)));
    setPengurusToToggle(null);
    showToast(`${member.nama} ${aktifBaru ? "diaktifkan kembali" : "dinonaktifkan (demisioner)"}.`);
    recordAuditLog({
      modul: "kartu-qr",
      aksi: `${aktifBaru ? "Mengaktifkan kembali" : "Menonaktifkan (demisioner)"} anggota: ${member.nama} (${member.nim})`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
      detail: `Divisi: ${member.divisi}, Jabatan: ${member.jabatan}`,
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log status anggota:", err));
  };

  const handleRequestDeletePengurus = (member: PengurusMember) => {
    if (!kabinetBolehDiubah()) return;
    setSelectedPengurusCard(null);
    setPengurusToDelete(member);
  };

  const handleConfirmDeletePengurus = async () => {
    if (!pengurusToDelete) return;
    if (!pengurusToDelete.keanggotaanId) {
      showToast("Data anggota belum termuat dari database. Muat ulang halaman.");
      return;
    }
    setDeletingPengurus(true);

    const targetId = pengurusToDelete.id;
    const targetNim = pengurusToDelete.nim;
    const targetNama = pengurusToDelete.nama;

    try {
      await hapusAnggota(pengurusToDelete.keanggotaanId);
    } catch (err) {
      setDeletingPengurus(false);
      showToast(`Gagal mengeluarkan anggota: ${err instanceof Error ? err.message : "kesalahan tidak dikenal"}`);
      return;
    }

    setPengurusList((prev) => prev.filter((p) => p.id !== targetId));
    if (selectedPengurusCard?.id === targetId) {
      setSelectedPengurusCard(null);
    }
    recordAuditLog({
      modul: "kartu-qr",
      aksi: `Mengeluarkan anggota dari ${kabinetAktif?.nama}: ${targetNama} (${targetNim})`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
      detail: `ID: ${targetId}, NIM: ${targetNim}`,
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log delete pengurus:", err));

    setDeletingPengurus(false);
    setPengurusToDelete(null);
    showToast(`"${targetNama}" dikeluarkan dari ${kabinetAktif?.nama}.`);
  };

  const handleOpenTambahDokumen = () => {
    setEditingDokumen(null);
    setFormDokumenJudul("");
    setFormDokumenDeskripsi("");
    setFormDokumenFileUrl("");
    setFormDokumenFileName("");
    setFormDokumenFileSize("");
    setFormDokumenUrutan((dokumenList.length || 0) + 1);
    setIsDokumenModalOpen(true);
  };

  const handleOpenEditDokumen = (doc: DokumenOrganisasi) => {
    setEditingDokumen(doc);
    setFormDokumenJudul(doc.judul);
    setFormDokumenDeskripsi(doc.deskripsi);
    setFormDokumenFileUrl(doc.file_url);
    setFormDokumenFileName(doc.file_name);
    setFormDokumenFileSize(doc.file_size || "");
    setFormDokumenUrutan(doc.urutan || 1);
    setIsDokumenModalOpen(true);
  };

  const handleProcessPdfFile = async (file: File) => {
    setUploadingPdf(true);
    try {
      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        showToast("Berkas yang dipilih harus berupa dokumen PDF (.pdf)");
        return;
      }

      if (file.size > 26214400) {
        showToast("Ukuran berkas melebihi batas maksimal 25 MB");
        return;
      }

      const res = await uploadDokumenPdf(file);
      if (res) {
        setFormDokumenFileUrl(res.url);
        setFormDokumenFileName(res.fileName);
        setFormDokumenFileSize(res.fileSize);
        showToast(`Berkas PDF "${file.name}" siap disimpan!`);
      }
    } catch (err: any) {
      console.error("Gagal mengunggah PDF:", err);
      showToast(err?.message || "Gagal mengunggah berkas PDF.");
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSaveDokumen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDokumenJudul.trim() || !formDokumenDeskripsi.trim()) {
      showToast("Judul dan deskripsi dokumen wajib diisi!");
      return;
    }

    if (!formDokumenFileUrl) {
      showToast("Silakan pilih berkas PDF dokumen terlebih dahulu!");
      return;
    }

    setSavingDokumen(true);

    if (editingDokumen) {
      const updated = await updateDokumen(editingDokumen.id, {
        judul: formDokumenJudul,
        deskripsi: formDokumenDeskripsi,
        file_url: formDokumenFileUrl,
        file_name: formDokumenFileName,
        file_size: formDokumenFileSize,
        urutan: formDokumenUrutan,
      });

      if (!updated) {
        showToast("Peringatan: Gagal sinkron ke database Supabase! Pastikan tabel telah dibuat di SQL Editor.");
      } else {
        showToast(`Dokumen "${formDokumenJudul}" berhasil diperbarui di Supabase!`);
      }

      recordAuditLog({
        modul: "dokumen",
        aksi: `Memperbarui dokumen organisasi: "${formDokumenJudul}"`,
        pengurus_nama: currentUserName,
        pengurus_role: currentUserRole,
        status: "berhasil",
        detail: `Berkas: ${formDokumenFileName || "-"}, Ukuran: ${formDokumenFileSize || "-"}`,
      }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log update dokumen:", err));

      setDokumenList((prev) =>
        prev
          .map((d) =>
            d.id === editingDokumen.id
              ? {
                  ...d,
                  judul: formDokumenJudul,
                  deskripsi: formDokumenDeskripsi,
                  file_url: formDokumenFileUrl,
                  file_name: formDokumenFileName,
                  file_size: formDokumenFileSize,
                  urutan: formDokumenUrutan,
                }
              : d
          )
          .sort((a, b) => (a.urutan || 0) - (b.urutan || 0))
      );
    } else {
      const created = await createDokumen({
        judul: formDokumenJudul,
        deskripsi: formDokumenDeskripsi,
        file_url: formDokumenFileUrl,
        file_name: formDokumenFileName,
        file_size: formDokumenFileSize,
        urutan: formDokumenUrutan,
      });

      if (created) {
        setDokumenList((prev) =>
          [...prev, created].sort((a, b) => (a.urutan || 0) - (b.urutan || 0))
        );
        showToast(`Dokumen "${formDokumenJudul}" berhasil disimpan ke database Supabase!`);
      } else {
        const localDoc: DokumenOrganisasi = {
          id: `doc-${Date.now()}`,
          judul: formDokumenJudul,
          deskripsi: formDokumenDeskripsi,
          file_url: formDokumenFileUrl,
          file_name: formDokumenFileName,
          file_size: formDokumenFileSize,
          urutan: formDokumenUrutan,
        };
        setDokumenList((prev) =>
          [...prev, localDoc].sort((a, b) => (a.urutan || 0) - (b.urutan || 0))
        );
        showToast("Peringatan: Tersimpan lokal di browser. Tabel 'dokumen_organisasi' belum dibuat di Supabase!");
      }

      recordAuditLog({
        modul: "dokumen",
        aksi: `Mengunggah & menerbitkan dokumen organisasi: "${formDokumenJudul}"`,
        pengurus_nama: currentUserName,
        pengurus_role: currentUserRole,
        status: "berhasil",
        detail: `Berkas: ${formDokumenFileName || "-"}, Ukuran: ${formDokumenFileSize || "-"}`,
      }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log create dokumen:", err));
    }

    setSavingDokumen(false);
    setIsDokumenModalOpen(false);
  };

  const handleConfirmDeleteDokumen = async () => {
    if (!dokumenToDelete) return;
    setDeletingDokumen(true);
    const targetId = dokumenToDelete.id;
    const targetJudul = dokumenToDelete.judul;

    const deleted = await deleteDokumen(targetId);
    if (!deleted) {
      showToast("Peringatan: Gagal menghapus dari Supabase! Pastikan tabel telah dibuat di SQL Editor.");
    } else {
      showToast(`Dokumen "${targetJudul}" berhasil dihapus dari Supabase.`);
    }

    recordAuditLog({
      modul: "dokumen",
      aksi: `Menghapus dokumen organisasi: "${targetJudul}"`,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
      detail: `ID: ${targetId}`,
    }).catch((err) => console.warn("[dashboard] Gagal mencatat audit log delete dokumen:", err));

    setDokumenList((prev) => prev.filter((d) => d.id !== targetId));
    setDeletingDokumen(false);
    setDokumenToDelete(null);
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      router.push("/login");
    } catch (err) {
      console.error("Gagal logout:", err);
    }
  };

  const sqlScriptContent = `-- Jangan matikan RLS dan jangan buat policy tulis yang terbuka.
-- Database baru: jalankan lib/supabase/schema.sql, lalu berkas di supabase/migrations/
-- berurutan menurut tanggal.
-- Database yang sudah berjalan: jalankan hanya berkas migrasi yang belum diterapkan.
-- Syarat dan waktu menjalankan tiap berkas tertulis di komentar bagian atasnya.`;

  const handleCopySQL = () => {
    navigator.clipboard.writeText(sqlScriptContent);
    setCopiedSQL(true);
    setTimeout(() => setCopiedSQL(false), 2000);
  };

  const filteredAspirasi = aspirasiList.filter((item) => {
    const matchStatus = statusFilter === "semua" || item.status === statusFilter;
    const matchSearch =
      item.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.pesan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.angkatan.includes(searchQuery);
    return matchStatus && matchSearch;
  });

  // Dosen pembina tidak ikut presensi dan rekap
  const studentPengurusList = useMemo(
    () => pengurusList.filter((p) => p.divisi !== "PEMBINA"),
    [pengurusList]
  );

  const scanPengurusList = useMemo(() => studentPengurusList.filter((p) => p.aktif !== false), [studentPengurusList]);

  const filteredPengurusCards = useMemo(() => {
    return sortPengurusMembers(
      pengurusList.filter((p) => {
        if (p.aktif === false && !tampilkanDemisioner) return false;
        const matchDivisi =
          divisiFilterCard === "SEMUA" || p.divisi === divisiFilterCard;
        const matchSearch =
          p.nama.toLowerCase().includes(searchPengurus.toLowerCase()) ||
          p.nim.includes(searchPengurus) ||
          p.jabatan.toLowerCase().includes(searchPengurus.toLowerCase());
        return matchDivisi && matchSearch;
      })
    );
  }, [pengurusList, divisiFilterCard, searchPengurus, tampilkanDemisioner]);

  const countBaru = aspirasiList.filter((a) => a.status === "baru").length;
  const currentLogs = activeKegiatan
    ? absensiLogs.filter(
        (l) => l.kegiatan.trim().toLowerCase() === activeKegiatan.nama.trim().toLowerCase()
      )
    : [];
  const totalHadir = currentLogs.filter((l) => l.status === "Hadir").length;
  const totalTerlambat = currentLogs.filter((l) => l.status === "Terlambat").length;

  // sisi = tampil di kolom kanan scanner (desktop): tersusun ke bawah dan tombol selebar kolom
  const ringkasanPresensi = (sisi: boolean) => (
    <div
      className={`bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 flex flex-col gap-3 text-xs shadow-none ${
        sisi ? "p-3" : "p-4 sm:flex-row items-center justify-between"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
          <FileXls className="w-4 h-4" />
        </div>
        <div>
          <h4 className="font-semibold text-xs text-[#00296E] dark:text-white uppercase tracking-wider">
            Presensi Terdata: <span className="font-mono text-emerald-600 dark:text-emerald-400">{totalHadir} Hadir</span>
            {totalTerlambat > 0 && <span className="font-mono text-amber-600 dark:text-amber-400">, {totalTerlambat} Terlambat</span>}
          </h4>
          <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
            {sisi
              ? "Tabel lengkap dan cetak PDF ada di Rekap Absensi."
              : "Tabel rekapitulasi kehadiran lengkap dan tombol cetak PDF resmi format kop surat dapat dibuka di Rekap Absensi."}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => handleTabChange("rekap-absensi")}
        className={`max-lg:min-h-10 px-3.5 py-2 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white font-semibold text-xs uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer ${
          sisi ? "w-full justify-center" : "shrink-0"
        }`}
      >
        <span>Buka Rekap Absensi</span>
        <CaretRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  if (authLoading || !user || !profileLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#00173d] via-[#00296E] to-[#00173d] flex flex-col items-center justify-center p-4 text-white">
        <div className="w-16 h-16 rounded-2xl bg-white/10 p-2.5 flex items-center justify-center mb-4 shadow-2xl border border-white/20 backdrop-blur-md animate-pulse">
          <img
            src="/logo-himasi.png"
            alt="Logo HIMASI"
            className="w-full h-full object-contain"
          />
        </div>
        {profileError && user && !authLoading ? (
          <div role="alert" className="flex flex-col items-center gap-3 text-sky-100 text-xs font-semibold text-center">
            <span>Gagal memuat profil dan role Anda. Periksa koneksi, lalu muat ulang.</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1.5 border border-white/30 hover:bg-white/10 cursor-pointer"
            >
              Muat ulang
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 text-sky-200 text-xs font-semibold">
            <ArrowsClockwise className="w-4 h-4 animate-spin text-sky-400" />
            <span>Memeriksa hak akses pengurus...</span>
          </div>
        )}
      </div>
    );
  }


  if (!canAccessTab(currentUserRole, "overview")) {
    return <AkunTanpaRole email={user.email} onLogout={handleLogout} />;
  }

  return (
    <div
      className={`min-h-screen ${theme === "dark" ? "dark bg-[#001740] text-slate-100" : "bg-white text-slate-900"} flex flex-col font-poppins selection:bg-[#00296E] selection:text-white dark:selection:bg-[#38BDF8] dark:selection:text-[#001740] transition-colors duration-150`}
      data-theme={theme}
    >
      <OfflineBanner />
      {/* GAYA 1: SWISS MINIMALIST GRID (desktop) */}
      <header className="no-print hidden lg:flex w-full h-14 bg-white dark:bg-[#001438] border-b border-[#00296E]/20 dark:border-white/10 sticky top-0 z-50 items-stretch select-none">
        <div className="w-64 min-w-[16rem] shrink-0 border-r border-[#00296E]/20 dark:border-white/10 px-5 flex items-center justify-between bg-white dark:bg-[#001438]">
          <button
            type="button"
            onClick={() => handleTabChange("overview")}
            className="flex items-center gap-2 group cursor-pointer text-left"
          >
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[#00296E] dark:text-white uppercase font-poppins">
              HIMASI/ADMIN
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden flex items-center justify-center min-w-10 min-h-10 p-1 text-[#00296E] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Toggle Sidebar"
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-stretch overflow-x-auto no-scrollbar flex-1">
          <button
            type="button"
            onClick={() => handleTabChange("overview")}
            className={`px-3.5 xl:px-5 2xl:px-6 h-full flex items-center text-xs tracking-tight border-r border-[#00296E]/20 dark:border-white/10 transition-colors whitespace-nowrap cursor-pointer select-none shrink-0 ${
              activeTab === "overview"
                ? "font-extrabold text-[#00296E] dark:text-white border-b-2 border-b-[#00296E] dark:border-b-[#38BDF8] bg-white dark:bg-[#001438]"
                : "font-semibold text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.02]"
            }`}
          >
            01. Ringkasan
          </button>

          {tabPertama("berita") && (
            <button
              type="button"
              onClick={() => handleTabChange(tabPertama("berita")!)}
              className={`px-3.5 xl:px-5 2xl:px-6 h-full flex items-center text-xs tracking-tight border-r border-[#00296E]/20 dark:border-white/10 transition-colors whitespace-nowrap cursor-pointer select-none shrink-0 ${
                (KELOMPOK_TAB.berita as readonly string[]).includes(activeTab)
                  ? "font-extrabold text-[#00296E] dark:text-white border-b-2 border-b-[#00296E] dark:border-b-[#38BDF8] bg-white dark:bg-[#001438]"
                  : "font-semibold text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              }`}
            >
              02. Berita &amp; Aspirasi
            </button>
          )}

          {tabPertama("organisasi") && (
            <button
              type="button"
              onClick={() => handleTabChange(tabPertama("organisasi")!)}
              className={`px-3.5 xl:px-5 2xl:px-6 h-full flex items-center text-xs tracking-tight border-r border-[#00296E]/20 dark:border-white/10 transition-colors whitespace-nowrap cursor-pointer select-none shrink-0 ${
                (KELOMPOK_TAB.organisasi as readonly string[]).includes(activeTab)
                  ? "font-extrabold text-[#00296E] dark:text-white border-b-2 border-b-[#00296E] dark:border-b-[#38BDF8] bg-white dark:bg-[#001438]"
                  : "font-semibold text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              }`}
            >
              03. Organisasi &amp; Arsip
            </button>
          )}

          {tabPertama("presensi") && (
            <button
              type="button"
              onClick={() => handleTabChange(tabPertama("presensi")!)}
              className={`px-3.5 xl:px-5 2xl:px-6 h-full flex items-center text-xs tracking-tight border-r border-[#00296E]/20 dark:border-white/10 transition-colors whitespace-nowrap cursor-pointer select-none shrink-0 ${
                (KELOMPOK_TAB.presensi as readonly string[]).includes(activeTab)
                  ? "font-extrabold text-[#00296E] dark:text-white border-b-2 border-b-[#00296E] dark:border-b-[#38BDF8] bg-white dark:bg-[#001438]"
                  : "font-semibold text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              }`}
            >
              04. Operasional Presensi
            </button>
          )}

          {tabPertama("sistem") && (
            <button
              type="button"
              onClick={() => handleTabChange(tabPertama("sistem")!)}
              className={`px-3.5 xl:px-5 2xl:px-6 h-full flex items-center text-xs tracking-tight border-r border-[#00296E]/20 dark:border-white/10 transition-colors whitespace-nowrap cursor-pointer select-none shrink-0 ${
                (KELOMPOK_TAB.sistem as readonly string[]).includes(activeTab)
                  ? "font-extrabold text-[#00296E] dark:text-white border-b-2 border-b-[#00296E] dark:border-b-[#38BDF8] bg-white dark:bg-[#001438]"
                  : "font-semibold text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              }`}
            >
              05. Sistem &amp; Keamanan
            </button>
          )}
        </div>

        <div className="flex items-stretch shrink-0">
          <button
            type="button"
            onClick={fetchAspirasi}
            disabled={loadingAspirasi}
            title="Muat Ulang Data"
            className="h-full px-3.5 border-l border-[#00296E]/20 dark:border-white/10 hover:bg-[#00296E]/5 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white transition-colors cursor-pointer flex items-center justify-center"
          >
            <ArrowsClockwise className={`w-3.5 h-3.5 ${loadingAspirasi ? "animate-spin text-[#00296E] dark:text-[#38BDF8]" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => setIsCommandPaletteOpen(true)}
            title="Buka Command Palette (Ctrl + K)"
            className="h-full px-3.5 border-l border-[#00296E]/20 dark:border-white/10 hover:bg-[#00296E]/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer flex items-center gap-2 text-xs font-mono"
            aria-label="Cari Perintah (Ctrl+K)"
          >
            <MagnifyingGlass className="w-3.5 h-3.5 text-[#0094E0] dark:text-[#38BDF8]" />
            <span className="hidden xl:inline text-[11px] text-slate-500 dark:text-slate-400">Cari...</span>
            <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-[#00296E]/5 dark:bg-white/10 border border-[#00296E]/15 dark:border-white/10">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "light" ? "Ganti ke Mode Gelap (Midnight Swiss)" : "Ganti ke Mode Terang (Pure White)"}
            className="h-full px-4 border-l border-[#00296E]/20 dark:border-white/10 hover:bg-[#00296E]/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer flex items-center gap-2 text-xs font-mono font-bold"
            aria-label="Toggle Theme"
          >
            {theme === "light" ? (
              <>
                <Moon className="w-3.5 h-3.5 text-[#00296E]" />
                <span className="hidden sm:inline">MODE GELAP</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline text-amber-300">MODE TERANG</span>
              </>
            )}
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-screen lg:min-h-[calc(100vh-56px)] relative overflow-hidden">
        
        <aside
          className={`no-print fixed inset-y-0 left-0 z-40 w-64 max-lg:w-72 min-w-[16rem] shrink-0 bg-white dark:bg-[#001438] text-slate-800 dark:text-slate-200 border-r border-[#00296E]/20 dark:border-white/10 flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:h-[calc(100vh-56px)] ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Header Mobile Drawer Sidebar */}
          <div className="lg:hidden p-4 border-b border-[#00296E]/20 dark:border-white/10 flex items-center justify-between bg-white dark:bg-[#001233]">
            <span className="font-extrabold text-xs text-[#00296E] dark:text-white tracking-tight uppercase">
              HIMASI/ADMIN
            </span>
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  setIsCommandPaletteOpen(true);
                }}
                title="Pencarian Cepat Modul (Ctrl+K)"
                className="flex items-center justify-center min-w-10 min-h-10 p-1.5 text-slate-500 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white cursor-pointer"
                aria-label="Pencarian Cepat Modul"
              >
                <MagnifyingGlass className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={fetchAspirasi}
                disabled={loadingAspirasi}
                title="Muat Ulang Data"
                className="flex items-center justify-center min-w-10 min-h-10 p-1.5 text-slate-500 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white cursor-pointer"
                aria-label="Muat Ulang Data"
              >
                <ArrowsClockwise className={`w-3.5 h-3.5 ${loadingAspirasi ? "animate-spin text-[#00296E] dark:text-[#38BDF8]" : ""}`} />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === "light" ? "Ganti ke Mode Gelap" : "Ganti ke Mode Terang"}
                className="flex items-center justify-center min-w-10 min-h-10 p-1.5 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Toggle Theme"
              >
                {theme === "light" ? (
                  <Moon className="w-3.5 h-3.5 text-[#00296E]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-center min-w-10 min-h-10 p-1.5 rounded-none text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Tutup Sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pb-4">
            <div className="px-5 pt-4 pb-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-poppins">
              NAVIGASI UTAMA
            </div>
            <nav className="space-y-0.5 px-3">
              <button
                type="button"
                onClick={() => handleTabChange("overview")}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                  activeTab === "overview"
                    ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                    : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                }`}
              >
                <span>Overview</span>
                {activeTab === "overview" && <span className="font-mono text-sm leading-none">&rarr;</span>}
              </button>
            </nav>

            {tabPertama("berita") && (
              <>
              <div className="px-5 pt-5 pb-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-poppins">
                01. BERITA &amp; ASPIRASI
              </div>
              <nav className="space-y-0.5 px-3">
                {canAccessTab(currentUserRole, "berita") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("berita")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "berita"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Berita</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                        {beritaList.length > 0 ? beritaList.length : 24}
                      </span>
                      {activeTab === "berita" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                    </div>
                  </button>
                )}

                {canAccessTab(currentUserRole, "apresiasi") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("apresiasi")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "apresiasi"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Apresia-SI Mahasiswa</span>
                    {activeTab === "apresiasi" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "aspirasi") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("aspirasi")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "aspirasi"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Kotak Aspirasi</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                        {aspirasiList.length > 0 ? aspirasiList.length : 12}
                      </span>
                      {activeTab === "aspirasi" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                    </div>
                  </button>
                )}
              </nav>
              </>
            )}

            {tabPertama("organisasi") && (
              <>
              <div className="px-5 pt-5 pb-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-poppins">
                02. ORGANISASI &amp; ARSIP
              </div>
              <nav className="space-y-0.5 px-3">
                {canAccessTab(currentUserRole, "kartu-qr") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("kartu-qr")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "kartu-qr"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Kartu QR &amp; Profil</span>
                    {activeTab === "kartu-qr" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "kalender") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("kalender")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "kalender"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Kalender Agenda</span>
                    {activeTab === "kalender" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "dokumen") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("dokumen")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "dokumen"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Dokumen Organisasi</span>
                    {activeTab === "dokumen" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "persuratan") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("persuratan")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "persuratan"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Persuratan</span>
                    {activeTab === "persuratan" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "kas") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("kas")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "kas"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Kas Organisasi</span>
                    {activeTab === "kas" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "voting") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("voting")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "voting"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>E-Voting Pemilihan</span>
                    {activeTab === "voting" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "content-planner") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("content-planner")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "content-planner"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Content Planner</span>
                    {activeTab === "content-planner" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "shortlink") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("shortlink")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "shortlink"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Tautan &amp; QR</span>
                    {activeTab === "shortlink" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "sertifikat") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("sertifikat")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "sertifikat"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Sertifikat</span>
                    {activeTab === "sertifikat" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}
              </nav>
              </>
            )}

            {tabPertama("presensi") && (
              <>
              <div className="px-5 pt-5 pb-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-poppins">
                03. OPERASIONAL PRESENSI
              </div>
              <nav className="space-y-0.5 px-3">
                {canAccessTab(currentUserRole, "absensi") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("absensi")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "absensi"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Absensi Kegiatan QR</span>
                    {activeTab === "absensi" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "rekap-absensi") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("rekap-absensi")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "rekap-absensi"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Rekapitulasi Presensi</span>
                    {activeTab === "rekap-absensi" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}
              </nav>
              </>
            )}

            {tabPertama("sistem") && (
              <>
              <div className="px-5 pt-5 pb-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-poppins">
                04. SISTEM &amp; KEAMANAN
              </div>
              <nav className="space-y-0.5 px-3">
                {canAccessTab(currentUserRole, "banner") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("banner")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "banner"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Pengaturan &amp; Mode</span>
                    {activeTab === "banner" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {canAccessTab(currentUserRole, "database") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("database")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "database"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Supabase Database</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                      {activeTab === "database" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                    </div>
                  </button>
                )}

                {canAccessTab(currentUserRole, "users") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("users")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "users"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Manajemen Pengguna</span>
                    {activeTab === "users" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}

                {(currentUserRole === "super_admin" || currentUserRole === "bph") && canAccessTab(currentUserRole, "audit-log") && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("audit-log")}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer rounded-none ${
                      activeTab === "audit-log"
                        ? "bg-[#00296E]/5 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] font-bold border-l-[3px] border-[#00296E] dark:border-[#38BDF8]"
                        : "text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-[#00296E]/[0.02] dark:hover:bg-white/5 border-l-[3px] border-transparent font-medium"
                    }`}
                  >
                    <span>Audit Log Aktivitas</span>
                    {activeTab === "audit-log" && <span className="font-mono text-sm leading-none">&rarr;</span>}
                  </button>
                )}
              </nav>
              </>
            )}

          </div>

          <div className="p-3 border-t border-[#00296E]/20 dark:border-white/10 space-y-1.5 bg-white dark:bg-[#001233]">
            <Link
              href="/"
              target="_blank"
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#00296E] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5 transition-colors border border-transparent hover:border-[#00296E]/15 dark:hover:border-white/10"
            >
              <div className="flex items-center gap-2">
                <ArrowSquareOut className="w-3.5 h-3.5 text-slate-400" />
                <span>Web Utama</span>
              </div>
              <span className="font-mono text-[9px] text-slate-400"></span>
            </Link>

            {user ? (
              <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-white/5">
                <div className="px-2 py-1 flex items-center justify-between">
                  <div className="min-w-0 pr-1">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate block">
                      {user.full_name?.split(" ")[0] || "Admin"}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 block truncate">
                      {user.email || ""}
                    </span>
                  </div>
                  <span className={`text-[9px] font-bold px-2 py-0.5 border ${ROLE_BADGE_STYLES[currentUserRole] || "bg-slate-100 text-slate-700"}`}>
                    {ROLE_LABELS[currentUserRole]?.split(" ")[0]}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-2.5 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                >
                  <SignOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>Keluar Akun</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-semibold text-[#00296E] dark:text-[#38BDF8] hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                <span>Masuk Akun Pengurus</span>
              </Link>
            )}
          </div>
        </aside>

        {/* bukan-modal: latar sidebar */}
        {sidebarOpen && (
          <div
            className="no-print fixed inset-0 bg-black/60 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <main
          ref={mainContentRef}
          className="flex-1 flex flex-col min-w-0 overflow-y-auto max-h-screen lg:max-h-[calc(100vh-56px)] bg-[#FAFBFC] dark:bg-[#001740] transition-colors duration-150 scroll-auto"
        >
          
          <div className="lg:hidden no-print sticky top-0 z-30 w-full bg-white/95 dark:bg-[#001438]/95 backdrop-blur-md border-b border-[#00296E]/15 dark:border-white/10 px-3.5 py-2.5 flex items-center justify-between select-none shrink-0 shadow-sm">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex items-center justify-center min-w-10 min-h-10 p-1.5 -ml-1 text-[#00296E] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 border border-[#00296E]/20 dark:border-white/15 cursor-pointer active:scale-95 transition-all"
                aria-label="Buka Navigasi Sidebar"
                title="Buka Menu"
              >
                <List className="w-4 h-4 stroke-[2.5]" />
              </button>
              <div className="flex items-center gap-1.5 min-w-0 text-xs font-mono">
                <span className="font-extrabold text-[#00296E] dark:text-[#38BDF8] tracking-tight shrink-0">HIMASI</span>
                <span className="text-slate-300 dark:text-slate-600 shrink-0">/</span>
                <span className="font-bold text-slate-800 dark:text-white uppercase truncate">
                  {TAB_TITLES[activeTab]?.label || activeTab}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsCommandPaletteOpen(true)}
                className="flex items-center justify-center min-w-10 min-h-10 p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#00296E] dark:hover:text-white border border-[#00296E]/15 dark:border-white/10 bg-slate-50 dark:bg-white/5 cursor-pointer"
                aria-label="Pencarian Cepat Modul"
                title="Cari Modul (Ctrl+K)"
              >
                <MagnifyingGlass className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={fetchAspirasi}
                disabled={loadingAspirasi}
                className="flex items-center justify-center min-w-10 min-h-10 p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#00296E] dark:hover:text-white border border-[#00296E]/15 dark:border-white/10 bg-slate-50 dark:bg-white/5 cursor-pointer"
                aria-label="Segarkan Data"
                title="Segarkan Data"
              >
                <ArrowsClockwise className={`w-3.5 h-3.5 ${loadingAspirasi ? "animate-spin text-[#00296E] dark:text-[#38BDF8]" : ""}`} />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center justify-center min-w-10 min-h-10 p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#00296E] dark:hover:text-white border border-[#00296E]/15 dark:border-white/10 bg-slate-50 dark:bg-white/5 cursor-pointer"
                aria-label="Toggle Theme"
                title={theme === "light" ? "Mode Gelap" : "Mode Terang"}
              >
                {theme === "light" ? (
                  <Moon className="w-3.5 h-3.5 text-[#00296E]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                )}
              </button>
            </div>
          </div>

          <DashboardTabErrorBoundary moduleName={TAB_TITLES[activeTab]?.label || activeTab}>
          <div key={activeTab} className="p-4 sm:p-5 xl:p-8 space-y-5 xl:space-y-6 w-full max-w-[1600px] 2xl:max-w-[1720px] mx-auto min-w-0">

            {activeTab === "overview" && (
              <OverviewManager
                beritaList={beritaList}
                aspirasiList={aspirasiList}
                kegiatanList={kegiatanList}
                absensiLogs={absensiLogs}
                studentPengurusList={studentPengurusList}
                activeKegiatan={activeKegiatan}
                setActiveKegiatan={setActiveKegiatan}
                onNavigateTab={handleTabChange}
                onOpenTambahKegiatan={() => setIsTambahKegiatanModalOpen(true)}
                onRequestDeleteKegiatan={setKegiatanToDelete}
                overviewAuditLogs={overviewAuditLogs}
                loadingOverviewAuditLogs={loadingOverviewAuditLogs}
                currentUserRole={currentUserRole}
                currentUserId={user?.id}
                currentUserEmail={user?.email}
                currentUserName={currentUserName}
                formatTanggalIndo={formatTanggalIndo}
                onRefresh={fetchOverviewAuditLogs}
                onPengurusDiubah={(id, perubahan) =>
                  setPengurusList((prev) =>
                    prev.map((p) => (p.id === id ? { ...p, nama: perubahan.nama, image: perubahan.image ?? p.image } : p))
                  )
                }
              />
            )}

            {modulTerkunci && (
              <div className="mb-5">
                <KabinetSelector kabinet={kabinetList} pilihan={kabinetAktif} onPilih={pilihKabinet} bisaMemilih={false} terkunci tanpaAkses={kabinetTanpaAkses} />
              </div>
            )}

            {activeTab === "absensi" && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-semibold text-[#00296E] dark:text-white uppercase tracking-wider">
                      Scan QR Code Absensi Pengurus
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Pindai QR Code pengurus untuk verifikasi dan pencatatan presensi real-time.
                    </p>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 max-lg:grid max-lg:grid-cols-2 max-lg:w-full">
                    {kegiatanList.length > 0 && activeKegiatan && (
                      <div className="relative max-lg:col-span-2">
                        <select
                          value={activeKegiatan.id}
                          onChange={(e) => {
                            const found = kegiatanList.find((k) => k.id === e.target.value);
                            if (found) setActiveKegiatan(found);
                          }}
                          className="max-lg:min-h-11 max-lg:w-full pl-3 pr-8 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-[#001740] rounded-none border border-[#00296E]/20 dark:border-white/20 cursor-pointer focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
                        >
                          {kegiatanList.map((kegiatan) => (
                            <option key={kegiatan.id} value={kegiatan.id}>
                              {kegiatan.nama} ({kegiatan.jam})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsTambahKegiatanModalOpen(true)}
                      className={`max-lg:min-h-11 max-lg:justify-center px-3.5 py-2 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${activeKegiatan ? "" : "max-lg:col-span-2"}`}
                    >
                      <Plus className="w-3.5 h-3.5 text-sky-300" />
                      <span>Tambah Kegiatan</span>
                    </button>

                    {activeKegiatan && (
                      <button
                        type="button"
                        onClick={() => handleRequestDeleteKegiatan(activeKegiatan.id)}
                        className="max-lg:min-h-11 max-lg:justify-center px-3 py-2 rounded-none border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                        title={`Hapus kegiatan "${activeKegiatan.nama}"`}
                      >
                        <Trash className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>

                {!activeKegiatan || kegiatanList.length === 0 ? (
                  <div className="bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 p-8 sm:p-12 text-center max-w-xl mx-auto shadow-none">
                    <div className="w-12 h-12 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center mx-auto mb-3">
                      <Scan className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-semibold text-[#00296E] dark:text-white uppercase tracking-wider">Belum Ada Kegiatan Absensi Aktif</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                      Buat agenda kegiatan baru untuk memulai pemindaian QR absensi pengurus.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsTambahKegiatanModalOpen(true)}
                      className="mt-4 px-4 py-2 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-sky-300" />
                      <span>Tambah Kegiatan Baru</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-none">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                          <CalendarBlank className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                            Kegiatan Dipindai:
                          </span>
                          <h4 className="font-semibold text-xs text-[#00296E] dark:text-white">
                            {activeKegiatan.nama}
                          </h4>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-slate-600 text-xs">
                        <div className="flex items-center gap-1.5 bg-[#00296E]/5 dark:bg-white/5 px-2.5 py-1 border border-[#00296E]/15 dark:border-white/10 text-slate-700 dark:text-slate-300 font-mono text-xs">
                          <CalendarBlank className="w-3.5 h-3.5 text-[#00296E] dark:text-[#38BDF8]" />
                          <span>{formatTanggalIndo(activeKegiatan.tanggal)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-[#00296E]/5 dark:bg-white/5 px-2.5 py-1 border border-[#00296E]/15 dark:border-white/10 text-slate-700 dark:text-slate-300 font-mono text-xs">
                          <Clock className="w-3.5 h-3.5 text-[#00296E] dark:text-[#38BDF8]" />
                          <span>{activeKegiatan.jam}</span>
                        </div>
                      </div>
                    </div>

                    <AdminQrScanner
                      ringkasan={ringkasanPresensi(true)}
                      kegiatanAktif={activeKegiatan.nama}
                      kegiatanTanggal={formatTanggalIndo(activeKegiatan.tanggal)}
                      kegiatanJam={activeKegiatan.jam}
                      onAttendanceSuccess={handleAttendanceSuccess}
                      pengurusList={pengurusDariDatabase ? scanPengurusList : []}
                      currentUserName={currentUserName}
                      currentUserRole={currentUserRole}
                    />
                  </>
                )}

                {/* di desktop ringkasan pindah ke kolom kanan scanner, selama scanner tampil */}
                <div className={activeKegiatan && kegiatanList.length > 0 ? "lg:hidden" : undefined}>{ringkasanPresensi(false)}</div>

              </div>
            )}

            {activeTab === "rekap-absensi" && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <RekapAbsensiView
                  logs={absensiLogs}
                  kegiatanList={kegiatanList}
                  activeKegiatan={activeKegiatan}
                  onSelectKegiatan={setActiveKegiatan}
                  onOpenTambahModal={() => setIsTambahKegiatanModalOpen(true)}
                  onDeleteKegiatan={handleDeleteKegiatan}
                  onDeleteAbsensiLog={handleDeleteSingleAbsensiLog}
                  onSimpanAbsensiManual={handleSimpanAbsensiManual}
                  onResetAllAbsensiLogs={handleResetAllAbsensiLogs}
                  pengurusList={studentPengurusList}
                />
              </div>
            )}

            {activeTab === "kartu-qr" && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                  <div className="flex-1">
                    <KabinetSelector
                      kabinet={kabinetList}
                      pilihan={kabinetPilihan}
                      onPilih={pilihKabinet}
                      bisaMemilih={currentUserRole === "super_admin"}
                    />
                  </div>
                  {currentUserRole === "super_admin" && (
                    <button
                      type="button"
                      onClick={() => setIsKelolaKabinetOpen(true)}
                      className="max-lg:min-h-10 px-3.5 py-2 rounded-none border border-[#00296E]/30 dark:border-white/25 bg-white dark:bg-[#001740] text-[#00296E] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Kelola Kabinet</span>
                    </button>
                  )}
                </div>
                {!kabinetPilihan && kabinetList.length > 0 && (
                  <div role="status" className="bg-white dark:bg-[#001438] border border-dashed border-[#00296E]/20 dark:border-white/20 p-6 text-center text-xs text-slate-600 dark:text-slate-300">
                    Akun Anda belum ditetapkan ke kabinet. Hubungi Super Admin.
                  </div>
                )}
                
                <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-semibold text-[#00296E] dark:text-white uppercase tracking-wider">
                      Kartu Identitas Digital &amp; QR Code Anggota
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Kelola identitas digital dan kode QR presensi untuk seluruh anggota pengurus.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 max-lg:grid max-lg:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1fr)] max-lg:w-full">
                    <span className="text-xs font-mono text-slate-700 dark:text-slate-300 bg-[#00296E]/5 dark:bg-white/5 px-2.5 py-1.5 border border-[#00296E]/15 dark:border-white/10 max-lg:col-span-3 max-lg:text-center">
                      TOTAL: <strong className="text-[#00296E] dark:text-white">{pengurusList.length} ANGGOTA</strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => fetchPengurus()}
                      disabled={loadingPengurus}
                      className="max-lg:min-h-10 max-lg:min-w-10 max-lg:inline-flex max-lg:items-center max-lg:justify-center p-2 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50 transition-colors"
                      title="Segarkan Data Pengurus dari Database"
                    >
                      <ArrowsClockwise
                        className={`w-4 h-4 text-slate-500 dark:text-slate-400 ${
                          loadingPengurus ? "animate-spin text-slate-800 dark:text-white" : ""
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => kabinetBolehDiubah() && setIsImporPengurusOpen(true)}
                      disabled={kabinetTertutup}
                      className="max-lg:min-h-10 max-lg:justify-center px-3.5 py-2 rounded-none border border-[#00296E]/30 dark:border-white/25 bg-white dark:bg-[#001740] text-[#00296E] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <UploadSimple className="w-3.5 h-3.5" />
                      <span>Impor</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenTambahPengurus}
                      className="max-lg:min-h-10 max-lg:justify-center px-3.5 py-2 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-sky-300" />
                      <span className="lg:hidden">Tambah</span>
                      <span className="max-lg:hidden">+ Tambah Anggota</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#001438] p-3.5 border border-[#00296E]/15 dark:border-white/10 shadow-none flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Cari berdasarkan nama, NIM, atau jabatan pengurus..."
                      value={searchPengurus}
                      onChange={(e) => setSearchPengurus(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
                    />
                    <MagnifyingGlass className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>

                  <FilterChipsRow ariaLabel="Filter divisi" activeKey={divisiFilterCard} className="items-center gap-1 pb-1 md:pb-0">
                    {["SEMUA", ...DAFTAR_DIVISI].map((divisi) => (
                      <button
                        key={divisi}
                        type="button"
                        aria-pressed={divisiFilterCard === divisi}
                        onClick={() => setDivisiFilterCard(divisi)}
                        className={`px-2.5 py-1.5 rounded-none text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                          divisiFilterCard === divisi
                            ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                            : "border border-[#00296E]/15 dark:border-white/10 bg-white dark:bg-[#001740] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
                        }`}
                      >
                        {divisi}
                      </button>
                    ))}
                  </FilterChipsRow>

                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer max-lg:min-h-10">
                    <input type="checkbox" checked={tampilkanDemisioner} onChange={(e) => setTampilkanDemisioner(e.target.checked)} />
                    Tampilkan demisioner
                  </label>
                </div>

                {filteredPengurusCards.length === 0 ? (
                  <div className="bg-white dark:bg-[#001438] border border-dashed border-[#00296E]/20 dark:border-white/20 p-12 text-center shadow-none">
                    <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">Tidak Ada Anggota Ditemukan</h4>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto">
                      Tidak ada peserta yang cocok dengan kata kunci atau filter divisi saat ini.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenTambahPengurus}
                      className="max-lg:min-h-10 mt-3 px-3.5 py-2 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-sky-300" />
                      <span>Tambah Anggota</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredPengurusCards.map((member) => (
                      <div
                        key={member.id}
                        className={`bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 p-4 shadow-none hover:border-[#00296E] dark:hover:border-[#38BDF8] transition-all flex flex-col justify-between group rounded-none ${member.aktif === false ? "opacity-70" : ""}`}
                      >
                        <div>
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-none overflow-hidden bg-slate-100 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 shrink-0">
                              <img
                                src={member.image}
                                alt={member.nama}
                                className="w-full h-full object-cover object-top"
                                onError={(e) => {
                                  pakaiFotoDefault(e);
                                }}
                              />
                            </div>
                            <div className="overflow-hidden flex-1">
                              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8]">
                                {member.divisi}
                              </span>
                              {member.keanggotaan === "baru" && (
                                <span className="ml-1 text-[10px] font-semibold px-1.5 py-0.5 border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">Baru</span>
                              )}
                              {member.aktif === false && (
                                <span className="ml-1 text-[10px] font-semibold px-1.5 py-0.5 border border-slate-400/40 bg-slate-500/10 text-slate-600 dark:text-slate-300">Demisioner</span>
                              )}
                              <h4 className="text-xs font-semibold text-slate-900 dark:text-white truncate mt-1">
                                {member.nama}
                              </h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{member.jabatan}</p>
                            </div>
                          </div>

                          <div className="mt-3 pt-2 border-t border-[#00296E]/10 dark:border-white/10 flex items-center justify-between text-[11px] font-mono">
                            <span className="text-slate-400 dark:text-slate-500">NIM:</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">{member.nim}</span>
                          </div>
                        </div>

                        <div className="mt-3 space-y-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedPengurusCard(member)}
                            className="max-lg:min-h-10 w-full py-1.5 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5 text-sky-300" />
                            <span>Lihat ID Card &amp; QR</span>
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditPengurus(member)}
                              className="max-lg:min-h-10 flex-1 py-1.5 px-2 rounded-none bg-white dark:bg-[#001740] hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-[11px] font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1 cursor-pointer border border-[#00296E]/20 dark:border-white/20"
                              title="Edit Data Anggota"
                            >
                              <NotePencil className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                              <span>Edit</span>
                            </button>

                            {member.divisi !== "PEMBINA" && (
                              <button
                                type="button"
                                onClick={() => kabinetBolehDiubah() && setPengurusToToggle(member)}
                                className="max-lg:min-h-10 py-1.5 px-2 rounded-none bg-white dark:bg-[#001740] hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-[11px] font-semibold uppercase tracking-wider transition-colors flex items-center justify-center cursor-pointer border border-[#00296E]/20 dark:border-white/20"
                              >
                                {member.aktif === false ? "Aktifkan" : "Nonaktifkan"}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRequestDeletePengurus(member)}
                              className="max-lg:min-h-10 py-1.5 px-2 rounded-none bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[11px] font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1 cursor-pointer border border-rose-500/20"
                              title="Keluarkan dari kabinet ini"
                            >
                              <Trash className="w-3 h-3" />
                              <span>Keluarkan</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            )}

            {activeTab === "dokumen" && (
              <DokumenManager currentUserRole={currentUserRole} currentUserName={currentUserName} />
            )}

            {activeTab === "persuratan" && (
              <PersuratanManager currentUserRole={currentUserRole} currentUserName={currentUserName} />
            )}

            {activeTab === "voting" && (
              <VotingManager currentUserRole={currentUserRole} currentUserName={currentUserName} />
            )}

            {activeTab === "content-planner" && (
              <ContentPlannerManager currentUserRole={currentUserRole} currentUserName={currentUserName} />
            )}

            {activeTab === "aspirasi" && (
              <AspirasiManager currentUserRole={currentUserRole} currentUserName={currentUserName} />
            )}

            {activeTab === "apresiasi" && (
              <ApresiasiManager currentUserRole={currentUserRole} currentUserName={currentUserName} />
            )}

            {activeTab === "berita" && (
              <BeritaManager
                currentUserRole={currentUserRole}
                currentUserName={currentUserName}
                showToast={showToast}
                beritaList={beritaList}
                onBeritaUpdated={setBeritaList}
              />
            )}

            {activeTab === "kalender" && (
              <KalenderManager
                currentUserRole={currentUserRole}
                currentUserName={currentUserName}
                showToast={showToast}
              />
            )}

            {activeTab === "database" && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-none bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0 border border-[#00296E]/15 dark:border-white/10">
                      <Database className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-[#00296E] dark:text-white uppercase tracking-wider flex items-center gap-2">
                        <span>Database PostgreSQL Supabase</span>
                        <span className="px-2 py-0.5 rounded-none text-[10px] font-mono border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                          TERKONEKSI
                        </span>
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Proyek: <code className="font-mono text-slate-800 dark:text-slate-200 bg-[#00296E]/5 dark:bg-white/5 px-1.5 py-0.5 border border-[#00296E]/15 dark:border-white/10">{supabaseProjectId}</code> &bull; Region: Southeast Asia
                      </p>
                    </div>
                  </div>

                  <a
                    href={`https://supabase.com/dashboard/project/${supabaseProjectId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="max-lg:min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-none cursor-pointer"
                  >
                    <span>Buka Supabase Dashboard</span>
                    <ArrowSquareOut className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-xs text-[#00296E] dark:text-white uppercase tracking-wider flex items-center gap-2">
                        <FileCode className="w-3.5 h-3.5 text-[#00296E] dark:text-[#38BDF8]" />
                        <span>Panduan Migrasi Database</span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Tabel dibuat dan diperbarui lewat berkas migrasi, bukan lewat skrip di halaman ini.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopySQL}
                      className="max-lg:min-h-10 px-3 py-1.5 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedSQL ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Tersalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-500" />
                          <span>Salin Panduan</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="p-3.5 rounded-none bg-[#00102B] text-slate-100 font-mono text-[11px] leading-relaxed overflow-x-auto border border-[#00296E]/20 dark:border-white/10 max-h-72">
                    <code>{sqlScriptContent}</code>
                  </pre>
                </div>
              </div>
            )}

            {activeTab === "users" && canAccessTab(currentUserRole, "users") && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <UserManager currentUserEmail={user?.email} currentUserName={currentUserName} />
              </div>
            )}

            {activeTab === "audit-log" && (currentUserRole === "super_admin" || currentUserRole === "bph") && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <AuditLogManager currentUserRole={currentUserRole} />
              </div>
            )}

            {activeTab === "shortlink" && canAccessTab(currentUserRole, "shortlink") && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <ShortlinkManager currentUserName={currentUserName} currentUserRole={currentUserRole} />
              </div>
            )}

            {activeTab === "sertifikat" && canAccessTab(currentUserRole, "sertifikat") && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <SertifikatManager currentUserName={currentUserName} currentUserRole={currentUserRole} />
              </div>
            )}

            {activeTab === "kas" && canAccessTab(currentUserRole, "kas") && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <KabinetSelector kabinet={kabinetList} pilihan={kabinetPilihan} onPilih={pilihKabinet} bisaMemilih={currentUserRole === "super_admin"} />
                <KasManager key={kabinetAktif?.id ?? "tanpa-kabinet"} kabinet={kabinetAktif} currentUserName={currentUserName} currentUserRole={currentUserRole} />
              </div>
            )}

            {activeTab === "banner" && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FAFBFC] dark:bg-[#001233] border border-[#00296E]/15 dark:border-white/10 w-fit">
                  <button
                    type="button"
                    onClick={() => setHomeSubTab("banner")}
                    className={`max-lg:min-h-10 flex items-center gap-2 px-3.5 py-2 rounded-none text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                      homeSubTab === "banner"
                        ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>Hero Banner (Desktop &amp; Mobile)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHomeSubTab("fitur")}
                    className={`max-lg:min-h-10 flex items-center gap-2 px-3.5 py-2 rounded-none text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                      homeSubTab === "fitur"
                        ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <Medal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Daftar Fitur Utama</span>
                    <span className="px-1.5 py-0.5 text-[10px] font-mono border border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
                      Open / Closed
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHomeSubTab("popup")}
                    className={`max-lg:min-h-10 flex items-center gap-2 px-3.5 py-2 rounded-none text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                      homeSubTab === "popup"
                        ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <MegaphoneSimple className="w-4 h-4 text-amber-500" />
                    <span>Popup Pengumuman</span>
                  </button>
                </div>

                {homeSubTab === "banner" && (
                  <div className="space-y-5">
                <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-none bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0 border border-[#00296E]/15 dark:border-white/10">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-[#00296E] dark:text-white uppercase tracking-wider flex items-center gap-2">
                        <span>Hero Banner Beranda (Mobile &amp; Desktop)</span>
                        <span className="px-2 py-0.5 rounded-none text-[10px] font-mono uppercase bg-[#00296E]/5 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 text-slate-700 dark:text-slate-300">
                          Dual-Source
                        </span>
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Atur gambar latar belakang responsif terpisah untuk Desktop (Landscape) dan Mobile (Portrait).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="max-lg:min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-semibold uppercase tracking-wider transition-colors shadow-none cursor-pointer"
                    >
                      <span>Lihat Beranda</span>
                      <ArrowSquareOut className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleResetBanner()}
                      className="max-lg:min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      <ArrowsClockwise className="w-3.5 h-3.5" />
                      <span>Reset Default</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#00296E]/10 dark:border-white/10">
                    <div>
                      <h3 className="font-semibold text-xs text-[#00296E] dark:text-white uppercase tracking-wider flex items-center gap-2">
                        <Sparkle className="w-3.5 h-3.5 text-[#00296E] dark:text-[#38BDF8]" />
                        <span>Pratinjau Multi-Perangkat (Live Preview)</span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Simulasi langsung tampilan hero banner di berbagai orientasi layar.
                      </p>
                    </div>

                    <div className="inline-flex items-center p-1 bg-[#FAFBFC] dark:bg-[#001233] border border-[#00296E]/15 dark:border-white/10 gap-1 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("split")}
                        className={`max-lg:min-h-10 px-3 py-1.5 rounded-none font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                          previewDevice === "split"
                            ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                        }`}
                      >
                        Bandingan (Split)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("desktop")}
                        className={`max-lg:min-h-10 px-3 py-1.5 rounded-none flex items-center gap-1.5 font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                          previewDevice === "desktop"
                            ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                        }`}
                      >
                        <Desktop className="w-3.5 h-3.5" />
                        <span>Desktop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("mobile")}
                        className={`max-lg:min-h-10 px-3 py-1.5 rounded-none flex items-center gap-1.5 font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                          previewDevice === "mobile"
                            ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                        }`}
                      >
                        <DeviceMobile className="w-3.5 h-3.5" />
                        <span>Mobile</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    
                    {(previewDevice === "desktop" || previewDevice === "split") && (
                      <div className={`${previewDevice === "split" ? "lg:col-span-8" : "lg:col-span-12"} space-y-2`}>
                        <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                          <span className="flex items-center gap-1.5 text-slate-700 font-bold">
                            <Desktop className="w-4 h-4 text-sky-600" />
                            <span>Tampilan Layar Desktop (&ge; 768px)</span>
                          </span>
                          <span className="font-mono text-[11px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded border border-sky-100">
                            {formDesktopImage}
                          </span>
                        </div>

                        <div className="rounded-2xl overflow-hidden border border-slate-300 shadow-md bg-slate-900">
                          <div className="bg-slate-800 px-3 py-2 flex items-center gap-2 border-b border-slate-700/60">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                            </div>
                            <div className="flex-1 max-w-sm mx-auto bg-slate-900/80 text-slate-400 text-[10px] font-mono px-3 py-0.5 rounded-md text-center truncate border border-slate-700">
                              https://himasi.web.id
                            </div>
                          </div>

                          <div className="relative aspect-video sm:aspect-[21/9] w-full overflow-hidden bg-slate-950">
                            <img
                              src={formDesktopImage || DEFAULT_HERO_BANNER.desktopImage}
                              alt="Pratinjau Desktop"
                              className={`w-full h-full object-cover ${formDesktopPos}`}
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = DEFAULT_HERO_BANNER.desktopImage;
                              }}
                            />
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background:
                                  "linear-gradient(180deg, #00296E 0%, rgba(0, 41, 110, 0.72) 10%, rgba(0, 41, 110, 0.22) 20%, transparent 35%, transparent 85%, rgba(255, 255, 255, 0.8) 98%, #FFFFFF 100%)",
                              }}
                            />
                            <div className="absolute bottom-4 inset-x-0 text-center pointer-events-none">
                              <span className="font-black text-xl sm:text-2xl text-white/30 uppercase tracking-widest">
                                HIMASI ATMALUHUR KABINET REKSABUDAYA
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {(previewDevice === "mobile" || previewDevice === "split") && (
                      <div className={`${previewDevice === "split" ? "lg:col-span-4" : "lg:col-span-12 max-w-xs mx-auto"} space-y-2`}>
                        <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                          <span className="flex items-center gap-1.5 text-slate-700 font-bold">
                            <DeviceMobile className="w-4 h-4 text-pink-600" />
                            <span>Tampilan Layar Mobile (&lt; 768px)</span>
                          </span>
                          <span className="font-mono text-[11px] bg-pink-50 text-pink-700 px-2 py-0.5 rounded border border-pink-100">
                            Portrait
                          </span>
                        </div>

                        <div className="rounded-[32px] overflow-hidden border-4 border-slate-800 shadow-xl bg-slate-950 relative max-w-[260px] mx-auto">
                          <div className="absolute top-2 inset-x-0 z-20 flex justify-center pointer-events-none">
                            <div className="w-16 h-3 bg-slate-800 rounded-full" />
                          </div>

                          <div className="relative aspect-[9/18] w-full overflow-hidden bg-slate-950">
                            <img
                              src={formMobileImage || DEFAULT_HERO_BANNER.mobileImage}
                              alt="Pratinjau Mobile"
                              className={`w-full h-full object-cover ${formMobilePos}`}
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = DEFAULT_HERO_BANNER.mobileImage;
                              }}
                            />
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background:
                                  "linear-gradient(180deg, #00296E 0%, rgba(0, 41, 110, 0.72) 12%, rgba(0, 41, 110, 0.22) 22%, transparent 35%, transparent 88%, rgba(255, 255, 255, 0.8) 98%, #FFFFFF 100%)",
                              }}
                            />
                            <div className="absolute bottom-6 inset-x-0 text-center pointer-events-none px-2">
                              <span className="font-extrabold text-[10px] text-white/40 uppercase tracking-wider block">
                                KABINET REKSABUDAYA
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                  </div>
                </div>

                <form onSubmit={handleSaveBanner} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    
                    <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none space-y-3.5">
                      <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#00296E]/10 dark:border-white/10">
                        <div className="w-8 h-8 rounded-none bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0 border border-[#00296E]/15 dark:border-white/10">
                          <Desktop className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-[#00296E] dark:text-white uppercase tracking-wider">Background Banner Desktop</h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Aktif pada layar komputer, laptop, &amp; tablet lebar (&ge; 768px)</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                            URL / Jalur File Gambar Desktop:
                          </label>
                          <input
                            type="text"
                            value={formDesktopImage}
                            onChange={(e) => setFormDesktopImage(e.target.value)}
                            placeholder="/hero-banner.jpg atau link https://..."
                            className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
                            required
                          />
                        </div>

                        <div>
                          <span className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">Preset Rekomendasi:</span>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setFormDesktopImage("/hero-banner.jpg");
                                setFormDesktopPos("object-[center_65%]");
                              }}
                              className="max-lg:min-h-10 px-2.5 py-1 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 text-[11px] font-mono transition-colors cursor-pointer"
                            >
                              /hero-banner.jpg (Resmi 5933x3219)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFormDesktopImage("/hero-nature.jpg");
                                setFormDesktopPos("object-center");
                              }}
                              className="max-lg:min-h-10 px-2.5 py-1 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 text-[11px] font-mono transition-colors cursor-pointer"
                            >
                              /hero-nature.jpg (Alam)
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                            Posisi Fokus Gambar (CSS Object-Position):
                          </label>
                          <select
                            value={formDesktopPos}
                            onChange={(e) => setFormDesktopPos(e.target.value)}
                            className="max-lg:min-h-10 w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/20 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] bg-white dark:bg-[#001740] cursor-pointer"
                          >
                            <option value="object-[center_65%]">object-[center_65%] (Fokus Anggota Kabinet &amp; Gedung)</option>
                            <option value="object-center">object-center (Tengah Sempurna)</option>
                            <option value="object-top">object-top (Fokus Langit &amp; Plang Atas)</option>
                            <option value="object-bottom">object-bottom (Fokus Rumput &amp; Jalan)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none space-y-3.5">
                      <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#00296E]/10 dark:border-white/10">
                        <div className="w-8 h-8 rounded-none bg-[#00296E]/5 dark:bg-white/5 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0 border border-[#00296E]/15 dark:border-white/10">
                          <DeviceMobile className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-[#00296E] dark:text-white uppercase tracking-wider">Background Banner Mobile</h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Aktif pada perangkat smartphone / vertikal (&lt; 768px)</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                            URL / Jalur File Gambar Mobile:
                          </label>
                          <input
                            type="text"
                            value={formMobileImage}
                            onChange={(e) => setFormMobileImage(e.target.value)}
                            placeholder="/hero-banner-mobile.jpg atau link https://..."
                            className="w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
                            required
                          />
                        </div>

                        <div>
                          <span className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">Preset Rekomendasi:</span>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setFormMobileImage("/hero-banner-mobile.jpg");
                                setFormMobilePos("object-center");
                              }}
                              className="max-lg:min-h-10 px-2.5 py-1 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 text-[11px] font-mono transition-colors cursor-pointer"
                            >
                              /hero-banner-mobile.jpg (Portrait 1811x3219)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFormMobileImage("/hero-banner.jpg");
                                setFormMobilePos("object-center");
                              }}
                              className="max-lg:min-h-10 px-2.5 py-1 rounded-none border border-[#00296E]/15 dark:border-white/10 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 text-[11px] font-mono transition-colors cursor-pointer"
                            >
                              /hero-banner.jpg (Gunakan Versi Desktop)
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                            Posisi Fokus Gambar (CSS Object-Position):
                          </label>
                          <select
                            value={formMobilePos}
                            onChange={(e) => setFormMobilePos(e.target.value)}
                            className="max-lg:min-h-10 w-full px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/20 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] bg-white dark:bg-[#001740] cursor-pointer"
                          >
                            <option value="object-center">object-center (Tengah Sempurna - Rekomendasi)</option>
                            <option value="object-top">object-top (Fokus Atas)</option>
                            <option value="object-bottom">object-bottom (Fokus Bawah)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                  </div>

                  <div className="bg-white dark:bg-[#001438] p-3.5 sm:p-4 border border-[#00296E]/15 dark:border-white/10 shadow-none flex flex-col sm:flex-row items-center justify-between gap-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
                      Konfigurasi tersimpan otomatis dan langsung diterapkan pada pengunjung beranda.
                    </p>

                    <button
                      type="submit"
                      className="max-lg:min-h-10 w-full sm:w-auto px-5 py-2 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-none flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Simpan Konfigurasi Banner</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {homeSubTab === "fitur" && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-none bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                      <Medal className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-[#00296E] dark:text-white uppercase tracking-wider flex items-center gap-2">
                        <span>Pengaturan Status Fitur Utama Beranda</span>
                        <span className="px-2 py-0.5 rounded-none text-[10px] font-mono border border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
                          OPEN / CLOSED
                        </span>
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Aktifkan atau nonaktifkan fitur utama pada halaman beranda dengan status Buka (Open) atau Ditutup (Closed / Coming Soon).
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label hidden={!fiturLoaded} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200 cursor-pointer select-none transition-colors">
                      <input
                        type="checkbox"
                        checked={fiturConfig.showSection}
                        onChange={(e) => handleToggleFiturSection(e.target.checked)}
                        className="w-4 h-4 text-[#00296E] rounded-none accent-[#00296E] cursor-pointer"
                      />
                      <span>Tampilkan Section di Beranda</span>
                    </label>

                    <a
                      href="/#fitur-utama"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-semibold uppercase tracking-wider transition-colors shadow-none cursor-pointer"
                    >
                      <span>Lihat Beranda</span>
                      <ArrowSquareOut className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      hidden={!fiturLoaded}
                      onClick={() => handleResetFitur()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                      title="Kembalikan semua ke default"
                    >
                      <ArrowsClockwise className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                {fiturError && (
                  <div
                    role="alert"
                    className="p-4 border border-rose-500/40 bg-rose-500/10 text-xs font-semibold text-rose-800 dark:text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <span>{fiturError}</span>
                    {!fiturLoaded && (
                      <button
                        type="button"
                        onClick={loadFiturConfig}
                        className="px-3 py-2 border border-current uppercase tracking-wider cursor-pointer shrink-0"
                      >
                        Coba Lagi
                      </button>
                    )}
                  </div>
                )}

                {!fiturLoaded && !fiturError && (
                  <p role="status" className="text-xs text-slate-600 dark:text-slate-300">
                    Memuat pengaturan live...
                  </p>
                )}

                <div hidden={!fiturLoaded} className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  {fiturConfig.items.map((item) => {
                    const isOpen = item.isOpen;
                    const previewLabel = isOpen
                      ? (item.statusOpenText || "Lihat Selengkapnya")
                      : (item.statusClosedText || "Coming Soon");

                    return (
                      <div
                        key={item.id}
                        className={`bg-white dark:bg-[#001438] rounded-none border transition-colors p-4 sm:p-5 flex flex-col justify-between shadow-none ${
                          isOpen
                            ? "border-emerald-500/40"
                            : "border-[#00296E]/15 dark:border-white/10"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between pb-3.5 border-b border-[#00296E]/10 dark:border-white/10 mb-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-none bg-[#00296E] dark:bg-white/10 text-white flex items-center justify-center shrink-0 border border-[#00296E]/20 dark:border-white/10">
                                {item.iconName === "UserPlus" && <UserPlus className="w-5 h-5 stroke-[2.2]" />}
                                {item.iconName === "Shirt" && <TShirt className="w-5 h-5 stroke-[2.2]" />}
                                {item.iconName === "Trophy" && <Trophy className="w-5 h-5 stroke-[2.2]" />}
                                {item.iconName === "Award" && <Medal className="w-5 h-5 stroke-[2.2]" />}
                              </div>
                              <div>
                                <h3 className="font-semibold text-sm text-[#00296E] dark:text-white leading-snug">
                                  {item.title}
                                </h3>
                                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                                  Tautan: {item.href}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`px-2.5 py-1 rounded-none text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                                isOpen
                                  ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20"
                                  : "bg-rose-500/10 text-rose-800 dark:text-rose-300 border border-rose-500/20"
                              }`}
                            >
                              <span className={`w-2 h-2 ${isOpen ? "bg-emerald-600 dark:bg-emerald-400" : "bg-rose-600 dark:bg-rose-400"}`} />
                              {isOpen ? "Open" : "Closed"}
                            </span>
                          </div>

                          <div className="mb-4">
                            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                              Status Fitur di Beranda
                            </label>
                            <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#FAFBFC] dark:bg-[#00102B] border border-[#00296E]/15 dark:border-white/10">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isOpen) handleToggleFiturItem(item.id);
                                }}
                                className={`py-2 px-3 rounded-none text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                                  isOpen
                                    ? "bg-emerald-600 text-white font-bold"
                                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                }`}
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>OPEN (Dibuka)</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (isOpen) handleToggleFiturItem(item.id);
                                }}
                                className={`py-2 px-3 rounded-none text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                                  !isOpen
                                    ? "bg-rose-600 text-white font-bold"
                                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                }`}
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>CLOSED (Ditutup)</span>
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                            <div>
                              <label className="text-[11px] font-mono uppercase text-slate-600 dark:text-slate-400 block mb-1">
                                Label saat <strong className="text-emerald-700 dark:text-emerald-400">Open</strong>
                              </label>
                              <input
                                type="text"
                                value={item.statusOpenText}
                                onChange={(e) => handleUpdateFiturItemField(item.id, "statusOpenText", e.target.value)}
                                placeholder="Lihat Selengkapnya"
                                className="w-full px-3 py-1.5 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-mono uppercase text-slate-600 dark:text-slate-400 block mb-1">
                                Label saat <strong className="text-rose-700 dark:text-rose-400">Closed</strong>
                              </label>
                              <input
                                type="text"
                                value={item.statusClosedText}
                                onChange={(e) => handleUpdateFiturItemField(item.id, "statusClosedText", e.target.value)}
                                placeholder="Coming Soon"
                                className="w-full px-3 py-1.5 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
                              />
                            </div>
                          </div>

                          <div className="mb-4 pt-2 border-t border-[#00296E]/10 dark:border-white/10">
                            <label className="flex items-start gap-2 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={item.lockWhenClosed !== false}
                                onChange={(e) => handleUpdateFiturItemField(item.id, "lockWhenClosed", e.target.checked)}
                                className="mt-0.5 w-3.5 h-3.5 text-[#00296E] rounded-none accent-[#00296E] cursor-pointer"
                              />
                              <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-tight">
                                Kunci klik saat <strong>Closed</strong> (menampilkan pemberitahuan bahwa fitur sedang ditutup dan mencegah pembukaan form)
                              </span>
                            </label>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#00296E]/10 dark:border-white/10">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-2">
                            Pratinjau Tampilan di Beranda:
                          </span>
                          <div
                            className="rounded-none p-5 flex flex-col justify-between min-h-[140px] select-none text-white shadow-none border border-[#00296E]/20 bg-[#00296E]"
                          >
                            <div className="flex items-center gap-3">
                              {item.iconName === "UserPlus" && <UserPlus className="w-7 h-7 text-white stroke-[2.2] shrink-0" />}
                              {item.iconName === "Shirt" && <TShirt className="w-7 h-7 text-white stroke-[2.2] shrink-0" />}
                              {item.iconName === "Trophy" && <Trophy className="w-7 h-7 text-white stroke-[2.2] shrink-0" />}
                              {item.iconName === "Award" && <Medal className="w-7 h-7 text-white stroke-[2.2] shrink-0" />}
                              <h4 className="font-semibold text-base text-white leading-snug">
                                {item.title}
                              </h4>
                            </div>
                            <div className="mt-4 flex items-center justify-between">
                              <span className={`text-xs font-mono font-semibold tracking-wide ${isOpen ? "text-[#22c55e]" : "text-[#eb5f5f]"}`}>
                                {previewLabel}
                              </span>
                              {!isOpen && (
                                <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 border border-rose-400/30 bg-rose-500/20 text-rose-300">
                                  Closed
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div hidden={!fiturLoaded} className="bg-white dark:bg-[#001438] p-4 sm:p-5 border border-[#00296E]/15 dark:border-white/10 shadow-none flex flex-col sm:flex-row items-center justify-between gap-3 rounded-none">
                  <div>
                    <p className="text-xs font-semibold text-[#00296E] dark:text-white uppercase tracking-wider">
                      Simpan &amp; Sinkronisasi Seluruh Perubahan
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Perubahan teks dan kunci klik aktif untuk seluruh pengunjung setelah penyimpanan berhasil.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveAllFitur}
                    disabled={savingFitur}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-none flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    <span>Simpan Pengaturan Fitur</span>
                  </button>
                </div>
              </div>
            )}

            {homeSubTab === "popup" && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <PopupManager
                  currentUserName={currentUserName}
                  currentUserRole={currentUserRole}
                />
              </div>
            )}
              </div>
            )}

          </div>
          </DashboardTabErrorBoundary>
        </main>

      </div>

      <DashboardModal
        open={!!selectedPengurusCard}
        onClose={() => setSelectedPengurusCard(null)}
        title="Kartu Pengurus"
        size="sm"
      >
        {selectedPengurusCard && (
          <PengurusQrCard
            member={selectedPengurusCard}
            onClose={() => setSelectedPengurusCard(null)}
            onEdit={(m) => handleOpenEditPengurus(m)}
            onDelete={(m) => handleRequestDeletePengurus(m)}
          />
        )}
      </DashboardModal>

      <DashboardModal
        open={pengurusToToggle !== null}
        onClose={() => setPengurusToToggle(null)}
        title={pengurusToToggle?.aktif === false ? "Aktifkan anggota ini?" : "Nonaktifkan anggota ini?"}
        variant="konfirmasi"
        size="md"
        busy={savingPengurus}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPengurusToToggle(null)}
              disabled={savingPengurus}
              className="px-3 py-2 text-xs font-semibold uppercase tracking-wider border border-[#00296E]/20 dark:border-white/20 text-[#00296E] dark:text-[#38BDF8] hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleKonfirmasiToggleAktif}
              disabled={savingPengurus}
              className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white bg-[#00296E] hover:bg-[#001f54] cursor-pointer disabled:opacity-50"
            >
              {pengurusToToggle?.aktif === false ? "Ya, aktifkan" : "Ya, nonaktifkan"}
            </button>
          </>
        }
      >
        {pengurusToToggle && (
          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed space-y-2">
            <p className="font-semibold text-slate-800 dark:text-slate-100">{pengurusToToggle.nama}</p>
            {pengurusToToggle.aktif === false ? (
              <p>Anggota kembali bisa discan untuk presensi dan iuran ditagih lagi. Anggota lama tampil lagi di Profil publik.</p>
            ) : (
              <p>
                Anggota tidak tampil di Profil publik dan tidak bisa discan untuk presensi. Tagihan iuran berhenti sejak bulan ini,
                tunggakan sebelumnya tetap dan masih bisa dilunasi. Data presensi dan pembayaran tidak dihapus.
              </p>
            )}
          </div>
        )}
      </DashboardModal>

      <KelolaKabinetModal
        open={isKelolaKabinetOpen}
        onClose={() => setIsKelolaKabinetOpen(false)}
        kabinet={kabinetList}
        onTampilkanPublik={handleTampilkanPublik}
        onTutup={handleTutupKabinet}
      />

      <ImporPengurusModal
        isOpen={isImporPengurusOpen}
        onClose={() => setIsImporPengurusOpen(false)}
        anggotaKabinetNim={pengurusList.map((p) => p.nim)}
        onImpor={handleImporPengurus}
      />

      <DashboardModal
        open={isPengurusModalOpen}
        onClose={() => setIsPengurusModalOpen(false)}
        busy={savingPengurus}
        size="lg"
        icon={
          <div className="w-10 h-10 rounded-none bg-sky-100 dark:bg-sky-950/40 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center shrink-0 border border-sky-200 dark:border-sky-800/40">
            {editingPengurus ? (
              <NotePencil className="w-5 h-5 text-[#0094E0] dark:text-[#38BDF8]" />
            ) : (
              <UserPlus className="w-5 h-5 text-[#0094E0] dark:text-[#38BDF8]" />
            )}
          </div>
        }
        title={editingPengurus ? "Edit Data Peserta" : "Tambah Peserta Baru"}
        subtitle={
          editingPengurus
            ? `Perbarui identitas & profil ${editingPengurus.nama}`
            : "Daftarkan anggota baru untuk menerbitkan kartu identitas dan QR Code"
        }
        footer={
          <>
            <button
              type="button"
              disabled={savingPengurus}
              onClick={() => setIsPengurusModalOpen(false)}
              className="px-4 py-2.5 rounded-none border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              form="dashboard-pengurus-form"
              disabled={savingPengurus || uploadingImage}
              className="px-5 py-2.5 rounded-none bg-[#00296E] dark:bg-[#38BDF8] hover:bg-[#001f54] dark:hover:bg-[#0284C7] text-white dark:text-[#001740] text-xs font-bold transition-all shadow-none flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingPengurus ? (
                <>
                  <ArrowsClockwise className="w-3.5 h-3.5 animate-spin text-white dark:text-[#001740]" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] dark:text-[#001740]" />
                  <span>{editingPengurus ? "Simpan Perubahan" : "Terbitkan Kartu & Simpan"}</span>
                </>
              )}
            </button>
          </>
        }
      >
            <form id="dashboard-pengurus-form" onSubmit={handleSavePengurus} className="space-y-4">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-1">
                {editingPengurus
                  ? "Perubahan nama, foto, dan email berlaku untuk semua kabinet. NIM tidak dapat diubah."
                  : "NIM yang sudah terdaftar di kabinet lain otomatis dijadikan anggota kabinet ini; nama, foto, dan kartu QR-nya tidak berubah."}
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Lengkap Peserta <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: AHMAD FAUZI"
                  value={formPengurusNama}
                  onChange={(e) => {
                    setFormPengurusNama(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 text-xs rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] uppercase font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {formPengurusDivisi === "PEMBINA" ? "NIM / NIDN (Opsional)" : "NIM Mahasiswa"}{" "}
                    {formPengurusDivisi !== "PEMBINA" && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    type="text"
                    required={formPengurusDivisi !== "PEMBINA"}
                    placeholder={formPengurusDivisi === "PEMBINA" ? "NIDN / Dikosongkan" : "Contoh: 231150020"}
                    value={formPengurusNim}
                    readOnly={!!editingPengurus}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormPengurusNim(val);
                      if (!editingPengurus) {
                        setFormPengurusToken(generateQrToken(val));
                      }
                    }}
                    className="w-full px-3.5 py-2.5 text-xs font-mono font-bold rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Divisi Organisasi <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formPengurusDivisi}
                    onChange={(e) => setFormPengurusDivisi(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] cursor-pointer"
                  >
                    {DAFTAR_DIVISI.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Jabatan / Peran <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: KETUA UMUM HIMASI"
                    value={formPengurusJabatan}
                    onChange={(e) => setFormPengurusJabatan(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Urutan Tampil (Hierarki)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0 = Otomatis hierarki"
                    value={formPengurusUrutan || ""}
                    onChange={(e) => setFormPengurusUrutan(Number(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 text-xs font-mono font-bold rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8]"
                  />
                </div>
              </div>

              {formPengurusDivisi !== "PEMBINA" && (
                <fieldset>
                  <legend className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Status keanggotaan <span className="text-rose-500">*</span>
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      [
                        ["lama", "Anggota lama", "Tampil di Profil publik. Iuran ditagih sejak awal periode."],
                        [
                          "baru",
                          "Anggota baru",
                          editingPengurus
                            ? "Tidak tampil di Profil publik. Iuran mulai awal tahun sesuai tanggal input."
                            : `Tidak tampil di Profil publik. Iuran mulai ${labelBulan(mulaiIuranBaru())}.`,
                        ],
                      ] as const
                    ).map(([nilai, judul, keterangan]) => (
                      <label
                        key={nilai}
                        className="flex items-start gap-2 p-3 border border-[#00296E]/20 dark:border-white/15 cursor-pointer has-[:checked]:border-[#00296E] dark:has-[:checked]:border-[#38BDF8] has-[:checked]:bg-[#00296E]/5 has-[:disabled]:opacity-50 has-[:disabled]:cursor-not-allowed"
                      >
                        <input
                          type="radio"
                          name="keanggotaan"
                          value={nilai}
                          required
                          checked={formPengurusKeanggotaan === nilai}
                          disabled={nilai === "baru" && !!editingPengurus && editingPengurus.keanggotaan !== "baru"}
                          onChange={() => setFormPengurusKeanggotaan(nilai)}
                          className="mt-0.5"
                        />
                        <span>
                          <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">{judul}</span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">{keterangan}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email (Opsional)
                </label>
                <input
                  type="email"
                  placeholder="nim@mahasiswa.atmaluhur.ac.id"
                  value={formPengurusEmail}
                  onChange={(e) => setFormPengurusEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#001740] focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8]"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Foto Profil Peserta
                </label>

                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      processAndUploadImage(file);
                    }
                  }}
                />

                <div className="p-4 rounded-none bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10">
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative group shrink-0">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-none overflow-hidden bg-slate-200 dark:bg-slate-800 border border-sky-400 shadow-none flex items-center justify-center">
                        {formPengurusImage ? (
                          <img
                            src={formPengurusImage}
                            alt="Preview"
                            className="w-full h-full object-cover object-top"
                            onError={(e) => {
                              pakaiFotoDefault(e);
                            }}
                          />
                        ) : (
                          <Camera className="w-8 h-8 text-slate-400" />
                        )}
                      </div>
                      {uploadingImage && (
                        <div className="absolute inset-0 bg-black/60 rounded-none flex items-center justify-center">
                          <ArrowsClockwise className="w-5 h-5 text-white animate-spin" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 text-center sm:text-left space-y-2">
                      <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
                        <button
                          type="button"
                          disabled={uploadingImage}
                          onClick={() => fileInputRef.current?.click()}
                          className="px-4 py-2.5 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-xs font-bold transition-all shadow-none flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          <UploadSimple className="w-4 h-4 text-sky-300" />
                          <span>{uploadingImage ? "Mengunggah..." : "Unggah Foto dari Perangkat"}</span>
                        </button>

                        {formPengurusImage && formPengurusImage !== FOTO_DEFAULT && (
                          <button
                            type="button"
                            onClick={() => setFormPengurusImage(FOTO_DEFAULT)}
                            className="px-3 py-2.5 rounded-none bg-white dark:bg-white/10 hover:bg-slate-100 dark:hover:bg-white/15 text-slate-600 dark:text-slate-300 text-xs font-semibold border border-slate-200 dark:border-white/10 transition-colors cursor-pointer"
                          >
                            Reset Default
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-slate-400 leading-relaxed">
                        Pilih foto peserta dari perangkat Anda (mendukung JPG, PNG, atau WebP). Berkas akan otomatis dikompres dan disimpan.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-white/5 p-3.5 rounded-none border border-[#00296E]/15 dark:border-white/10">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-[#0094E0] dark:text-[#38BDF8]" />
                    <span>QR Code Token</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormPengurusToken(generateQrToken(formPengurusNim))}
                    className="text-[10px] font-bold text-sky-600 dark:text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    Generate Ulang
                  </button>
                </div>
                <input
                  type="text"
                  value={formPengurusToken}
                  onChange={(e) => setFormPengurusToken(e.target.value)}
                  placeholder="Auto-generated dari NIM dan Nama"
                  className="w-full px-3 py-2 text-xs font-mono font-bold rounded-none border border-[#00296E]/20 dark:border-white/15 bg-white dark:bg-[#001740] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8]"
                />
                <p className="text-[10px] text-slate-400 dark:text-slate-400 mt-1">
                  Token unik ini di-encode ke dalam QR Code kartu identitas untuk dipindai oleh admin saat absensi.
                </p>
              </div>

            </form>
      </DashboardModal>

      <DashboardModal
        open={!!pengurusToDelete}
        onClose={() => setPengurusToDelete(null)}
        variant="konfirmasi"
        busy={deletingPengurus}
        title="Keluarkan dari kabinet ini?"
        footer={
          <>
            <button
              type="button"
              disabled={deletingPengurus}
              onClick={() => setPengurusToDelete(null)}
              className="flex-1 py-2.5 rounded-none border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deletingPengurus}
              onClick={handleConfirmDeletePengurus}
              className="flex-1 py-2.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-none flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {deletingPengurus ? (
                <>
                  <ArrowsClockwise className="w-3.5 h-3.5 animate-spin" />
                  <span>Mengeluarkan...</span>
                </>
              ) : (
                <>
                  <Trash className="w-3.5 h-3.5" />
                  <span>Ya, Keluarkan</span>
                </>
              )}
            </button>
          </>
        }
      >
        {pengurusToDelete && (
          <div className="text-center">
            <div className="w-12 h-12 rounded-none bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 flex items-center justify-center mx-auto mb-4">
              <Trash className="w-6 h-6" />
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Anda akan menghapus peserta berikut dari daftar pengurus HIMASI:
            </p>

            <div className="mt-4 p-3 bg-slate-50 dark:bg-white/5 rounded-none border border-[#00296E]/15 dark:border-white/10 flex items-center gap-3 text-left">
              <div className="w-11 h-11 rounded-none overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                <img
                  src={pengurusToDelete.image}
                  alt={pengurusToDelete.nama}
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    pakaiFotoDefault(e);
                  }}
                />
              </div>
              <div className="overflow-hidden flex-1">
                <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                  {pengurusToDelete.nama}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {pengurusToDelete.nim} • {pengurusToDelete.divisi}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-400 truncate">
                  {pengurusToDelete.jabatan}
                </p>
              </div>
            </div>

            <div className="mt-4 p-2.5 rounded-none bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[11px] font-medium text-left">
              Orang ini hanya dikeluarkan dari kabinet ini. Kartu QR-nya tetap berlaku di kabinet lain; datanya ikut dihapus hanya bila ia bukan anggota kabinet mana pun.
            </div>

          </div>
        )}
      </DashboardModal>

      <DashboardModal
        open={isDokumenModalOpen}
        onClose={() => setIsDokumenModalOpen(false)}
        busy={savingDokumen}
        size="lg"
        icon={
          <div className="w-10 h-10 rounded-none bg-sky-50 dark:bg-sky-950/40 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center border border-sky-100 dark:border-sky-800/40">
            <FileText className="w-5 h-5 text-[#0094E0] dark:text-[#38BDF8]" />
          </div>
        }
        title={editingDokumen ? "Edit Dokumen Organisasi" : "Tambah Dokumen Organisasi"}
        subtitle="Berkas resmi yang dapat diunduh publik di halaman Profil HIMASI"
        footer={
          <>
            <button
              type="button"
              disabled={savingDokumen || uploadingPdf}
              onClick={() => setIsDokumenModalOpen(false)}
              className="px-4 py-2.5 rounded-none border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              form="dashboard-dokumen-form"
              disabled={savingDokumen || uploadingPdf || !formDokumenFileUrl}
              className="px-5 py-2.5 rounded-none bg-[#00296E] dark:bg-[#38BDF8] hover:bg-[#001f54] dark:hover:bg-[#0284C7] text-white dark:text-[#001740] text-xs font-bold transition-all shadow-none flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingDokumen ? (
                <>
                  <ArrowsClockwise className="w-3.5 h-3.5 animate-spin text-white dark:text-[#001740]" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] dark:text-[#001740]" />
                  <span>{editingDokumen ? "Simpan Perubahan" : "Terbitkan Dokumen"}</span>
                </>
              )}
            </button>
          </>
        }
      >
            <form id="dashboard-dokumen-form" onSubmit={handleSaveDokumen} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Judul Dokumen <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formDokumenJudul}
                  onChange={(e) => setFormDokumenJudul(e.target.value)}
                  placeholder="Contoh: AD HIMASI, ART HIMASI, SK Kepengurusan"
                  className="w-full px-3.5 py-2.5 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Deskripsi Singkat <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={formDokumenDeskripsi}
                  onChange={(e) => setFormDokumenDeskripsi(e.target.value)}
                  placeholder="Contoh: Anggaran Dasar HIMASI ISB Atma Luhur Periode 2024/2025"
                  className="w-full px-3.5 py-2.5 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white text-xs font-normal focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nomor Urut Tampilan
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    value={formDokumenUrutan}
                    onChange={(e) => setFormDokumenUrutan(parseInt(e.target.value) || 1)}
                    className="w-24 px-3.5 py-2.5 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8]"
                  />
                  <span className="text-[11px] text-slate-400 dark:text-slate-400">
                    Dokumen dengan nomor urut lebih kecil muncul lebih awal (1 = kartu paling kiri).
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Berkas Fisik PDF <span className="text-rose-500">*</span>
                </label>

                <input
                  ref={pdfFileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleProcessPdfFile(file);
                    }
                  }}
                />

                {formDokumenFileUrl ? (
                  <div className="p-3.5 rounded-none bg-sky-50/60 dark:bg-white/5 border border-sky-100 dark:border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-none bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/40 flex items-center justify-center shrink-0 font-black text-xs">
                        PDF
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {formDokumenFileName || "Dokumen.pdf"}
                        </p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-400 font-medium">
                          {formDokumenFileSize || "PDF Siap Diunduh"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={formDokumenFileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-none bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1"
                      >
                        <ArrowSquareOut className="w-3 h-3 text-[#0094E0] dark:text-[#38BDF8]" />
                        <span>Pratinjau</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => pdfFileInputRef.current?.click()}
                        disabled={uploadingPdf}
                        className="px-2.5 py-1.5 rounded-none bg-[#00296E] hover:bg-[#001f54] text-[11px] font-bold text-white transition-colors cursor-pointer"
                      >
                        Ganti PDF
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => !uploadingPdf && pdfFileInputRef.current?.click()}
                    className={`border border-dashed rounded-none p-6 text-center transition-all cursor-pointer ${
                      uploadingPdf
                        ? "border-[#0094E0] bg-sky-50/40 dark:bg-white/10"
                        : "border-[#00296E]/20 dark:border-white/15 hover:border-[#0094E0] bg-slate-50 dark:bg-white/5"
                    }`}
                  >
                    {uploadingPdf ? (
                      <div className="flex flex-col items-center justify-center py-2">
                        <ArrowsClockwise className="w-8 h-8 text-[#0094E0] dark:text-[#38BDF8] animate-spin mb-2" />
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Mengunggah Berkas PDF...</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Menyiapkan penyimpanan berkas dokumen</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-1">
                        <div className="w-12 h-12 rounded-none bg-sky-50 dark:bg-white/10 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center mb-2">
                          <UploadSimple className="w-6 h-6" />
                        </div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Klik untuk unggah berkas PDF dari perangkat
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Format dokumen PDF • Ukuran berkas maksimal 25 MB
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

            </form>
      </DashboardModal>

      <DashboardModal
        open={!!dokumenToDelete}
        onClose={() => setDokumenToDelete(null)}
        variant="konfirmasi"
        busy={deletingDokumen}
        title="Hapus Dokumen Organisasi?"
        footer={
          <>
            <button
              type="button"
              disabled={deletingDokumen}
              onClick={() => setDokumenToDelete(null)}
              className="flex-1 py-2.5 rounded-none border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deletingDokumen}
              onClick={handleConfirmDeleteDokumen}
              className="flex-1 py-2.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-none flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {deletingDokumen ? (
                <>
                  <ArrowsClockwise className="w-3.5 h-3.5 animate-spin" />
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
        {dokumenToDelete && (
          <div className="text-center">
            <div className="w-12 h-12 rounded-none bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 flex items-center justify-center mx-auto mb-4">
              <Trash className="w-6 h-6" />
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Anda akan menghapus dokumen berikut dari daftar publik:
            </p>

            <div className="mt-4 p-3 bg-slate-50 dark:bg-white/5 rounded-none border border-[#00296E]/15 dark:border-white/10 flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-none bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 flex items-center justify-center shrink-0 font-black text-xs">
                PDF
              </div>
              <div className="overflow-hidden flex-1">
                <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                  {dokumenToDelete.judul}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {dokumenToDelete.deskripsi}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-400 font-mono truncate">
                  {dokumenToDelete.file_name} • {dokumenToDelete.file_size || "PDF"}
                </p>
              </div>
            </div>

            <div className="mt-4 p-2.5 rounded-none bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[11px] font-medium text-left">
              Dokumen ini tidak akan bisa diunduh lagi oleh pengunjung di halaman Profil HIMASI.
            </div>
          </div>
        )}
      </DashboardModal>

      <DashboardModal
        open={isTambahKegiatanModalOpen}
        onClose={() => setIsTambahKegiatanModalOpen(false)}
        busy={savingKegiatan}
        size="md"
        icon={
          <div className="w-9 h-9 rounded-none bg-sky-100 dark:bg-sky-950/40 text-[#00296E] dark:text-[#38BDF8] flex items-center justify-center border border-sky-200 dark:border-sky-800/40">
            <CalendarBlank className="w-5 h-5 text-[#0094E0] dark:text-[#38BDF8]" />
          </div>
        }
        title="Tambah Kegiatan Baru"
        subtitle="Masukkan nama kegiatan, tanggal, dan jam"
        footer={
          <>
            <button
              type="button"
              disabled={savingKegiatan}
              onClick={() => setIsTambahKegiatanModalOpen(false)}
              className="px-4 py-2.5 rounded-none text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              form="dashboard-kegiatan-form"
              disabled={savingKegiatan}
              className="px-5 py-2.5 rounded-none bg-[#00296E] dark:bg-[#38BDF8] hover:bg-[#001f54] dark:hover:bg-[#0284C7] text-white dark:text-[#001740] text-xs font-bold transition-all shadow-none flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4 text-[#38BDF8] dark:text-[#001740]" />
              <span>Simpan & Pilih Kegiatan</span>
            </button>
          </>
        }
      >
            <form id="dashboard-kegiatan-form" onSubmit={handleSimpanKegiatan} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Kegiatan / Rapat / Acara <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Rapat Pleno Kabinet / Workshop UI/UX"
                  value={formNamaKegiatan}
                  onChange={(e) => setFormNamaKegiatan(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tanggal Pelaksanaan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formTanggalKegiatan}
                  onChange={(e) => setFormTanggalKegiatan(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Waktu / Jam Pelaksanaan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 08:30 WIB atau 09:00 - 12:00 WIB"
                  value={formJamKegiatan}
                  onChange={(e) => setFormJamKegiatan(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                <p className="text-[11px] text-slate-400 dark:text-slate-400 mt-1">
                  Format waktu akan otomatis dicetak pada lembar rekap PDF ber-kop surat.
                </p>
              </div>
            </form>
      </DashboardModal>

      <DashboardModal
        open={!!kegiatanToDelete}
        onClose={() => setKegiatanToDelete(null)}
        variant="konfirmasi"
        size="md"
        busy={deletingKegiatan}
        icon={
          <div className="w-11 h-11 rounded-none bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-100 dark:border-rose-900/40">
            <Trash className="w-6 h-6" />
          </div>
        }
        title="Hapus Agenda Kegiatan?"
        subtitle="Tindakan ini permanen dan tidak dapat dibatalkan"
        footer={
          <>
            <button
              type="button"
              disabled={deletingKegiatan}
              onClick={() => setKegiatanToDelete(null)}
              className="px-4 py-2.5 rounded-none text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deletingKegiatan}
              onClick={handleConfirmDeleteKegiatan}
              className="px-5 py-2.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-none flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {deletingKegiatan ? (
                <>
                  <ArrowsClockwise className="w-4 h-4 animate-spin text-white" />
                  <span>Menghapus...</span>
                </>
              ) : (
                <>
                  <Trash className="w-4 h-4 text-rose-200" />
                  <span>Ya, Hapus Kegiatan</span>
                </>
              )}
            </button>
          </>
        }
      >
        {kegiatanToDelete && (
            <div className="mt-4 p-4 rounded-none bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 text-xs space-y-1.5">
              <p className="text-slate-600 dark:text-slate-300 font-medium">
                Anda akan menghapus kegiatan:
              </p>
              <p className="text-sm font-black text-rose-800 dark:text-rose-300">
                {kegiatanToDelete.nama}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                {formatTanggalIndo(kegiatanToDelete.tanggal)} • {kegiatanToDelete.jam}
              </p>
              <p className="text-[11px] text-rose-700 dark:text-rose-300 pt-1.5 font-medium border-t border-rose-200/60 dark:border-rose-900/40 mt-2">
                Seluruh catatan presensi scan QR pengurus untuk kegiatan ini juga akan dihapus dari sistem.
              </p>
            </div>
        )}
      </DashboardModal>

      <DashboardModal
        open={!!aspirasiToDelete}
        onClose={() => setAspirasiToDelete(null)}
        variant="konfirmasi"
        size="md"
        busy={deletingAspirasi}
        icon={
          <div className="w-11 h-11 rounded-none bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-100 dark:border-rose-900/40">
            <Trash className="w-6 h-6" />
          </div>
        }
        title="Hapus Catatan Aspirasi?"
        subtitle="Data aspirasi akan dihapus permanen dari sistem"
        footer={
          <>
            <button
              type="button"
              disabled={deletingAspirasi}
              onClick={() => setAspirasiToDelete(null)}
              className="px-4 py-2.5 rounded-none text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deletingAspirasi}
              onClick={handleConfirmDeleteAspirasi}
              className="px-5 py-2.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-none flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {deletingAspirasi ? (
                <>
                  <ArrowsClockwise className="w-4 h-4 animate-spin text-white" />
                  <span>Menghapus...</span>
                </>
              ) : (
                <>
                  <Trash className="w-4 h-4 text-rose-200" />
                  <span>Ya, Hapus Aspirasi</span>
                </>
              )}
            </button>
          </>
        }
      >
        {aspirasiToDelete && (
            <div className="mt-4 p-4 rounded-none bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 text-xs space-y-1.5">
              <p className="text-slate-600 dark:text-slate-300 font-medium">
                Pengirim: <strong className="text-slate-900 dark:text-white">{aspirasiToDelete.email}</strong> (Angkatan {aspirasiToDelete.angkatan})
              </p>
              <p className="text-slate-700 dark:text-slate-200 italic border-l-2 border-rose-400 pl-2.5 py-1 text-[11px] line-clamp-3">
                &ldquo;{aspirasiToDelete.pesan}&rdquo;
              </p>
            </div>
        )}
      </DashboardModal>

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigateTab={handleTabChange}
        currentUserRole={currentUserRole}
        onToggleTheme={toggleTheme}
        isDarkMode={theme === "dark"}
        onRefreshData={fetchAspirasi}
        showToast={showToast}
      />

      {toastMessage && (
        <div className="no-print fixed bottom-6 right-6 z-[110] max-w-md animate-in slide-in-from-bottom-5 duration-300">
          <div className="bg-[#00296E] text-white px-4 py-3 rounded-2xl shadow-2xl border border-sky-400/30 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-xs font-semibold">{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="ml-auto text-sky-200 hover:text-white text-xs font-bold p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
