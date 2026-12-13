"use client";

import { useState } from "react";
import { ArrowClockwise, Check, CheckCircle, FileText, UploadSimple, WarningCircle } from "@phosphor-icons/react";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import { imporSertifikat } from "@/lib/supabase/sertifikat";
import { formatTanggalTerbit, parseImporSertifikat } from "@/lib/utils/cek-sertifikat";

interface SertifikatImporModalProps {
  open: boolean;
  onClose: () => void;
  onSelesai: (hasil: { tersimpan: number; dilewati: number }) => void;
}

const GARIS_KOLOM = "p-2 border-r border-[#00296E]/10 dark:border-white/5";

export default function SertifikatImporModal({ open, onClose, onSelesai }: SertifikatImporModalProps) {
  const [teks, setTeks] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [ringkasan, setRingkasan] = useState<string | null>(null);

  const { valid, salah } = parseImporSertifikat(teks);

  const ubahTeks = (isi: string) => {
    setTeks(isi);
    setRingkasan(null);
    setGalat(null);
  };

  const tutup = () => {
    ubahTeks("");
    onClose();
  };

  const unggahBerkas = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0];
    // dikosongkan supaya berkas yang sama bisa dipilih lagi setelah diperbaiki
    e.target.value = "";
    if (berkas) ubahTeks(await berkas.text());
  };

  const simpan = async () => {
    setMenyimpan(true);
    setGalat(null);
    try {
      const hasil = await imporSertifikat(valid);
      const tertinggal = salah.length ? ` ${salah.length} baris salah belum tersimpan.` : "";
      setRingkasan(
        `${hasil.tersimpan} data berhasil ditambahkan, ${hasil.dilewati} duplikat dilewati.${tertinggal}`
      );
      // baris salah disimpan di kotak supaya tidak hilang
      setTeks(salah.map((s) => s.isi).join("\n"));
      onSelesai(hasil);
    } catch (err) {
      // teks tempelan sengaja dipertahankan supaya bisa dicoba lagi
      setGalat((err as Error).message);
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <DashboardModal
      open={open}
      onClose={tutup}
      title="Import Batch Data Sertifikat"
      subtitle="Mendukung paste teks CSV/Excel atau upload file .csv"
      icon={<UploadSimple className="w-5 h-5 shrink-0 text-[#00296E] dark:text-[#38BDF8]" />}
      size="3xl"
      busy={menyimpan}
      footer={
        ringkasan ? undefined : (
          <>
            <button
              type="button"
              onClick={tutup}
              disabled={menyimpan}
              className="px-4 py-2 max-lg:min-h-10 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 border border-[#00296E]/20 dark:border-white/20 cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={simpan}
              disabled={menyimpan || valid.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 max-lg:min-h-10 text-xs font-semibold uppercase tracking-wider text-white bg-[#00296E] hover:bg-[#001f54] cursor-pointer disabled:opacity-50"
            >
              {menyimpan ? <ArrowClockwise className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Import {valid.length} Data Valid
            </button>
          </>
        )
      }
    >
      {ringkasan ? (
        <div role="status" className="p-5 bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
          <CheckCircle className="w-8 h-8 mx-auto text-emerald-600 dark:text-emerald-400" />
          <h4 className="font-bold text-slate-900 dark:text-white text-sm uppercase tracking-wider">
            Proses Import Batch Selesai
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400">{ringkasan}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Gambar diunggah per sertifikat lewat tombol ubah.</p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {teks && (
              <button
                type="button"
                onClick={() => setRingkasan(null)}
                className="px-4 py-2 max-lg:min-h-10 text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300 border border-rose-500/40 cursor-pointer"
              >
                Perbaiki baris salah
              </button>
            )}
            <button
              type="button"
              onClick={tutup}
              className="px-4 py-2 max-lg:min-h-10 text-xs font-semibold uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
            >
              Tutup Jendela
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-3.5 bg-blue-50/60 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/15 text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <span className="font-bold text-[#00296E] dark:text-[#38BDF8] block uppercase tracking-wider">
              Format Header / Kolom yang Diterima:
            </span>
            <code className="bg-white dark:bg-[#001740] px-2 py-0.5 border border-[#00296E]/15 dark:border-white/10 font-mono text-[11px] block text-[#00296E] dark:text-[#38BDF8]">
              nomor,nama,prestasi,keterangan,tanggal
            </code>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tanggal mendukung format <strong>DD/MM/YYYY</strong>, <strong>DD-MM-YYYY</strong>, maupun ISO{" "}
              <strong>YYYY-MM-DD</strong>. Pemisah koma, titik koma (;), atau tab dari Excel otomatis terbaca. Bila
              pemisahnya koma, apit isian yang mengandung koma dengan tanda kutip, mis. &quot;Budi, S.Kom&quot;.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label htmlFor="impor-teks" className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Paste Teks CSV / Salinan Spreadsheet:
              </label>
              <label className="inline-flex items-center gap-1 max-lg:min-h-10 text-[11px] font-semibold text-[#00296E] dark:text-[#38BDF8] hover:underline cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-[#0094E0]">
                <FileText className="w-3.5 h-3.5" />
                <span>Upload File CSV</span>
                <input type="file" accept=".csv,.txt" className="sr-only" onChange={unggahBerkas} />
              </label>
            </div>
            <textarea
              id="impor-teks"
              rows={5}
              value={teks}
              onChange={(e) => ubahTeks(e.target.value)}
              placeholder={'001/SERT/2026,"Ahmad Pratama, S.Kom",Juara 1,,13/12/2026\n002/SERT/2026,Siti Nurhaliza,Peserta,,2026-12-13'}
              spellCheck={false}
              wrap="off"
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] font-mono text-slate-900 dark:text-white"
            />
          </div>

          {galat && (
            <p role="alert" className="p-3 border text-xs bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <WarningCircle className="w-4 h-4 shrink-0" />
              {galat}
            </p>
          )}

          {(valid.length > 0 || salah.length > 0) && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Pratinjau Hasil Parsing ({valid.length + salah.length} Baris Terdeteksi):
                </span>
                <div className="flex items-center gap-3 font-semibold">
                  <span className="text-emerald-600 dark:text-emerald-400">{valid.length} Valid</span>
                  {salah.length > 0 && <span className="text-rose-600 dark:text-rose-400">{salah.length} Tidak Valid</span>}
                </div>
              </div>

              <div className="max-h-52 overflow-auto border border-[#00296E]/15 dark:border-white/10">
                <table className="w-full min-w-[36rem] text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-[#001740] text-[10px] text-slate-600 dark:text-slate-400 uppercase tracking-wider sticky top-0 border-b border-[#00296E]/15 dark:border-white/10">
                    <tr>
                      <th className={GARIS_KOLOM}>Nomor</th>
                      <th className={GARIS_KOLOM}>Nama</th>
                      <th className={GARIS_KOLOM}>Prestasi</th>
                      <th className={GARIS_KOLOM}>Keterangan</th>
                      <th className={GARIS_KOLOM}>Tanggal</th>
                      <th className="p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/10 text-slate-900 dark:text-white">
                    {salah.map((s) => (
                      <tr key={`salah-${s.baris}`} className="bg-rose-50/40 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400">
                        <td colSpan={5} className="p-2 font-mono break-all border-r border-rose-500/20">
                          Baris {s.baris}: {s.isi}
                        </td>
                        <td className="p-2 text-[10px]">{s.alasan}</td>
                      </tr>
                    ))}
                    {valid.slice(0, 10).map((b) => (
                      <tr key={b.nomor}>
                        <td className={`${GARIS_KOLOM} font-bold text-[#00296E] dark:text-[#38BDF8]`}>{b.nomor}</td>
                        <td className={GARIS_KOLOM}>{b.nama}</td>
                        <td className={GARIS_KOLOM}>{b.prestasi}</td>
                        <td className={GARIS_KOLOM}>{b.keterangan}</td>
                        <td className={`${GARIS_KOLOM} whitespace-nowrap`}>{formatTanggalTerbit(b.tanggal_terbit)}</td>
                        <td className="p-2 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          Siap Import
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {valid.length > 10 && (
                <p className="text-[10px] text-slate-400 text-center">... dan {valid.length - 10} data valid lainnya.</p>
              )}
            </div>
          )}
        </div>
      )}
    </DashboardModal>
  );
}
