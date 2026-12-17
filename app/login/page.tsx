"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { sanitizeRedirectUrl } from "@/lib/constants/error-configs";
import {
  Lock,
  EnvelopeSimple,
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeSlash,
  Spinner,
  WarningCircle,
  CheckCircle,
  ArrowRight,
  X,
  Question,
} from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase/client";

// Gaya bersama. Varian `max-md:` = tampilan HP (foto + latar navy, field ramping);
// kelas tanpa prefiks = desktop split-screen, tidak diubah.
const FIELD =
  "w-full rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00296E] focus:border-transparent transition-all md:py-3 md:text-sm max-md:h-11 max-md:text-base max-md:border-[#6F95D6] max-md:bg-[#0A3C8F] max-md:text-white max-md:placeholder:text-sm max-md:placeholder:text-[#A9C1E8] max-md:focus:ring-[#7CCBFF]";
const LABEL =
  "block text-xs font-bold text-slate-700 mb-1.5 max-md:text-[13px] max-md:font-semibold max-md:text-white";
const FIELD_ICON =
  "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none max-md:text-[#A9C1E8]";
const EYE_BTN =
  "absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1 max-md:right-0 max-md:flex max-md:size-11 max-md:items-center max-md:justify-center max-md:p-0 max-md:text-[#D6E6FF]";
