"use client";

import React, { useState } from "react";
import { Check, ArrowClockwise, UserPlus, CalendarBlank } from "@phosphor-icons/react";

import DashboardModal from "@/components/dashboard/ui/dashboard-modal";

interface DPTAddModalProps {
  isOpen: boolean;
  sesiId: string;
  onClose: () => void;
  onAdd: (voter: {
    sesi_id: string;
    nim: string;
    nama_lengkap: string;
    tanggal_lahir: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

export default function DPTAddModal({ isOpen, sesiId, onClose, onAdd }: DPTAddModalProps) {
  const [nim, setNim] = useState("");
  const [namaLengkap, setNamaLengkap] = useState("");
  const [tanggalLahir, setTanggalLahir] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nim.trim() || !namaLengkap.trim() || !tanggalLahir.trim()) {
      setErrorMsg("Semua kolom (NIM, Nama, Tanggal Lahir) wajib diisi.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await onAdd({
        sesi_id: sesiId,
        nim: nim.trim(),
        nama_lengkap: namaLengkap.trim(),
        tanggal_lahir: tanggalLahir.trim(),
      });

      if (res.success) {
        setNim("");
        setNamaLengkap("");
        setTanggalLahir("");
        onClose();
      } else {
        setErrorMsg(res.error || "Gagal menambahkan pemilih.");
      }
    } catch {
      setErrorMsg("Terjadi kesalahan sistem saat menambahkan pemilih.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardModal
      open
      onClose={onClose}
      size="md"
      busy={isSubmitting}
      icon={<UserPlus className="w-5 h-5 text-[#00296E] dark:text-[#38BDF8]" />}
      title="Tambah Pemilih DPT"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none transition cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="voting-dpt-add-form"
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white bg-[#00296E] hover:bg-[#001f54] rounded-none shadow-none transition cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <ArrowClockwise className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            Simpan Pemilih
          </button>
        </>
      }
    >
        <form id="voting-dpt-add-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-none bg-rose-50 dark:bg-rose-950/30 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 font-mono">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Nomor Induk Mahasiswa (NIM)
            </label>
            <input
              type="text"
              placeholder="misal: 2211500045"
              value={nim}
              onChange={(e) => setNim(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Nama Lengkap Mahasiswa
            </label>
            <input
              type="text"
              placeholder="misal: Muhammad Rizky"
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Tanggal Lahir (Faktor Autentikasi 2FA)
            </label>
            <div className="relative">
              <input
                type="date"
                value={tanggalLahir}
                onChange={(e) => setTanggalLahir(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white font-mono"
                required
              />
              <CalendarBlank className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block font-mono">
              Format YYYY-MM-DD. Digunakan mahasiswa untuk verifikasi saat login di bilik suara.
            </span>
          </div>
        </form>
    </DashboardModal>
  );
}
