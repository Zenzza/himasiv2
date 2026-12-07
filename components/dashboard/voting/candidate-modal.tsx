"use client";

import React, { useRef, useState } from "react";
import { Check, ArrowClockwise, Image as ImageIcon, UploadSimple, Trash } from "@phosphor-icons/react";
import { unggahFotoKandidat } from "@/lib/supabase/foto-kandidat";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import type { VotingKandidat } from "@/lib/types/voting";

interface CandidateModalProps {
  isOpen: boolean;
  sesiId: string;
  candidateToEdit?: VotingKandidat | null;
  onClose: () => void;
  onSave: (candidate: Partial<VotingKandidat> & { sesi_id: string; nama_calon: string; nomor_urut: number }) => Promise<void>;
}

export default function CandidateModal({
  isOpen,
  sesiId,
  candidateToEdit,
  onClose,
  onSave,
}: CandidateModalProps) {
  const [nomorUrut, setNomorUrut] = useState<number>(candidateToEdit ? candidateToEdit.nomor_urut : 1);
  const [namaCalon, setNamaCalon] = useState<string>(candidateToEdit ? candidateToEdit.nama_calon : "");
  const [fotoUrl, setFotoUrl] = useState<string>(candidateToEdit?.foto_url || "");
  const [visi, setVisi] = useState<string>(candidateToEdit?.visi || "");
  const [misi, setMisi] = useState<string>(candidateToEdit?.misi || "");
  const [programKerja, setProgramKerja] = useState<string>(candidateToEdit?.program_kerja || "");
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handlePilihFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // agar berkas yang sama bisa dipilih lagi
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      setFotoUrl(await unggahFotoKandidat(sesiId, file));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaCalon.trim()) {
      setErrorMsg("Nama calon ketua wajib diisi.");
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onSave({
        id: candidateToEdit?.id,
        sesi_id: sesiId,
        nomor_urut: Number(nomorUrut),
        nama_calon: namaCalon.trim(),
        foto_url: fotoUrl.trim() || null,
        visi: visi.trim() || null,
        misi: misi.trim() || null,
        program_kerja: programKerja.trim() || null,
      });
      onClose();
    } catch {
      setErrorMsg("Terjadi kesalahan saat menyimpan data kandidat.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardModal
      open
      onClose={onClose}
      size="xl"
      busy={isSaving || uploading}
      title={candidateToEdit ? "Edit Profil Kandidat" : "Tambah Kandidat Pemilihan"}
      subtitle="Formulir identitas, foto resmi, visi-misi calon ketua himpunan"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none transition cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="voting-candidate-form"
            disabled={isSaving || uploading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white bg-[#00296E] hover:bg-[#001f54] rounded-none shadow-none transition cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <ArrowClockwise className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            {candidateToEdit ? "Simpan Perubahan" : "Tambahkan Kandidat"}
          </button>
        </>
      }
    >
        <form id="voting-candidate-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-none bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-900/40 text-xs text-rose-600 dark:text-rose-400 font-mono">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                No. Urut
              </label>
              <input
                type="number"
                min={1}
                max={99}
                value={nomorUrut}
                onChange={(e) => setNomorUrut(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] font-mono text-center font-bold text-slate-900 dark:text-white"
                required
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Nama Lengkap Calon Ketua / Opsi
              </label>
              <input
                type="text"
                placeholder="misal: Rayhan Maulana Pratama / Kotak Kosong"
                value={namaCalon}
                onChange={(e) => setNamaCalon(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Foto Resmi (Opsional)
            </label>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-20 h-20 shrink-0 bg-slate-100 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 flex items-center justify-center overflow-hidden">
                {fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotoUrl} alt="Pratinjau foto kandidat" className="w-full h-full object-cover object-top" />
                ) : (
                  <ImageIcon className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="space-y-1.5">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePilihFoto}
                  className="sr-only"
                  aria-label="Pilih berkas foto kandidat"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading || isSaving}
                    className="inline-flex items-center gap-1.5 max-lg:min-h-10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#00296E] dark:text-[#38BDF8] border border-[#00296E]/30 dark:border-white/20 hover:bg-slate-100 dark:hover:bg-white/5 rounded-none transition cursor-pointer disabled:opacity-50"
                  >
                    {uploading ? <ArrowClockwise className="w-3.5 h-3.5 animate-spin" /> : <UploadSimple className="w-3.5 h-3.5" />}
                    {uploading ? "Mengunggah..." : fotoUrl ? "Ganti Foto" : "Unggah Foto"}
                  </button>
                  {fotoUrl && !uploading && (
                    <button
                      type="button"
                      onClick={() => setFotoUrl("")}
                      disabled={isSaving}
                      className="inline-flex items-center gap-1.5 max-lg:min-h-10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400 border border-rose-300 dark:border-rose-900/40 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-none transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">JPG, PNG, atau WEBP, maksimal 5 MB. Foto dikecilkan otomatis.</p>
              </div>
            </div>
            <label className="block text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
              atau tempel URL foto
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="url"
                  placeholder="https://..."
                  value={fotoUrl}
                  onChange={(e) => setFotoUrl(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
                />
                <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Visi Kandidat
            </label>
            <textarea
              rows={2}
              placeholder="Visi kepemimpinan calon ketua himpunan..."
              value={visi}
              onChange={(e) => setVisi(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Misi Kandidat (Butir per butir)
            </label>
            <textarea
              rows={3}
              placeholder="1. Mengembangkan ekosistem riset...&#10;2. Memperluas relasi..."
              value={misi}
              onChange={(e) => setMisi(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Program Kerja Unggulan (Proker)
            </label>
            <textarea
              rows={2}
              placeholder="• SI-Techfest Hackathon&#10;• HIMASI Data Lab"
              value={programKerja}
              onChange={(e) => setProgramKerja(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] text-slate-900 dark:text-white"
            />
          </div>
        </form>
    </DashboardModal>
  );
}
