"use client";

import Link from "next/link";
import { LockKey, SignOut } from "@phosphor-icons/react";

interface AkunTanpaRoleProps {
  email?: string;
  onLogout: () => void;
}

// Satu-satunya tampilan untuk role misterius: tanpa sidebar dan tanpa data dashboard
export default function AkunTanpaRole({ email, onLogout }: AkunTanpaRoleProps) {
  return (
    <main className="min-h-screen bg-white dark:bg-[#001740] flex items-center justify-center p-4 font-poppins">
      <section className="w-full max-w-md border border-[#00296E]/20 dark:border-white/10 bg-white dark:bg-[#001438]">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-[#00296E]/15 dark:border-white/10 bg-[#FAFBFC] dark:bg-[#001233]">
          <LockKey className="w-4 h-4 text-[#00296E] dark:text-[#38BDF8]" aria-hidden="true" />
          <span className="text-[11px] font-bold text-[#00296E] dark:text-slate-200 uppercase tracking-wider">Dashboard HIMASI</span>
        </div>
        <div className="p-5 space-y-3">
          <h1 className="text-lg font-extrabold text-[#00296E] dark:text-white">Akun Anda belum memiliki role</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">Segera hubungi Admin untuk mendapatkan role.</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Mendaftar anggota baru?{" "}
            <Link href="/oprec/saya" className="inline-flex min-h-11 items-center font-bold text-[#0077B6] dark:text-[#38BDF8] underline underline-offset-4">
              Buka Pendaftaran Saya
            </Link>
          </p>
          {email && <p className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all">{email}</p>}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border border-[#00296E]/25 dark:border-white/15 text-[#00296E] dark:text-[#38BDF8] hover:bg-[#00296E]/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <SignOut className="w-3.5 h-3.5" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </section>
    </main>
  );
}
