"use client";

import React, { useState } from "react";
import { Check, PenNib } from "@phosphor-icons/react";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import type { SignatoryConfig } from "@/lib/types/voting";

interface BeritaAcaraSignatoryModalProps {
  isOpen: boolean;
  currentSignatories: SignatoryConfig;
  onClose: () => void;
  onSave: (config: SignatoryConfig) => void;
}

export default function BeritaAcaraSignatoryModal({
  isOpen,
  currentSignatories,
  onClose,
  onSave,
}: BeritaAcaraSignatoryModalProps) {
  const [signatories, setSignatories] = useState<SignatoryConfig>({ ...currentSignatories });

  if (!isOpen) return null;

  const handleChange = (key: keyof SignatoryConfig, value: string) => {
    setSignatories((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(signatories);
    onClose();
  };

  return (
    <DashboardModal
      open
      onClose={onClose}
      size="lg"
      icon={<PenNib className="w-5 h-5 text-[#00296E] dark:text-[#38BDF8]" />}
      title="Konfigurasi Penandatangan Berita Acara"
      subtitle="Atur nama & NIM panitia KPU dan saksi resmi yang tercetak di lembar Berita Acara"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none transition cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="voting-signatory-form"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white bg-[#00296E] hover:bg-[#001f54] rounded-none shadow-none transition cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Simpan Konfigurasi
          </button>
        </>
      }
    >
        <form id="voting-signatory-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Ketua KPU */}
          <div className="p-4 rounded-none bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#00296E] dark:text-[#38BDF8] block">
              1. Ketua Panitia Pemilihan / KPU
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nama Lengkap"
                value={signatories.nama_ketua_kpu}
                onChange={(e) => handleChange("nama_ketua_kpu", e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
                required
              />
              <input
                type="text"
                placeholder="NIM"
                value={signatories.nim_ketua_kpu}
                onChange={(e) => handleChange("nim_ketua_kpu", e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white font-mono"
                required
              />
            </div>
          </div>

          {/* Saksi Paslon 1 */}
          <div className="p-4 rounded-none bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              2. Saksi Kandidat 01
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nama Saksi 1"
                value={signatories.nama_saksi_1}
                onChange={(e) => handleChange("nama_saksi_1", e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
                required
              />
              <input
                type="text"
                placeholder="NIM Saksi 1"
                value={signatories.nim_saksi_1}
                onChange={(e) => handleChange("nim_saksi_1", e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white font-mono"
                required
              />
            </div>
          </div>

          {/* Saksi Kotak Kosong / Alternatif */}
          <div className="p-4 rounded-none bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              3. Saksi Kotak Kosong / Saksi Independen
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nama Saksi 2"
                value={signatories.nama_saksi_2}
                onChange={(e) => handleChange("nama_saksi_2", e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
                required
              />
              <input
                type="text"
                placeholder="NIM Saksi 2"
                value={signatories.nim_saksi_2}
                onChange={(e) => handleChange("nim_saksi_2", e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white font-mono"
                required
              />
            </div>
          </div>

          {/* Ketua Umum HIMASI */}
          <div className="p-4 rounded-none bg-slate-50 dark:bg-white/5 border border-[#00296E]/15 dark:border-white/10 space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              4. Mengetahui: Ketua Umum HIMASI
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nama Ketua Umum"
                value={signatories.nama_ketua_umum}
                onChange={(e) => handleChange("nama_ketua_umum", e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
                required
              />
              <input
                type="text"
                placeholder="NIM"
                value={signatories.nim_ketua_umum}
                onChange={(e) => handleChange("nim_ketua_umum", e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-[#001740] border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white font-mono"
                required
              />
            </div>
          </div>
        </form>
    </DashboardModal>
  );
}
