"use client";

import { useEffect, useMemo, useState } from "react";
import { UserCircle, X } from "@phosphor-icons/react";
import { simpanProfilSaya, type HasilProfilSaya } from "@/lib/supabase/profil-saya";
import { validasiProfilSaya } from "@/lib/utils/profil-saya";

interface EditProfilModalProps {
  userId: string;
  namaAwal: string;
  fotoAwal?: string;
  onClose: () => void;
  onSaved: (hasil: HasilProfilSaya) => void;
}

export default function EditProfilModal({ userId, namaAwal, fotoAwal, onClose, onSaved }: EditProfilModalProps) {
  const [nama, setNama] = useState(namaAwal);
  const [foto, setFoto] = useState<File | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !menyimpan && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menyimpan, onClose]);

  const urlFotoBaru = useMemo(() => (foto ? URL.createObjectURL(foto) : null), [foto]);
  // URL pratinjau dilepas saat foto diganti atau modal ditutup
  useEffect(() => () => {
    if (urlFotoBaru) URL.revokeObjectURL(urlFotoBaru);
  }, [urlFotoBaru]);
  const pratinjau = urlFotoBaru ?? fotoAwal;

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    const pesan = validasiProfilSaya({ nama, foto });
    if (pesan) return setGalat(pesan);
    setGalat(null);
    setMenyimpan(true);
    try {
      onSaved(await simpanProfilSaya(userId, nama, foto));
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menyimpan profil.");
      setMenyimpan(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2 text-sm border border-[#00296E]/20 dark:border-white/15 bg-white dark:bg-[#001233] text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={() => !menyimpan && onClose()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="judul-edit-profil"
        onSubmit={simpan}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white dark:bg-[#001438] border border-[#00296E]/20 dark:border-white/10 text-slate-900 dark:text-white animate-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#00296E]/15 dark:border-white/10">
          <h2 id="judul-edit-profil" className="text-xs font-bold uppercase tracking-wider text-[#00296E] dark:text-white">
            Edit profil
          </h2>
          <button type="button" onClick={onClose} disabled={menyimpan} aria-label="Tutup" className="p-1 text-slate-500 hover:text-[#00296E] dark:hover:text-white cursor-pointer disabled:opacity-50">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-4">
            {pratinjau ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pratinjau} alt="Pratinjau foto profil" className="w-16 h-16 object-cover border border-[#00296E]/15 dark:border-white/10 shrink-0" />
            ) : (
              <UserCircle className="w-16 h-16 text-[#00296E]/40 dark:text-white/30 shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0 space-y-1">
              <label htmlFor="foto-profil" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Foto
              </label>
              <input
                id="foto-profil"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={menyimpan}
                onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-2 file:px-2.5 file:py-1 file:border file:border-[#00296E]/25 file:bg-transparent file:text-xs file:font-bold file:text-[#00296E] dark:file:text-[#38BDF8] file:cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">JPG, PNG, atau WEBP, maksimal 5 MB.</p>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="nama-profil" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Nama
            </label>
            <input id="nama-profil" type="text" value={nama} maxLength={100} disabled={menyimpan} onChange={(e) => setNama(e.target.value)} className={inputClass} required />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">NIM, jabatan, dan divisi hanya bisa diubah admin.</p>
          </div>

          {galat && (
            <p role="alert" className="text-xs text-red-700 dark:text-red-400">
              {galat}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t border-[#00296E]/15 dark:border-white/10 bg-[#FAFBFC] dark:bg-[#001233]">
          <button type="button" onClick={onClose} disabled={menyimpan} className="px-3 py-2 text-xs font-bold border border-[#00296E]/25 dark:border-white/15 text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50">
            Batal
          </button>
          <button type="submit" disabled={menyimpan} className="px-3 py-2 text-xs font-bold bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] cursor-pointer disabled:opacity-60">
            {menyimpan ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </form>
    </div>
  );
}
