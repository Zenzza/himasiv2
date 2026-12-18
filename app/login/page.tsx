"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { sanitizeRedirectUrl } from "@/lib/constants/error-configs";
import {
  ArrowLeft,
  Eye,
  EyeSlash,
  Spinner,
  WarningCircle,
  CheckCircle,
  ArrowRight,
  X,
  Question,
  Info,
} from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase/client";

// Gaya bersama HP & desktop: field garis bawah, kartu terang di atas latar navy.
// `lg:` = layar terbelah (form kiri, kolase kanan); tanpa prefiks = HP/tablet.
const FIELD =
  "w-full h-12 rounded-none border-0 border-b border-[#7C8BA1] bg-transparent pl-0 text-base lg:text-[15px] text-slate-900 placeholder:text-sm placeholder:text-slate-500 focus:outline-none focus:border-b-2 focus:border-[#00296E] transition-colors";
const LABEL = "block text-xs text-slate-500";
const EYE_BTN =
  "absolute -right-2 top-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0094E0]";
const SUBMIT_BTN =
  "w-full h-12 rounded-[10px] bg-[#00296E] hover:bg-[#001f54] text-white font-semibold text-[15px] transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#0094E0] lg:w-auto lg:self-start lg:inline-flex lg:px-7 lg:h-11 lg:rounded-lg";
