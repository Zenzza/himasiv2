"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Users,
  ShieldCheck,
  MagnifyingGlass,
  Funnel,
  UserCheck,
  ShieldWarning,
  Warning,
  CheckCircle,
  ArrowsClockwise,
  Copy,
  Check,
  X,
  Code,
  Lock,
  Wrench,
  ToggleLeft,
  ToggleRight,
  Clock,
} from "@phosphor-icons/react";
import {
  UserProfile,
  UserRole,
  ROLE_LABELS,
  ROLE_BADGE_STYLES,
} from "@/lib/types/auth";
import { getAllUserProfiles, updateUserRole } from "@/lib/supabase/users";
import { getMaintenanceMode, setMaintenanceMode } from "@/lib/supabase/system-settings";
import { recordAuditLog } from "@/lib/supabase/audit-log";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import DashboardMetricStrip from "@/components/dashboard/ui/dashboard-metric-strip";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import { DataCard, DataCardList } from "@/components/dashboard/ui/data-card";

interface UserManagerProps {
  currentUserEmail?: string;
  currentUserName?: string;
}

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  super_admin:
    "Akses penuh tanpa batas: Pengelolaan teknis, Database Supabase, dan Manajemen Hak Pengguna.",
  bph: "Pimpinan organisasi: Monitoring ringkasan, absensi QR, rekapitulasi PDF, aspirasi, dan dokumen.",
  medkominfo:
    "Editor & Pengelola Harian: Meninjau (Acc/Tolak) draf berita, kalender, kartu QR, dan dokumen publik.",
  humas:
    "Kontributor HUMAS: Membuat draf berita, agenda, konten, dan mengelola apresiasi serta aspirasi (terbit setelah disetujui Medkominfo).",
  biskraf:
    "Kontributor BISKRAF: Hak sama dengan HUMAS, untuk anggota divisi Bisnis Kreatif.",
  misterius:
    "Belum diberi role: tidak dapat membuka menu apa pun sampai Super Admin memilih role.",
};