const SUBMIT_BTN =
  "w-full mt-2 py-3 rounded-xl bg-[#00296E] hover:bg-[#001f54] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed max-md:h-11 max-md:py-0 max-md:text-[15px] max-md:bg-white max-md:text-[#00296E] max-md:hover:bg-[#E8F1FF]";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams?.get("redirect");
  const targetRedirect = sanitizeRedirectUrl(rawRedirect) || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // State untuk modal pop-up kontak admin (pengganti alert browser)
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  // State untuk aktivasi invite & reset password
  const [isInviteOrRecovery, setIsInviteOrRecovery] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSettingPassword, setIsSettingPassword] = useState(false);

  // Cek apakah ada token invite / recovery di hash URL, atau jika pengurus sudah login
  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      if (hash.includes("type=invite") || hash.includes("type=recovery")) {
        setIsInviteOrRecovery(true);
        return;
      }
    }

    const checkSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session) {
          router.replace(targetRedirect);
        }
      } catch {
        // Abaikan jika offline / koneksi awal belum siap
      }
    };
    checkSession();
  }, [router, targetRedirect]);

  // Listener keyboard Escape untuk menutup modal bantuan
  useEffect(() => {
    if (!isContactModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsContactModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isContactModalOpen]);

  // Handle Set Password untuk Akun Undangan / Reset Password
  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setErrorMessage("Kata sandi minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok. Silakan periksa kembali.");
      return;
    }

    setIsSettingPassword(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setErrorMessage(error.message);
        setIsSettingPassword(false);
        return;
      }

      setSuccessMessage("Kata sandi berhasil disimpan! Mengarahkan ke Dashboard Pengurus...");
      setTimeout(() => {
        router.push(targetRedirect);
      }, 1000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan kata sandi.";
      setErrorMessage(msg);
      setIsSettingPassword(false);
    }
  };

  // Handle Login Pengurus Biasa
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (error) {
        if (error.message.includes("Invalid login credentials")) {
          setErrorMessage(
            "Email atau kata sandi pengurus salah. Silakan periksa kembali."
          );
        } else if (error.message.includes("Email not confirmed")) {
          setErrorMessage(
            "Email belum dikonfirmasi. Cek kotak masuk email Anda atau hubungi Admin Supabase."
          );
        } else {
          setErrorMessage(error.message);
        }
        setIsLoading(false);
        return;
      }

      if (data.session) {
        setSuccessMessage("Autentikasi berhasil! Mengarahkan...");
        setTimeout(() => {
          router.push(targetRedirect);
        }, 500);
      } else {
        setIsLoading(false);
        setErrorMessage("Sesi belum dapat dibuat. Pastikan email Anda sudah terkonfirmasi.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menghubungi server autentikasi.";
      setErrorMessage(msg);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] max-md:bg-[#00296E] flex flex-col justify-center items-center p-4 sm:p-6 max-md:p-0 lg:p-10 text-slate-800 font-sans relative overflow-x-hidden">

      {/* Garis Aksen Halus di Paling Atas Layar (desktop saja; di HP tertutup foto) */}
      <div className="max-md:hidden absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#00296E] via-[#0094E0] to-[#00296E]" />

      {/* Kontainer Utama Responsif: Desktop Split-Screen (md:grid) & Mobile layar penuh (shadow-none) */}
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl md:rounded-3xl shadow-none md:shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 relative z-10 transition-all max-md:min-h-dvh max-md:max-w-none max-md:border-0 max-md:rounded-none max-md:bg-[#00296E]">
        
        {/* ======================================================== */}
        {/* PANEL KIRI: MODERN SPLIT-SCREEN BRANDING (DESKTOP SAJA)  */}
        {/* ======================================================== */}
        <div className="hidden md:flex md:col-span-5 bg-gradient-to-br from-[#00296E] via-[#003893] to-[#0094E0] text-white p-8 lg:p-10 flex-col justify-between relative overflow-hidden">
          
          {/* Aksen visual halus latar belakang */}
          <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -top-12 -left-12 w-40 h-40 bg-sky-400/15 rounded-full blur-xl pointer-events-none" />

          {/* Top: Tombol Kembali ke Beranda & Badge */}
          <div className="relative z-10">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-white/80 hover:text-white transition-colors group cursor-pointer mb-6"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>

          {/* Center: Lambang Resmi & Tipografi Kabinet */}
          <div className="relative z-10 my-8">
            <div className="w-20 h-20 rounded-2xl bg-white/95 p-3 shadow-lg border border-white/30 flex items-center justify-center mb-5 backdrop-blur-xs">
              <img
                src="/logo-himasi.png"
                alt="Logo HIMASI ISB Atma Luhur"
                className="w-full h-full object-contain select-none"
              />
            </div>

            <h1 className="text-2xl lg:text-3xl font-black tracking-tight leading-tight text-white">
              {isInviteOrRecovery ? "Aktivasi Akun" : "Portal Pengurus"}
            </h1>
            <p className="text-sm font-semibold text-sky-200 mt-1">
              Kabinet REKSABUDAYA • 2025/2026
            </p>
            <p className="text-xs text-sky-100/80 leading-relaxed mt-3 max-w-xs font-normal">
              Sistem Informasi Manajemen Terpadu untuk menunjang kegiatan operasional dan aspirasi himpunan.
            </p>
          </div>

          {/* Bottom: Ticker Status Keamanan */}
          <div className="relative z-10 pt-4 border-t border-white/15 text-[11px] font-mono text-sky-100/70 flex items-center justify-between">
            <span>SECURE GATEWAY // V2</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              RLS AKTIF
            </span>
          </div>

        </div>

        {/* ======================================================== */}
        {/* PANEL KANAN: FORMULIR AUTENTIKASI (RESPONSIF KEDUA MODE) */}
        {/* ======================================================== */}
        <div className="col-span-1 md:col-span-7 md:p-8 lg:p-10 flex flex-col justify-center max-md:justify-start bg-white max-md:bg-[#00296E] max-md:text-white">

          {/* HERO KHUSUS MOBILE: foto kegiatan pengurus + judul (< md) */}
          <header className="md:hidden relative h-[40dvh] min-h-[260px] max-h-[340px] bg-[#00296E] shrink-0">
            <div className="absolute inset-0 overflow-hidden">
              <Image
                src="/hero-banner-mobile.jpg"
                alt="Pengurus HIMASI Kabinet REKSABUDAYA berdiri bersama di depan bangunan kampus"
                fill
                priority
                sizes="100vw"
                className="login-photo object-cover object-[50%_86%]"
              />
            </div>
            {/* Lapisan gradien sengaja lebih panjang 4px dari foto: tepi foto (pecahan piksel) tertutup navy penuh, tidak ada garis */}
            <div className="pointer-events-none absolute inset-x-0 top-0 -bottom-1 bg-gradient-to-b from-[#001A47]/60 via-[#00296E]/0 via-30% to-[#00296E] to-90%" />
            <Link
              href="/"
              className="absolute top-3 left-4 z-10 inline-flex items-center gap-2 min-h-11 pl-3 pr-4 rounded-full bg-[#001A47]/80 text-white text-sm font-medium focus-visible:outline-2 focus-visible:outline-[#7CCBFF]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Beranda</span>
            </Link>
            <div className="login-rise login-d1 absolute z-10 left-6 right-6 bottom-3 flex items-end gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-white p-1.5 flex items-center justify-center shrink-0">
                <img
                  src="/logo-himasi.png"
                  alt="Logo HIMASI ISB Atma Luhur"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight leading-tight text-white">
                  {isInviteOrRecovery ? "Aktivasi Akun" : "Portal Pengurus"}
                </h1>
                <p className="text-[13px] text-[#C9DBF7] mt-0.5">
                  Kabinet REKSABUDAYA · 2025/2026
                </p>
              </div>
            </div>
          </header>

          <div className="max-md:flex max-md:flex-col max-md:flex-1 max-md:px-6 max-md:pt-4 max-md:pb-6">

          {/* Keterangan singkat aktivasi (mobile saja; desktop punya header sendiri) */}
          {isInviteOrRecovery && (
            <p className="md:hidden text-[13px] text-[#C9DBF7] mb-4">
              Tentukan kata sandi akun Anda untuk mulai mengakses sistem.
            </p>
          )}

          {/* HEADER KHUSUS DESKTOP (md+) */}
          <div className="hidden md:block mb-6">
            <h2 className="text-xl lg:text-2xl font-black text-[#00296E] tracking-tight">
              {isInviteOrRecovery ? "Buat Kata Sandi Baru" : "Masuk ke Dashboard"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {isInviteOrRecovery
                ? "Silakan tentukan kata sandi akun Anda untuk mulai mengakses sistem."
                : "Masukkan kredensial akun pengurus resmi Anda di bawah ini."}
            </p>
          </div>

          {/* Notifikasi Alert Error */}
          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs max-md:text-sm flex items-start gap-2.5 animate-in fade-in duration-200">
              <WarningCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {/* Notifikasi Alert Success */}
          {successMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs max-md:text-sm flex items-start gap-2.5 animate-in fade-in duration-200">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{successMessage}</div>
            </div>
          )}

          {/* FORMULIR AKTIVASI PASSWORD (INVITE / RECOVERY) */}
          {isInviteOrRecovery ? (
            <form onSubmit={handleSetPassword} className="space-y-4">
              
              {/* Input Password Baru */}
              <div className="login-rise login-d2">
                <label className={LABEL}>
                  Buat Kata Sandi Baru
                  <span className="text-rose-500 max-md:text-rose-300 ml-1">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className={`${FIELD} pl-10 pr-10 max-md:pr-12`}
                  />
                  <Lock className={FIELD_ICON} />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={EYE_BTN}
                    aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showPassword ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Input Konfirmasi Password */}
              <div className="login-rise login-d3">
                <label className={LABEL}>
                  Ulangi Kata Sandi Baru
                  <span className="text-rose-500 max-md:text-rose-300 ml-1">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className={`${FIELD} pl-10 pr-10 max-md:pr-12`}
                  />
                  <ShieldCheck className={FIELD_ICON} />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className={EYE_BTN}
                    aria-label={showConfirmPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showConfirmPassword ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSettingPassword}
                className={`${SUBMIT_BTN} login-rise login-d4`}
              >
                {isSettingPassword ? (
                  <>
                    <Spinner className="w-4 h-4 animate-spin text-white max-md:text-[#00296E]" />
                    <span>Menyimpan Kata Sandi...</span>
                  </>
                ) : (
                  <>
                    <span>Simpan Kata Sandi &amp; Masuk Dashboard</span>
                    <ArrowRight className="w-4 h-4 text-sky-300 max-md:hidden" />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* FORMULIR LOGIN REGULER */
            <form onSubmit={handleLogin} className="space-y-4">
              
              {/* Input Email */}
              <div className="login-rise login-d2">
                <label className={LABEL}>Email Akun Pengurus</label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pengurus@himasi.web.id"
                    className={`${FIELD} pl-10 pr-3`}
                  />
                  <EnvelopeSimple className={FIELD_ICON} />
                </div>
              </div>

              {/* Input Password */}
              <div className="login-rise login-d3">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 max-md:text-[13px] max-md:font-semibold max-md:text-white">Kata Sandi</label>
                  <button
                    type="button"
                    onClick={() => setIsContactModalOpen(true)}
                    className="text-[11px] font-semibold text-[#0094E0] hover:text-[#00296E] hover:underline cursor-pointer transition-colors max-md:text-[13px] max-md:text-[#8FD3FF] max-md:hover:text-white max-md:underline max-md:underline-offset-4 max-md:py-3 max-md:pl-3 max-md:-my-3"
                  >
                    Lupa sandi?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Kata sandi"
                    className={`${FIELD} pl-10 pr-10 max-md:pr-12`}
                  />
                  <Lock className={FIELD_ICON} />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={EYE_BTN}
                    aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showPassword ? (
                      <EyeSlash className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className={`${SUBMIT_BTN} login-rise login-d4`}
              >
                {isLoading ? (
                  <>
                    <Spinner className="w-4 h-4 animate-spin text-white max-md:text-[#00296E]" />
                    <span>Memproses Autentikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Dashboard</span>
                    <ArrowRight className="w-4 h-4 text-sky-300 max-md:hidden" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Footer Note Pengurus */}
          <div className="login-rise login-d5 mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 max-md:mt-auto max-md:justify-center max-md:border-0 max-md:pt-6 max-md:pb-0 max-md:text-xs max-md:text-[#9FB8E3]">
            <span>© 2025/2026 HIMASI ISB Atma Luhur</span>
            <span className="font-mono max-md:hidden">PORTAL ADMIN</span>
          </div>

          </div>
        </div>

      </div>

      {/* ======================================================== */}
      {/* MODAL POP-UP BANTUAN LUPA SANDI / KONTAK ADMIN           */}
      {/* ======================================================== */}
      {isContactModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 max-md:items-end max-md:p-0 login-scrim"
        >
          <div
            className="fixed inset-0"
            onClick={() => setIsContactModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6 shadow-2xl login-sheet max-md:max-w-none max-md:rounded-b-none max-md:rounded-t-3xl max-md:border-x-0 max-md:border-b-0 max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            
            {/* Header Modal */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-[#0094E0]">
                  <Question className="w-5 h-5 font-bold" />
                </div>
                <div>
                  <h3 id="contact-modal-title" className="text-sm font-bold text-[#00296E]">
                    Bantuan Akses Akun
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Pemulihan Kata Sandi Pengurus
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsContactModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Isi Panduan */}
            <div className="text-xs text-slate-600 leading-relaxed space-y-3 mb-6 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
              <p>
                Untuk menjaga keamanan data internal himpunan, permohonan reset kata sandi pengurus dilakukan melalui verifikasi resmi.
              </p>
              <div className="pt-2 border-t border-slate-200/80 space-y-1.5 font-medium text-[11px] text-slate-700">
                <p>1. Hubungi <strong>Divisi Medkominfo HIMASI</strong> melalui grup internal pengurus.</p>
                <p>2. Atau hubungi email resmi: <a href="mailto:himasi@atmaluhur.ac.id" className="text-[#0094E0] hover:underline font-semibold">himasi@atmaluhur.ac.id</a></p>
              </div>
            </div>

            {/* Tombol Tutup */}
            <button
              type="button"
              onClick={() => setIsContactModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#00296E] hover:bg-[#001f54] text-white font-bold text-xs transition-colors cursor-pointer shadow-sm"
            >
              Mengerti &amp; Tutup
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <LoginContent />
    </Suspense>
  );
}