const PILL =
  "inline-flex items-center gap-1.5 min-h-11 lg:min-h-0 lg:h-9 px-3.5 rounded-[10px] lg:rounded-lg border border-slate-300 text-[13px] lg:text-xs font-medium text-slate-700 hover:border-[#00296E] hover:text-[#00296E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0094E0]";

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
    <div className="min-h-dvh bg-[#001A47] p-2.5 sm:p-6 lg:p-8 flex items-center justify-center text-slate-800 font-poppins relative overflow-x-hidden">

      {/* Kartu: HP/tablet satu kolom; lg+ layar terbelah (form kiri, kolase kanan) */}
      <div className="w-full max-w-md lg:max-w-[68rem] min-h-[calc(100dvh-1.25rem)] sm:min-h-0 lg:min-h-[clamp(34rem,72dvh,40rem)] bg-[#F6F7F9] rounded-3xl overflow-hidden grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] relative z-10">

        {/* KOLOM FORM */}
        <div className="flex flex-col px-5 pt-3.5 pb-5 lg:px-12 lg:py-7">

          {/* Bilah atas: logo kecil + tombol kecil beroutline */}
          <div className="login-rise login-d1 flex items-center justify-between">
            <img src="/logo-himasi.png" alt="Logo HIMASI ISB Atma Luhur" className="w-9 h-9 lg:w-10 lg:h-10 object-contain" />
            <div className="flex items-center gap-2">
              <Link href="/" className={PILL}>
                <ArrowLeft className="w-3.5 h-3.5" />
                Beranda
              </Link>
              <button type="button" onClick={() => setIsContactModalOpen(true)} className={PILL}>
                Bantuan
              </button>
            </div>
          </div>

          {/* Cover foto kegiatan (HP/tablet saja; desktop memakai kolase di kanan) */}
          <div className="lg:hidden mt-3 h-[clamp(7rem,22dvh,11rem)] rounded-2xl overflow-hidden bg-[#00296E]">
            <div
              role="img"
              aria-label="Pengurus HIMASI Kabinet REKSABUDAYA berdiri bersama di depan bangunan kampus"
              className="login-photo h-full w-full bg-[url('/login-banner-strip.jpg')] bg-cover bg-center"
            />
          </div>

          <div className="lg:my-auto lg:w-full lg:max-w-[28rem] lg:py-6">

            <p className="mt-5 mb-2 lg:mt-0 lg:mb-4 text-xs text-slate-500">
              Portal Pengurus <span className="mx-1.5 text-slate-300">/</span> {isInviteOrRecovery ? "Aktivasi akun" : "Masuk"}
            </p>
            <h1 className="text-[32px] lg:text-4xl font-normal leading-[1.1] tracking-tight text-[#0B1B3A]">
              {isInviteOrRecovery ? "Buat Kata Sandi Baru" : "Masuk ke Dashboard"}
            </h1>
            <p className="mt-3 mb-6 lg:mt-4 text-sm lg:text-base leading-relaxed text-slate-600">
              {isInviteOrRecovery
                ? "Silakan tentukan kata sandi akun Anda untuk mulai mengakses sistem."
                : "Masukkan kredensial akun pengurus resmi Anda di bawah ini."}
            </p>

            {/* Notifikasi Alert Error */}
            {errorMessage && (
              <div role="alert" className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5">
                <WarningCircle className="w-4 h-4 text-rose-600 shrink-0 mt-1" />
                <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
              </div>
            )}

            {/* Notifikasi Alert Success */}
            {successMessage && (
              <div role="status" className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <div className="flex-1 font-medium leading-relaxed">{successMessage}</div>
              </div>
            )}

            {/* FORMULIR AKTIVASI PASSWORD (INVITE / RECOVERY) */}
            {isInviteOrRecovery ? (
              <form onSubmit={handleSetPassword} className="space-y-5 lg:space-y-6">

                {/* Input Password Baru */}
                <div className="login-rise login-d2">
                  <label htmlFor="new-password" className={LABEL}>
                    Buat Kata Sandi Baru
                    <span className="text-rose-600 ml-1">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className={`${FIELD} pr-12`}
                    />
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
                  <label htmlFor="confirm-password" className={LABEL}>
                    Ulangi Kata Sandi Baru
                    <span className="text-rose-600 ml-1">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi"
                      className={`${FIELD} pr-12`}
                    />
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
                      <Spinner className="w-4 h-4 animate-spin text-white" />
                      <span>Menyimpan Kata Sandi...</span>
                    </>
                  ) : (
                    <>
                      <span>Simpan Kata Sandi &amp; Masuk Dashboard</span>
                      <ArrowRight className="w-4 h-4 text-sky-300" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* FORMULIR LOGIN REGULER */
              <form onSubmit={handleLogin} className="space-y-5 lg:space-y-6">

                {/* Input Email */}
                <div className="login-rise login-d2">
                  <label htmlFor="email" className={LABEL}>Email Akun Pengurus</label>
                  <input
                    id="email"
                    type="email"
                    name="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pengurus@himasi.web.id"
                    className={FIELD}
                  />
                </div>

                {/* Input Password */}
                <div className="login-rise login-d3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className={LABEL}>Kata Sandi</label>
                    <button
                      type="button"
                      onClick={() => setIsContactModalOpen(true)}
                      className="text-[13px] font-semibold text-[#0077B6] underline underline-offset-4 hover:text-[#00296E] cursor-pointer transition-colors py-3 pl-3 -my-3 focus-visible:outline-2 focus-visible:outline-[#0094E0] rounded-lg"
                    >
                      Lupa sandi?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Kata sandi"
                      className={`${FIELD} pr-12`}
                    />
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

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`${SUBMIT_BTN} login-rise login-d4`}
                >
                  {isLoading ? (
                    <>
                      <Spinner className="w-4 h-4 animate-spin text-white" />
                      <span>Memproses Autentikasi...</span>
                    </>
                  ) : (
                    <>
                      <span>Masuk ke Dashboard</span>
                      <ArrowRight className="w-4 h-4 text-sky-300" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Catatan kecil di bawah tombol */}
            <p className="flex items-start gap-2 mt-4 lg:mt-5 text-xs leading-relaxed text-slate-500">
              <Info className="w-4 h-4 shrink-0" />
              <span>Akun hanya untuk pengurus resmi HIMASI. Butuh bantuan? Hubungi Divisi Medkominfo.</span>
            </p>

          </div>

          {/* Footer Note Pengurus */}
          <p className="login-rise login-d5 mt-auto pt-6 lg:mt-0 lg:pt-0 text-xs text-slate-500">
            © 2025/2026 HIMASI ISB Atma Luhur
          </p>

        </div>

        {/* KOLASE KEGIATAN (lg+): satu foto besar bersudut membulat, setinggi kartu */}
        <aside className="hidden lg:block p-3 pl-0">
          {/* background-image CSS: foto tidak diunduh di HP (elemen display:none) */}
          <div className="relative h-full min-h-[32rem] rounded-[20px] overflow-hidden bg-[#00296E]">
            <div
              role="img"
              aria-label="Kolase kegiatan HIMASI: debat pemilihan ketua, foto bersama pengurus, bakti sosial, dan pengabdian masyarakat"
              className="login-photo absolute inset-0 bg-[url('/login-cover.webp')] bg-cover bg-center"
            />
          </div>
        </aside>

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