export default function UserManager({ currentUserEmail, currentUserName }: UserManagerProps) {
  const actorName = currentUserName || currentUserEmail || "Super Admin";
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");

  // State Modal Ubah Role
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [targetRole, setTargetRole] = useState<UserRole>("misterius");
  const [savingRole, setSavingRole] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // SQL Migration Banner Toggle
  const [showSqlMigration, setShowSqlMigration] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Maintenance Mode (503) State
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceEstimated, setMaintenanceEstimated] = useState("~15-30 Menit");
  const [savingMaintenance, setSavingMaintenance] = useState(false);
  const [maintenanceToast, setMaintenanceToast] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    void getMaintenanceMode().then((settings) => {
      if (!isMounted) return;
      setMaintenanceEnabled(settings.enabled);
      if (settings.estimatedEnd) {
        setMaintenanceEstimated(settings.estimatedEnd);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleMaintenance = async () => {
    setSavingMaintenance(true);
    try {
      const nextState = !maintenanceEnabled;
      await setMaintenanceMode(nextState, undefined, maintenanceEstimated);
      setMaintenanceEnabled(nextState);
      setMaintenanceToast(
        nextState
          ? "Mode pemeliharaan sistem AKTIF. Pengunjung umum kini dialihkan ke /error/503."
          : "Mode pemeliharaan sistem DINONAKTIFKAN. Seluruh halaman web dapat diakses normal."
      );
      recordAuditLog({
        pengurus_nama: actorName,
        pengurus_role: "super_admin",
        modul: "sistem",
        aksi: nextState
          ? "Mengaktifkan Mode Pemeliharaan Sistem (503)"
          : "Menonaktifkan Mode Pemeliharaan Sistem",
        status: "berhasil",
        detail: `Estimasi: ${maintenanceEstimated}. Akses publik dialihkan/dipulihkan.`,
      }).catch((err) => console.warn("[UserManager] Gagal mencatat audit log maintenance:", err));

      setTimeout(() => setMaintenanceToast(null), 4000);
    } catch (err) {
      console.error("Gagal mengubah mode maintenance:", err);
    } finally {
      setSavingMaintenance(false);
    }
  };

  const handleUpdateEstimatedTime = async (newTime: string) => {
    setMaintenanceEstimated(newTime);
    if (maintenanceEnabled) {
      await setMaintenanceMode(true, undefined, newTime);
    }
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllUserProfiles();
      setProfiles(data);
    } catch (err) {
      console.error("Gagal memuat data pengguna:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    void Promise.resolve().then(async () => {
      if (isMounted) {
        await fetchUsers();
      }
    });
    return () => {
      isMounted = false;
    };
  }, [fetchUsers]);

  // Filter & Search Logic
  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      const matchRole = roleFilter === "all" || p.role === roleFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.nama_lengkap.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.divisi.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q);
      return matchRole && matchSearch;
    });
  }, [profiles, roleFilter, searchQuery]);

  // Statistik Distribusi Role
  const stats = useMemo(() => {
    const counts = {
      super_admin: 0,
      bph: 0,
      medkominfo: 0,
      humas: 0,
      biskraf: 0,
      misterius: 0,
    };
    profiles.forEach((p) => {
      if (counts[p.role] !== undefined) {
        counts[p.role]++;
      }
    });
    return counts;
  }, [profiles]);

  const handleOpenRoleModal = (user: UserProfile) => {
    setSelectedUser(user);
    setTargetRole(user.role);
    setActionError(null);
  };

  const handleSaveRole = async () => {
    if (!selectedUser) return;
    setSavingRole(true);
    setActionError(null);

    try {
      const res = await updateUserRole(
        selectedUser.id,
        targetRole,
        selectedUser.email,
        currentUserEmail
      );

      if (res.success) {
        setActionSuccess(res.message);
        // Perbarui list lokal
        setProfiles((prev) =>
          prev.map((p) => (p.id === selectedUser.id ? { ...p, role: targetRole } : p))
        );

        recordAuditLog({
          pengurus_nama: actorName,
          pengurus_role: "super_admin",
          modul: "users",
          aksi: `Mengubah peran akun ${selectedUser.nama_lengkap || selectedUser.email} menjadi ${ROLE_LABELS[targetRole] || targetRole}`,
          status: "berhasil",
          detail: `User ID: ${selectedUser.id}, Email: ${selectedUser.email}, Peran lama: ${selectedUser.role}, Peran baru: ${targetRole}`,
        }).catch((err) => console.warn("[UserManager] Gagal mencatat audit log role:", err));

        setTimeout(() => {
          setSelectedUser(null);
          setActionSuccess(null);
        }, 1500);
      } else {
        setActionError(res.message);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat memperbarui peran.";
      setActionError(msg);
    } finally {
      setSavingRole(false);
    }
  };

  const SQL_MIGRATION_TEXT = `-- SQL Script Migrasi & Sinkronisasi User Profiles Supabase HIMASI
-- Jalankan skrip ini di Supabase SQL Editor:

-- 1. Buat Tabel public.profiles jika belum ada
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  nama_lengkap TEXT,
  jabatan TEXT DEFAULT 'Pengurus HIMASI',
  divisi TEXT DEFAULT 'Kabinet REKSABUDAYA',
  role TEXT NOT NULL DEFAULT 'misterius',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'misterius';

-- 2. Aktifkan Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Pengurus dapat membaca profil" ON public.profiles;
CREATE POLICY "Pengurus dapat membaca profil"
  ON public.profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Pengurus dapat mengupdate profil sendiri" ON public.profiles;
CREATE POLICY "Pengurus dapat mengupdate profil sendiri"
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Policy Super Admin dan perlindungan role dibuat oleh supabase/migrations/20261201_secure_fitur_utama.sql.
-- Jangan membuat policy FOR ALL dengan USING (true), karena semua akun bisa mengubah dan menghapus profil.

-- 3. Trigger otomatis saat user baru terdaftar di auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nama_lengkap, jabatan, divisi, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'Pengurus HIMASI'),
    COALESCE(NEW.raw_user_meta_data->>'divisi', 'Kabinet REKSABUDAYA'),
    CASE 
      WHEN NEW.email = 'himasi@atmaluhur.ac.id' THEN 'super_admin'
      ELSE 'misterius'
    END
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. SINKRONISASI SEMUA USER DARI auth.users KE public.profiles
INSERT INTO public.profiles (id, email, nama_lengkap, role)
SELECT 
  id, 
  email, 
  COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1)),
  CASE 
    WHEN email = 'himasi@atmaluhur.ac.id' THEN 'super_admin'
    ELSE 'misterius'
  END
FROM auth.users
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email;

-- 5. Kolom status persetujuan pada berita & kalender
ALTER TABLE public.berita 
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published',
ADD COLUMN IF NOT EXISTS catatan_revisi TEXT;

ALTER TABLE public.agenda_kalender 
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published',
ADD COLUMN IF NOT EXISTS catatan_revisi TEXT;

-- 6. Tabel Pengaturan Sistem & Mode Pemeliharaan (503)
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value JSONB,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Pengaturan sistem dapat dibaca publik" ON public.system_settings;
CREATE POLICY "Pengaturan sistem dapat dibaca publik"
  ON public.system_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Super admin dapat mengelola pengaturan sistem" ON public.system_settings;
CREATE POLICY "Super admin dapat mengelola pengaturan sistem"
  ON public.system_settings FOR ALL TO authenticated USING (true);

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.system_settings;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
END $$;

NOTIFY pgrst, 'reload schema';`;

  const handleCopySql = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(SQL_MIGRATION_TEXT);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Section */}
      <DashboardPageHeader
        title="Manajemen Pengguna & Otorisasi Pengurus"
        subtitle="Kelola akun pengurus HIMASI, penetapan divisi, dan pembagian hak akses fitur dashboard."
        onRefresh={fetchUsers}
        refreshLoading={loading}
        secondaryAction={{
          label: showSqlMigration ? "Tutup Skrip SQL" : "Skrip SQL Supabase",
          onClick: () => setShowSqlMigration(!showSqlMigration),
          icon: <Code className="w-4 h-4 text-[#0094E0] dark:text-[#38BDF8]" />,
        }}
      />

      {/* 2. SQL Migration Helper Banner (Expandable) */}
      {showSqlMigration && (
        <div className="bg-slate-900 text-slate-200 p-5 rounded-none border border-slate-800 shadow-none animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Code className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                SQL Migration Script (Supabase SQL Editor)
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors cursor-pointer"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? "Tersalin!" : "Salin Skrip SQL"}</span>
            </button>
          </div>
          <pre className="text-[11px] font-mono bg-slate-950 p-4 rounded-none overflow-x-auto text-emerald-400 border border-slate-800/80">
            {SQL_MIGRATION_TEXT}
          </pre>
          <p className="text-[11px] text-slate-400 mt-2">
            💡 Skrip ini memastikan tabel <code>profiles</code> memiliki kolom <code>role</code>, serta tabel <code>berita</code> &amp; <code>agenda_kalender</code> memiliki kolom <code>status</code> &amp; <code>catatan_revisi</code>.
          </p>
        </div>
      )}

      {/* 2.1 Mode Pemeliharaan Sistem (503) Super Admin Gate */}
      <div
        className={`p-5 rounded-none border transition-all duration-200 shadow-none ${
          maintenanceEnabled
            ? "bg-amber-500/10 border-amber-500/40 text-amber-900 dark:text-amber-200"
            : "bg-white dark:bg-[#001438] border-[#00296E]/20 dark:border-white/10 text-slate-900 dark:text-white"
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 rounded-none flex items-center justify-center shrink-0 border border-[#00296E]/15 dark:border-white/10 ${
                maintenanceEnabled
                  ? "bg-amber-500 text-white shadow-none"
                  : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="flex max-sm:flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold tracking-tight text-[#00296E] dark:text-white">
                  Mode Pemeliharaan Sistem (Error 503 Gate)
                </h3>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-none text-[10px] font-bold tracking-wide uppercase font-mono ${
                    maintenanceEnabled
                      ? "bg-amber-200 dark:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/50"
                      : "bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-white/10"
                  }`}
                >
                  {maintenanceEnabled ? "Aktif (Terkunci)" : "Nonaktif (Normal)"}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl leading-relaxed">
                Ketika aktif, pengunjung publik dialihkan otomatis ke halaman <strong>/error/503</strong> penuh.
                Halaman <strong>/login</strong> dan dashboard pengurus tetap terbuka agar Super Admin dapat mengelola sistem.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end max-sm:flex-col max-sm:items-stretch">
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#001740] px-3 py-1.5 rounded-none border border-[#00296E]/20 dark:border-white/20 text-xs max-lg:min-h-10">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Estimasi:</span>
              <input
                type="text"
                value={maintenanceEstimated}
                onChange={(e) => handleUpdateEstimatedTime(e.target.value)}
                placeholder="misal ~15-30 Menit"
                className="w-28 max-sm:flex-1 max-sm:min-w-0 text-xs font-semibold text-[#00296E] dark:text-white bg-transparent border-0 rounded-none px-1 py-0.5 outline-hidden"
              />
            </div>

            <button
              type="button"
              onClick={handleToggleMaintenance}
              disabled={savingMaintenance}
              className={`inline-flex items-center max-sm:justify-center max-lg:min-h-10 gap-2 px-4 py-2 rounded-none text-xs font-bold transition-all shadow-none cursor-pointer disabled:opacity-50 uppercase tracking-wider ${
                maintenanceEnabled
                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                  : "bg-[#00296E] hover:bg-[#001f54] text-white"
              }`}
            >
              {maintenanceEnabled ? (
                <>
                  <ToggleRight className="w-4 h-4" />
                  <span>{savingMaintenance ? "Mematikan..." : "Nonaktifkan 503"}</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4" />
                  <span>{savingMaintenance ? "Mengaktifkan..." : "Aktifkan 503"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {maintenanceToast && (
          <div className="mt-3 text-xs font-medium px-3.5 py-2 rounded-none bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 animate-in fade-in duration-150 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{maintenanceToast}</span>
          </div>
        )}
      </div>

      {/* 3. Stat Cards Peran (Swiss Hairline Strip) */}
      <DashboardMetricStrip
        columns={4}
        metrics={[
          {
            order: "01.",
            label: "TOTAL PENGGUNA",
            value: profiles.length,
            sublabel: "Akun Terdaftar",
            variant: "default",
            icon: <Users className="w-4 h-4" />,
            loading: loading,
          },
          {
            order: "02.",
            label: "SUPER ADMIN",
            value: stats.super_admin,
            sublabel: "Akses Penuh",
            variant: "info",
            icon: <ShieldCheck className="w-4 h-4" />,
            loading: loading,
          },
          {
            order: "03.",
            label: "PIMPINAN BPH",
            value: stats.bph,
            sublabel: "Pengurus Inti",
            variant: "success",
            icon: <UserCheck className="w-4 h-4" />,
            loading: loading,
          },
          {
            order: "04.",
            label: "DIVISI KONTEN",
            value: stats.medkominfo + stats.humas + stats.biskraf,
            sublabel: `${stats.medkominfo} Medkom, ${stats.humas} Humas, ${stats.biskraf} Biskraf · ${stats.misterius} menunggu role`,
            variant: "warning",
            icon: <ShieldWarning className="w-4 h-4" />,
            loading: loading,
          },
        ]}
      />

      {/* 4. Controls: Pencarian & Filter Peran */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#001438] p-4 rounded-none border border-[#00296E]/20 dark:border-white/10 shadow-none">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <MagnifyingGlass className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari berdasarkan nama, email, divisi, jabatan..."
            className="w-full pl-10 pr-4 py-2 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-slate-50/70 dark:bg-[#001740] text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Funnel className="w-4 h-4 text-slate-400" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as "all" | UserRole)}
            className="max-lg:min-h-10 px-3 py-2 rounded-none border border-[#00296E]/20 dark:border-white/20 bg-white dark:bg-[#001740] text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] cursor-pointer"
          >
            <option value="all" className="bg-white dark:bg-[#001740] text-slate-900 dark:text-white">Semua Peran ({profiles.length})</option>
            <option value="super_admin" className="bg-white dark:bg-[#001740] text-slate-900 dark:text-white">Super Admin ({stats.super_admin})</option>
            <option value="bph" className="bg-white dark:bg-[#001740] text-slate-900 dark:text-white">BPH ({stats.bph})</option>
            <option value="medkominfo" className="bg-white dark:bg-[#001740] text-slate-900 dark:text-white">Medkominfo ({stats.medkominfo})</option>
            <option value="humas" className="bg-white dark:bg-[#001740] text-slate-900 dark:text-white">HUMAS ({stats.humas})</option>
            <option value="biskraf" className="bg-white dark:bg-[#001740] text-slate-900 dark:text-white">BISKRAF ({stats.biskraf})</option>
            <option value="misterius" className="bg-white dark:bg-[#001740] text-slate-900 dark:text-white">Misterius ({stats.misterius})</option>
          </select>
        </div>
      </div>

      {/* 5. Tabel Daftar Pengguna & Hak Akses */}
      <div className="bg-white dark:bg-[#001438] rounded-none border border-[#00296E]/20 dark:border-white/10 shadow-none overflow-hidden">
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFBFC] dark:bg-[#001233] border-b border-[#00296E]/20 dark:border-white/10 text-[10px] font-bold text-[#00296E] dark:text-slate-200 uppercase tracking-wider">
                <th className="py-3.5 px-4 w-12 text-center font-mono">No</th>
                <th className="py-3.5 px-4 sm:px-6">Pengurus</th>
                <th className="py-3.5 px-4">Divisi &amp; Jabatan</th>
                <th className="py-3.5 px-4">Hak Akses (Role)</th>
                <th className="py-3.5 px-4 text-center">Status Akun</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/5 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <ArrowsClockwise className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                    <span>Memuat data pengguna &amp; hak akses...</span>
                  </td>
                </tr>
              ) : filteredProfiles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300">Tidak ada pengurus yang cocok</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Coba ubah kata kunci pencarian atau reset filter peran.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredProfiles.map((user, idx) => {
                  const isCurrentLoggedIn = currentUserEmail === user.email;
                  const isPrimarySuperAdmin = user.email === "himasi@atmaluhur.ac.id";

                  return (
                    <tr key={user.id} className="hover:bg-[#00296E]/[0.02] dark:hover:bg-white/[0.03] transition-colors">
                      {/* Kolom 0: Nomor urut */}
                      <td className="py-3.5 px-4 text-center font-mono text-slate-400 dark:text-slate-500 font-bold">
                        {idx + 1}
                      </td>

                      {/* Kolom 1: Profil / Nama & Email */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-none bg-slate-100 dark:bg-white/10 border border-[#00296E]/15 dark:border-white/10 flex items-center justify-center font-bold text-xs text-[#00296E] dark:text-[#38BDF8] shrink-0">
                            {user.nama_lengkap.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 dark:text-white">{user.nama_lengkap}</span>
                              {isCurrentLoggedIn && (
                                <span className="text-[9px] font-bold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 px-1.5 py-0.2 rounded-none font-mono">
                                  Anda
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono block mt-0.5">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Kolom 2: Divisi & Jabatan */}
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 block">{user.jabatan}</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">{user.divisi}</span>
                      </td>

                      {/* Kolom 3: Badge Role */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none text-[10px] font-bold border font-mono uppercase ${
                            ROLE_BADGE_STYLES[user.role] || "bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          <span>{ROLE_LABELS[user.role] || user.role}</span>
                        </span>
                      </td>

                      {/* Kolom 4: Status Akun */}
                      <td className="py-3.5 px-4 text-center">
                        {isPrimarySuperAdmin ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-500/30 px-2 py-0.5 rounded-none font-mono">
                            <Lock className="w-3 h-3" />
                            <span>Kunci Sistem</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 px-2 py-0.5 rounded-none font-mono">
                            <CheckCircle className="w-3 h-3" />
                            <span>Aktif</span>
                          </span>
                        )}
                      </td>

                      {/* Kolom 5: Tombol Aksi Ubah Role */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenRoleModal(user)}
                          disabled={isPrimarySuperAdmin && isCurrentLoggedIn}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-semibold bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 hover:border-[#00296E] dark:hover:border-[#38BDF8] hover:text-[#00296E] dark:hover:text-[#38BDF8] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shadow-none disabled:opacity-40 disabled:cursor-not-allowed uppercase tracking-wider"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Ubah Peran</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <DataCardList
          isEmpty={loading || filteredProfiles.length === 0}
          empty={
            loading ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <ArrowsClockwise className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                <span>Memuat data pengguna &amp; hak akses...</span>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs">
                <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="font-semibold text-slate-600 dark:text-slate-300">Tidak ada pengurus yang cocok</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Coba ubah kata kunci pencarian atau reset filter peran.
                </p>
              </div>
            )
          }
        >
          {filteredProfiles.map((user, idx) => {
            const isCurrentLoggedIn = currentUserEmail === user.email;
            const isPrimarySuperAdmin = user.email === "himasi@atmaluhur.ac.id";
            return (
              <DataCard
                key={user.id}
                media={
                  <div className="w-9 h-9 rounded-none bg-slate-100 dark:bg-white/10 border border-[#00296E]/15 dark:border-white/10 flex items-center justify-center font-bold text-xs text-[#00296E] dark:text-[#38BDF8]">
                    {user.nama_lengkap.charAt(0).toUpperCase()}
                  </div>
                }
                title={
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    <span>{user.nama_lengkap}</span>
                    {isCurrentLoggedIn && (
                      <span className="text-[9px] font-bold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 px-1.5 py-0.2 rounded-none font-mono">
                        Anda
                      </span>
                    )}
                  </span>
                }
                badges={
                  <>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none text-[10px] font-bold border font-mono uppercase ${
                        ROLE_BADGE_STYLES[user.role] || "bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>{ROLE_LABELS[user.role] || user.role}</span>
                    </span>
                    {isPrimarySuperAdmin ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-500/30 px-2 py-0.5 rounded-none font-mono">
                        <Lock className="w-3 h-3" />
                        <span>Kunci Sistem</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 px-2 py-0.5 rounded-none font-mono">
                        <CheckCircle className="w-3 h-3" />
                        <span>Aktif</span>
                      </span>
                    )}
                  </>
                }
                meta={[
                  { label: "No", value: idx + 1 },
                  { label: "Email", value: <span className="break-all">{user.email}</span> },
                  { label: "Jabatan", value: user.jabatan },
                  { label: "Divisi", value: user.divisi },
                ]}
                actions={
                  <button
                    type="button"
                    onClick={() => handleOpenRoleModal(user)}
                    disabled={isPrimarySuperAdmin && isCurrentLoggedIn}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-semibold bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 hover:border-[#00296E] dark:hover:border-[#38BDF8] hover:text-[#00296E] dark:hover:text-[#38BDF8] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shadow-none disabled:opacity-40 disabled:cursor-not-allowed uppercase tracking-wider"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Ubah Peran</span>
                  </button>
                }
              />
            );
          })}
        </DataCardList>
      </div>

      {/* 6. Modal Ubah Hak Akses Pengguna */}
      {selectedUser && (
        <DashboardModal
          open
          onClose={() => setSelectedUser(null)}
          busy={savingRole}
          size="lg"
          title="Ubah Hak Akses Pengguna"
          subtitle={<span className="font-mono">{selectedUser.email}</span>}
          icon={
            <div className="w-8 h-8 rounded-none bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30 flex items-center justify-center shrink-0">
              <ShieldWarning className="w-4 h-4" />
            </div>
          }
          footer={
            <>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                disabled={savingRole}
                className="px-4 py-2 rounded-none text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer uppercase tracking-wider disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleSaveRole}
                disabled={savingRole || selectedUser.role === targetRole}
                className="px-5 py-2 rounded-none text-xs font-semibold bg-[#00296E] hover:bg-[#001f54] text-white transition-all shadow-none disabled:opacity-50 cursor-pointer flex items-center gap-2 uppercase tracking-wider"
              >
                {savingRole ? (
                  <>
                    <ArrowsClockwise className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Terapkan Perubahan</span>
                  </>
                )}
              </button>
            </>
          }
        >
          <div className="space-y-4">
        <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-none border border-[#00296E]/15 dark:border-white/10 text-xs">
          <span className="text-slate-500 dark:text-slate-400 block uppercase tracking-wider text-[10px]">Nama Pengurus:</span>
          <span className="font-bold text-slate-900 dark:text-white text-sm">{selectedUser.nama_lengkap}</span>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <span>{selectedUser.jabatan}</span>
            <span>•</span>
            <span>{selectedUser.divisi}</span>
          </div>
        </div>

        {/* Pilihan Role */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-[#00296E] dark:text-white uppercase tracking-wider">
            Pilih Tingkat Wewenang:
          </label>

          {(["super_admin", "bph", "medkominfo", "humas", "biskraf", "misterius"] as UserRole[]).map((r) => {
            const isChecked = targetRole === r;
            return (
              <label
                key={r}
                className={`flex items-start gap-3 p-3.5 rounded-none border transition-all cursor-pointer select-none ${
                  isChecked
                    ? "bg-purple-500/10 border-purple-400 ring-1 ring-purple-500/30"
                    : "bg-white dark:bg-[#001740] border-[#00296E]/15 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5"
                }`}
              >
                <input
                  type="radio"
                  name="user-role-selection"
                  value={r}
                  checked={isChecked}
                  onChange={() => setTargetRole(r)}
                  className="mt-0.5 w-4 h-4 text-purple-600 focus:ring-purple-500 accent-purple-600"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">
                      {ROLE_LABELS[r]}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-none border font-mono uppercase ${ROLE_BADGE_STYLES[r]}`}
                    >
                      {r.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {ROLE_DESCRIPTIONS[r]}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        {/* Peringatan / Feedback */}
        {actionError && (
          <div className="flex items-center gap-2 p-3 rounded-none bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs">
            <Warning className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {actionSuccess && (
          <div className="flex items-center gap-2 p-3 rounded-none bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}
          </div>
        </DashboardModal>
      )}
    </div>
  );
}
