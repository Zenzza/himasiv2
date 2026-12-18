"use client";

import { useState } from "react";
import { ArrowClockwise, Buildings, Check } from "@phosphor-icons/react";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import type { Kabinet } from "@/lib/types/kabinet";

interface Props {
  open: boolean;
  onClose: () => void;
  kabinet: Kabinet[];
  onTampilkanPublik: (id: string) => Promise<void>;
  onTutup: (id: string, tutup: boolean) => Promise<void>;
}

type Konfirmasi = { jenis: "publik" | "tutup" | "buka"; kabinet: Kabinet };

const TOMBOL =
  "max-lg:min-h-10 px-3 py-2 rounded-none border border-[#00296E]/25 dark:border-white/20 bg-white dark:bg-[#001740] text-[#00296E] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const LENCANA = "inline-flex items-center px-2 py-0.5 border text-[10px] font-mono font-bold uppercase tracking-wider";

export default function KelolaKabinetModal({ open, onClose, kabinet, onTampilkanPublik, onTutup }: Props) {
  const [konfirmasi, setKonfirmasi] = useState<Konfirmasi | null>(null);
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");

  const tutup = () => {
    setKonfirmasi(null);
    setGalat("");
    onClose();
  };

  const lanjut = async () => {
    if (!konfirmasi) return;
    setMemproses(true);
    setGalat("");
    try {
      if (konfirmasi.jenis === "publik") await onTampilkanPublik(konfirmasi.kabinet.id);
      else await onTutup(konfirmasi.kabinet.id, konfirmasi.jenis === "tutup");
      setKonfirmasi(null);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Perubahan gagal.");
    } finally {
      setMemproses(false);
    }
  };

  const lama = kabinet.find((k) => k.tampil_publik);

  return (
    <DashboardModal
      open={open}
      onClose={tutup}
      busy={memproses}
      size="lg"
      icon={<Buildings className="w-5 h-5 text-[#00296E] dark:text-[#38BDF8]" />}
      title="Kelola Kabinet"
      subtitle="Atur kabinet yang tampil di publik dan kabinet yang sudah ditutup"
    >
      <div className="space-y-3">
        {kabinet.map((k) => (
          <div key={k.id} className="border border-[#00296E]/15 dark:border-white/10 p-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-sm text-[#00296E] dark:text-white">{k.nama}</strong>
                {k.label_periode && <span className="text-xs text-slate-500 dark:text-slate-400">{k.label_periode}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {k.tampil_publik && <span className={`${LENCANA} border-emerald-500/40 text-emerald-700 dark:text-emerald-400`}>Tampil di publik</span>}
                {k.ditutup_pada && <span className={`${LENCANA} border-amber-500/40 text-amber-700 dark:text-amber-400`}>Ditutup</span>}
                {!k.tampil_publik && !k.ditutup_pada && <span className={`${LENCANA} border-slate-300 dark:border-white/20 text-slate-500 dark:text-slate-400`}>Berjalan</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 max-lg:[&>button]:flex-1">
              <button type="button" disabled={k.tampil_publik || memproses} onClick={() => setKonfirmasi({ jenis: "publik", kabinet: k })} className={TOMBOL}>
                Tampilkan di publik
              </button>
              <button type="button" disabled={memproses} onClick={() => setKonfirmasi({ jenis: k.ditutup_pada ? "buka" : "tutup", kabinet: k })} className={TOMBOL}>
                {k.ditutup_pada ? "Buka kembali" : "Tutup kabinet"}
              </button>
            </div>
          </div>
        ))}

        {konfirmasi && (
          <div className="border border-amber-500/40 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 space-y-3 text-xs text-slate-700 dark:text-slate-200">
            {konfirmasi.jenis === "publik" && (
              <p>
                Halaman publik akan menampilkan anggota aktif <strong>{konfirmasi.kabinet.nama}</strong>
                {lama && lama.id !== konfirmasi.kabinet.id ? <>, dan {lama.nama} tidak lagi tampil</> : null}. Perubahan langsung terlihat oleh pengunjung.
              </p>
            )}
            {konfirmasi.jenis === "tutup" && (
              <p>
                <strong>{konfirmasi.kabinet.nama}</strong> tidak akan menerima perubahan anggota (tambah, ubah, keluarkan, impor). Data tetap tersimpan dan kabinet bisa dibuka kembali.
              </p>
            )}
            {konfirmasi.jenis === "buka" && (
              <p>
                <strong>{konfirmasi.kabinet.nama}</strong> akan kembali menerima perubahan anggota.
              </p>
            )}
            <div className="flex gap-2 max-lg:[&>button]:flex-1">
              <button type="button" disabled={memproses} onClick={() => { setKonfirmasi(null); setGalat(""); }} className={TOMBOL}>
                Batal
              </button>
              <button
                type="button"
                disabled={memproses}
                onClick={lanjut}
                className="max-lg:min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-none bg-[#00296E] hover:bg-[#001f54] text-white text-[11px] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {memproses ? <ArrowClockwise className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Ya, lanjutkan
              </button>
            </div>
          </div>
        )}

        {galat && (
          <div role="alert" className="p-3 text-xs border border-rose-500/30 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300">
            {galat}
          </div>
        )}
      </div>
    </DashboardModal>
  );
}
