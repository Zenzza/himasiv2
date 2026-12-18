"use client";

import React, { useMemo, useState } from "react";
import { Check, ArrowClockwise, UploadSimple, FileText, CheckCircle } from "@phosphor-icons/react";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import { DAFTAR_DIVISI } from "@/lib/data/pengurus";
import { parseImporPengurus, type BarisPengurusImpor, type KeanggotaanImpor } from "@/lib/utils/impor-pengurus";
import type { HasilImporAnggota } from "@/lib/supabase/kabinet";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** NIM yang sudah anggota kabinet terpilih; baris dengan NIM ini dilewati. */
  anggotaKabinetNim: string[];
  /** Melempar Error bila database menolak; tidak ada anggota yang tersimpan saat itu. */
  onImpor: (baris: BarisPengurusImpor[]) => Promise<HasilImporAnggota>;
}

const KELAS_SELECT =
  "w-full px-3 py-2 text-xs font-semibold rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] cursor-pointer max-lg:min-h-10";
const KELAS_LABEL = "block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1";
const SEL = "p-2 border-r border-[#00296E]/10 dark:border-white/5";

export default function ImporPengurusModal({ isOpen, onClose, anggotaKabinetNim, onImpor }: Props) {
  const [teks, setTeks] = useState("");
  const [divisiBawaan, setDivisiBawaan] = useState("");
  const [keanggotaanBawaan, setKeanggotaanBawaan] = useState<KeanggotaanImpor | "">("");
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");
  const [selesai, setSelesai] = useState<HasilImporAnggota | null>(null);

  const hasil = useMemo(
    () => parseImporPengurus(teks, { divisi: DAFTAR_DIVISI, anggotaKabinetNim, divisiBawaan, keanggotaanBawaan }),
    [teks, anggotaKabinetNim, divisiBawaan, keanggotaanBawaan]
  );

  if (!isOpen) return null;

  const tutup = () => {
    setTeks("");
    setDivisiBawaan("");
    setKeanggotaanBawaan("");
    setGalat("");
    setSelesai(null);
    onClose();
  };

  const bacaBerkas = (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0];
    if (!berkas) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setTeks((ev.target?.result as string) ?? "");
      setGalat("");
    };
    reader.readAsText(berkas);
    e.target.value = "";
  };

  const impor = async () => {
    if (!hasil.valid.length) return;
    setMemproses(true);
    setGalat("");
    try {
      setSelesai(await onImpor(hasil.valid));
      setTeks("");
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Impor gagal.");
    } finally {
      setMemproses(false);
    }
  };

  const totalBaris = hasil.valid.length + hasil.salah.length + hasil.dilewati.length;

  return (
    <DashboardModal
      open
      onClose={tutup}
      size="2xl"
      busy={memproses}
      icon={<UploadSimple className="w-5 h-5 text-[#00296E] dark:text-[#38BDF8]" />}
      title="Impor Banyak Anggota"
      subtitle="Tempel dari Excel/Google Sheets atau unggah berkas .csv"
      footer={
        selesai === null ? (
          <>
            <button
              type="button"
              onClick={tutup}
              disabled={memproses}
              className="max-lg:min-h-10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none transition cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={impor}
              disabled={memproses || hasil.valid.length === 0}
              className="max-lg:min-h-10 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white bg-[#00296E] hover:bg-[#001f54] disabled:opacity-50 rounded-none transition cursor-pointer"
            >
              {memproses ? <ArrowClockwise className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Impor {hasil.valid.length} Anggota
            </button>
          </>
        ) : undefined
      }
    >
      <div className="space-y-4">
        {selesai !== null ? (
          <div className="p-5 bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
            <CheckCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <h4 className="font-bold text-slate-900 dark:text-white text-sm font-mono uppercase tracking-wider">
              {selesai.dibuat + selesai.ditambahkan} anggota berhasil diimpor
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {selesai.dibuat} kartu QR baru diterbitkan, {selesai.ditambahkan} ditambahkan dari kabinet lain (kartu QR dan identitasnya tetap), {selesai.dilewati} dilewati.
            </p>
            <button
              type="button"
              onClick={tutup}
              className="max-lg:min-h-10 mt-2 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-700 rounded-none cursor-pointer"
            >
              Tutup
            </button>
          </div>
        ) : (
          <>
            <div className="p-3.5 bg-blue-50/60 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/15 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
              <span className="font-mono font-bold text-[#00296E] dark:text-[#38BDF8] block uppercase tracking-wider">Kolom yang diterima</span>
              <code className="bg-white dark:bg-[#001740] px-2 py-0.5 border border-[#00296E]/15 dark:border-white/10 font-mono text-[11px] block text-[#00296E] dark:text-[#38BDF8] overflow-x-auto whitespace-nowrap">
                nim,nama,divisi,jabatan,email,keanggotaan
              </code>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Wajib: <strong>nim</strong> dan <strong>nama</strong>. Divisi dan keanggotaan (lama/baru) boleh dikosongkan bila memilih bawaan di bawah.
                Jabatan dan email diisi otomatis bila kosong. NIM yang sudah menjadi anggota kabinet ini dilewati. NIM yang sudah ada di kabinet lain otomatis dijadikan anggota kabinet ini tanpa mengubah kartu QR-nya. Anggota baru tidak tampil di Profil publik dan
                iurannya ditagih mulai Januari. Sebelum menyalin dari Excel, ubah kolom NIM menjadi format Teks.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={KELAS_LABEL} htmlFor="impor-divisi">Divisi bawaan</label>
                <select id="impor-divisi" value={divisiBawaan} onChange={(e) => setDivisiBawaan(e.target.value)} className={KELAS_SELECT}>
                  <option value="">Ikuti kolom divisi</option>
                  {DAFTAR_DIVISI.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={KELAS_LABEL} htmlFor="impor-keanggotaan">Keanggotaan bawaan</label>
                <select
                  id="impor-keanggotaan"
                  value={keanggotaanBawaan}
                  onChange={(e) => setKeanggotaanBawaan(e.target.value as KeanggotaanImpor | "")}
                  className={KELAS_SELECT}
                >
                  <option value="">Ikuti kolom keanggotaan</option>
                  <option value="lama">Anggota lama</option>
                  <option value="baru">Anggota baru</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="impor-teks" className="font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Tempel data
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] font-mono text-[#00296E] dark:text-[#38BDF8] hover:underline cursor-pointer max-lg:min-h-10">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Unggah .csv</span>
                  <input type="file" accept=".csv,.txt" className="hidden" onChange={bacaBerkas} />
                </label>
              </div>
              <textarea
                id="impor-teks"
                rows={5}
                value={teks}
                onChange={(e) => {
                  setTeks(e.target.value);
                  setGalat("");
                }}
                placeholder={"nim,nama,divisi,keanggotaan\n2522500001,Budi Santoso,HUMAS,baru\n2522500002,Siti Aminah,BPH,lama"}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-[#00296E]/20 dark:border-white/20 rounded-none focus:outline-none focus:border-[#00296E] dark:focus:border-[#38BDF8] font-mono text-slate-900 dark:text-white"
              />
            </div>

            {galat && (
              <div role="alert" className="p-3 text-xs border border-rose-500/30 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300">
                Impor dibatalkan, tidak ada anggota yang tersimpan: {galat}
              </div>
            )}

            {totalBaris > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono">
                  <span className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Pratinjau ({totalBaris} baris)</span>
                  <span className="flex items-center gap-3">
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{hasil.valid.length} siap</span>
                    {hasil.dilewati.length > 0 && <span className="text-amber-600 dark:text-amber-400 font-semibold">{hasil.dilewati.length} dilewati</span>}
                    {hasil.salah.length > 0 && <span className="text-rose-600 dark:text-rose-400 font-semibold">{hasil.salah.length} salah</span>}
                  </span>
                </div>

                <div className="max-h-56 overflow-auto border border-[#00296E]/15 dark:border-white/10">
                  <table className="w-full min-w-[34rem] lg:min-w-0 text-left text-xs font-mono border-collapse">
                    <thead className="bg-slate-50 dark:bg-[#001740] text-[10px] text-slate-600 dark:text-slate-400 uppercase tracking-wider sticky top-0 border-b border-[#00296E]/15 dark:border-white/10">
                      <tr>
                        <th className="max-lg:sticky max-lg:left-0 max-lg:z-10 max-lg:bg-slate-50 max-lg:dark:bg-[#001740] p-2 border-r border-[#00296E]/15 dark:border-white/10">NIM</th>
                        <th className="p-2 border-r border-[#00296E]/15 dark:border-white/10">Nama</th>
                        <th className="p-2 border-r border-[#00296E]/15 dark:border-white/10">Divisi</th>
                        <th className="p-2">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/10">
                      {hasil.salah.map((b) => (
                        <tr key={`s-${b.baris}`} className="bg-rose-50/40 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400">
                          <td className={`${SEL} max-lg:sticky max-lg:left-0 max-lg:bg-rose-50 max-lg:dark:bg-[#2a0f1a] font-bold`}>{b.nim || "(kosong)"}</td>
                          <td className={SEL}>{b.nama}</td>
                          <td className={SEL}>-</td>
                          <td className="p-2 text-[10px]">Baris {b.baris}: {b.pesan}</td>
                        </tr>
                      ))}
                      {hasil.dilewati.map((b) => (
                        <tr key={`d-${b.baris}`} className="bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400">
                          <td className={`${SEL} max-lg:sticky max-lg:left-0 max-lg:bg-amber-50 max-lg:dark:bg-[#2a2110] font-bold`}>{b.nim}</td>
                          <td className={SEL}>{b.nama}</td>
                          <td className={SEL}>-</td>
                          <td className="p-2 text-[10px]">Baris {b.baris}: {b.pesan} Dilewati.</td>
                        </tr>
                      ))}
                      {hasil.valid.map((v) => (
                        <tr key={`v-${v.nim}`}>
                          <td className={`${SEL} max-lg:sticky max-lg:left-0 max-lg:bg-white max-lg:dark:bg-[#001438] font-bold text-[#00296E] dark:text-[#38BDF8]`}>{v.nim}</td>
                          <td className={`${SEL} text-slate-900 dark:text-white`}>{v.nama}</td>
                          <td className={`${SEL} text-slate-500 dark:text-slate-400`}>{v.divisi}</td>
                          <td className="p-2 text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold">
                            Siap · {v.keanggotaan === "baru" ? "Anggota baru" : "Anggota lama"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="lg:hidden text-[10px] text-slate-400 font-mono text-right">Geser tabel →</p>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardModal>
  );
}
