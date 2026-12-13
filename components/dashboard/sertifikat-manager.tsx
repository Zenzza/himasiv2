"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowsClockwise,
  Certificate,
  ImageSquare,
  MagnifyingGlass,
  NotePencil,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import { DataCard, DataCardList } from "@/components/dashboard/ui/data-card";
import SertifikatImporModal from "@/components/dashboard/sertifikat-impor-modal";
import { daftarSertifikat, gantiGambar, hapusSertifikat, simpanSertifikat, urlGambar } from "@/lib/supabase/sertifikat";
import { recordAuditLog } from "@/lib/supabase/audit-log";
import { formatTanggalTerbit, periksaSertifikat, validasiGambar } from "@/lib/utils/cek-sertifikat";
import type { IsianSertifikat, Sertifikat } from "@/lib/types/sertifikat";

interface SertifikatManagerProps {
  currentUserName?: string;
  currentUserRole?: string;
}

const ISIAN_KOSONG: IsianSertifikat = { nomor: "", nama: "", prestasi: "", keterangan: "", tanggal: "" };

const KELAS_INPUT =
  "w-full px-3 py-2 max-lg:min-h-10 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-blue-400";
const KELAS_LABEL = "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1";
const KELAS_BANTUAN = "mt-1 text-[11px] text-slate-500 dark:text-slate-400";
const KELAS_TOMBOL_GAMBAR =
  "inline-flex items-center justify-center gap-1.5 px-3 py-2 max-lg:min-h-10 text-xs font-semibold cursor-pointer disabled:opacity-50";
const KELAS_TOMBOL_BATAL =
  "px-4 py-2 max-lg:min-h-10 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer disabled:opacity-50";
const KELAS_IKON =
  "p-1.5 text-slate-500 hover:text-[#00296E] dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer";

function Gambar({ item }: { item: Sertifikat }) {
  return item.gambar_path ? (
    <a
      href={urlGambar(item.gambar_path)}
      target="_blank"
      rel="noopener noreferrer"
      className="underline text-[#00296E] dark:text-blue-400"
    >
      Lihat gambar
    </a>
  ) : (
    <span className="inline-block px-2 py-0.5 text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40">
      Belum ada gambar
    </span>
  );
}

export default function SertifikatManager({
  currentUserName = "Pengurus HIMASI",
  currentUserRole = "pengurus",
}: SertifikatManagerProps) {
  const [daftar, setDaftar] = useState<Sertifikat[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galatMuat, setGalatMuat] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const [cari, setCari] = useState("");
  const [cariTunda, setCariTunda] = useState("");
  const [tanpaGambar, setTanpaGambar] = useState(false);
  const [info, setInfo] = useState<{ jenis: "berhasil" | "galat"; teks: string } | null>(null);

  const [formTerbuka, setFormTerbuka] = useState(false);
  const [diubah, setDiubah] = useState<Sertifikat | null>(null);
  const [isian, setIsian] = useState<IsianSertifikat>(ISIAN_KOSONG);
  const [file, setFile] = useState<File | null>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [galatForm, setGalatForm] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [seret, setSeret] = useState(false);
  const inputGambar = useRef<HTMLInputElement>(null);

  const [imporTerbuka, setImporTerbuka] = useState(false);

  const [akanDihapus, setAkanDihapus] = useState<Sertifikat | null>(null);
  const [menghapus, setMenghapus] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setCariTunda(cari), 400);
    return () => clearTimeout(t);
  }, [cari]);

  useEffect(() => {
    let aktif = true;
    daftarSertifikat({ cari: cariTunda, tanpaGambar })
      .then((data) => {
        if (!aktif) return;
        setDaftar(data);
        setGalatMuat(null);
      })
      .catch((err: Error) => {
        if (aktif) setGalatMuat(err.message);
      })
      .finally(() => {
        if (aktif) setMemuat(false);
      });
    return () => {
      aktif = false;
    };
  }, [cariTunda, tanpaGambar, versi]);

  useEffect(() => {
    if (!pratinjau) return;
    return () => URL.revokeObjectURL(pratinjau);
  }, [pratinjau]);

  const muatUlang = useCallback(() => {
    setMemuat(true);
    setVersi((v) => v + 1);
  }, []);

  const catat = (aksi: string, detail: string) => {
    recordAuditLog({
      modul: "sertifikat",
      aksi,
      detail,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
    }).catch((err) => console.warn("[sertifikat] Gagal mencatat audit log:", err));
  };

  const bukaForm = (item: Sertifikat | null) => {
    setDiubah(item);
    setIsian(
      item
        ? {
            nomor: item.nomor,
            nama: item.nama,
            prestasi: item.prestasi,
            keterangan: item.keterangan ?? "",
            tanggal: item.tanggal_terbit,
          }
        : ISIAN_KOSONG
    );
    setFile(null);
    setPratinjau(null);
    setGalatForm(null);
    setSeret(false);
    setFormTerbuka(true);
  };

  const pilihGambar = (pilihan: File | null) => {
    const pesan = pilihan ? validasiGambar(pilihan) : null;
    setGalatForm(pesan);
    setFile(pesan ? null : pilihan);
    setPratinjau(pilihan && !pesan ? URL.createObjectURL(pilihan) : null);
    return !pesan;
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasil = periksaSertifikat(isian);
    if (!hasil.ok) {
      setGalatForm(hasil.alasan);
      return;
    }
    setMenyimpan(true);
    setGalatForm(null);
    try {
      const tersimpan = await simpanSertifikat(hasil.data, diubah?.id);
      catat(`${diubah ? "Mengubah" : "Menambah"} sertifikat ${tersimpan.nomor}`, `Nama: ${tersimpan.nama}`);
      let berikut: { jenis: "berhasil" | "galat"; teks: string } = {
        jenis: "berhasil",
        teks: `Sertifikat ${tersimpan.nomor} tersimpan.`,
      };
      if (file) {
        try {
          const peringatan = await gantiGambar(tersimpan, file);
          if (peringatan) berikut = { jenis: "galat", teks: `Data dan gambar tersimpan. ${peringatan}` };
        } catch (err) {
          berikut = { jenis: "galat", teks: `Data tersimpan, tetapi gambar belum. ${(err as Error).message}` };
        }
      }
      setInfo(berikut);
      setFormTerbuka(false);
      setPratinjau(null);
      muatUlang();
    } catch (err) {
      setGalatForm((err as Error).message);
    } finally {
      setMenyimpan(false);
    }
  };

  const hapus = async () => {
    if (!akanDihapus) return;
    setMenghapus(true);
    try {
      const peringatan = await hapusSertifikat(akanDihapus);
      catat(`Menghapus sertifikat ${akanDihapus.nomor}`, `Nama: ${akanDihapus.nama}`);
      setInfo(
        peringatan
          ? { jenis: "galat", teks: `Sertifikat ${akanDihapus.nomor} dihapus. ${peringatan}` }
          : { jenis: "berhasil", teks: `Sertifikat ${akanDihapus.nomor} dihapus.` }
      );
    } catch (err) {
      setInfo({ jenis: "galat", teks: (err as Error).message });
    } finally {
      setMenghapus(false);
      setAkanDihapus(null);
      muatUlang();
    }
  };

  const tombolAksi = (item: Sertifikat) => (
    <>
      <button type="button" onClick={() => bukaForm(item)} className={KELAS_IKON} aria-label={`Ubah ${item.nomor}`} title="Ubah">
        <NotePencil className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setAkanDihapus(item)}
        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
        aria-label={`Hapus ${item.nomor}`}
        title="Hapus"
      >
        <Trash className="w-4 h-4" />
      </button>
    </>
  );

  const bidang = (kunci: keyof IsianSertifikat, label: string, bantuan: ReactNode, maks?: number, tipe = "text") => (
    <div>
      <label htmlFor={`sertifikat-${kunci}`} className={KELAS_LABEL}>
        {label} <span className="text-rose-500">*</span>
      </label>
      <input
        id={`sertifikat-${kunci}`}
        type={tipe}
        required
        maxLength={maks}
        value={isian[kunci]}
        onChange={(e) => setIsian((lama) => ({ ...lama, [kunci]: e.target.value }))}
        aria-describedby={`sertifikat-${kunci}-bantuan`}
        className={KELAS_INPUT}
      />
      <p id={`sertifikat-${kunci}-bantuan`} className={KELAS_BANTUAN}>
        {bantuan}
      </p>
    </div>
  );

  const gambarSekarang = pratinjau ?? (diubah?.gambar_path ? urlGambar(diubah.gambar_path) : null);

  return (
    <div className="space-y-6 antialiased">
      <DashboardPageHeader
        title="Sertifikat"
        subtitle="Data sertifikat yang bisa dicek keasliannya di halaman publik."
        onRefresh={muatUlang}
        refreshLoading={memuat}
        publicUrl="/sertifikat"
        primaryAction={{ label: "+ Tambah Sertifikat", onClick: () => bukaForm(null) }}
        secondaryAction={{ label: "Impor dari Spreadsheet", onClick: () => setImporTerbuka(true) }}
      />

      {info && (
        <div
          role="status"
          className={`p-3 border text-xs flex items-start gap-2 ${
            info.jenis === "galat"
              ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300"
              : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          <span className="flex-1">{info.teks}</span>
          <button type="button" onClick={() => setInfo(null)} aria-label="Tutup pesan" className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative w-full md:flex-1">
          <MagnifyingGlass className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Cari nomor atau nama"
            placeholder="Cari nomor atau nama..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={`${KELAS_INPUT} pl-9`}
          />
        </div>
        <label className="flex items-center gap-2 max-lg:min-h-10 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={tanpaGambar} onChange={(e) => setTanpaGambar(e.target.checked)} />
          Belum ada gambar
        </label>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 overflow-hidden">
        {memuat ? (
          <div className="p-12 text-center text-slate-400">
            <ArrowsClockwise className="w-6 h-6 animate-spin mx-auto mb-2 text-[#00296E] dark:text-blue-400" />
            <p className="text-xs">Memuat sertifikat...</p>
          </div>
        ) : galatMuat ? (
          <div className="p-12 text-center text-rose-700 dark:text-rose-300 space-y-1">
            <WarningCircle className="w-8 h-8 mx-auto" />
            <p className="text-xs font-semibold">{galatMuat}</p>
            <p className="text-[11px]">Pastikan migration 20261214 sudah diterapkan, lalu muat ulang.</p>
          </div>
        ) : daftar.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Certificate className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-xs">Belum ada sertifikat yang cocok.</p>
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-white/10 text-slate-500 font-mono uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Nomor</th>
                    <th className="py-3 px-4">Nama</th>
                    <th className="py-3 px-4">Prestasi</th>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Gambar</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-slate-700 dark:text-slate-300">
                  {daftar.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-mono font-bold text-[#00296E] dark:text-blue-400 break-all">{item.nomor}</td>
                      <td className="py-3 px-4">{item.nama}</td>
                      <td className="py-3 px-4">{item.prestasi}</td>
                      <td className="py-3 px-4 whitespace-nowrap">{formatTanggalTerbit(item.tanggal_terbit)}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Gambar item={item} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">{tombolAksi(item)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DataCardList>
              {daftar.map((item) => (
                <DataCard
                  key={item.id}
                  title={item.nama}
                  meta={[
                    { label: "Nomor", value: item.nomor },
                    { label: "Prestasi", value: item.prestasi },
                    { label: "Tanggal", value: formatTanggalTerbit(item.tanggal_terbit) },
                    { label: "Gambar", value: <Gambar item={item} /> },
                  ]}
                  actions={tombolAksi(item)}
                />
              ))}
            </DataCardList>
            {daftar.length === 100 && (
              <p className="px-4 py-3 text-[11px] text-slate-400 border-t border-slate-200 dark:border-white/10">
                Menampilkan 100 terbaru. Pakai pencarian untuk data lama.
              </p>
            )}
          </>
        )}
      </div>

      <DashboardModal
        open={formTerbuka}
        onClose={() => setFormTerbuka(false)}
        title={diubah ? "Ubah Sertifikat" : "Tambah Sertifikat"}
        subtitle="Data ini yang tampil saat sertifikat dicek."
        icon={<Certificate className="w-5 h-5 shrink-0 text-[#00296E] dark:text-blue-400" />}
        size="3xl"
        busy={menyimpan}
        footer={
          <>
            <button type="button" onClick={() => setFormTerbuka(false)} disabled={menyimpan} className={KELAS_TOMBOL_BATAL}>
              Batal
            </button>
            <button
              type="submit"
              form="sertifikat-form"
              disabled={menyimpan}
              className="px-5 py-2 max-lg:min-h-10 bg-[#00296E] hover:bg-[#002156] text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {menyimpan && <ArrowsClockwise className="w-3.5 h-3.5 animate-spin" />}
              <span>{diubah ? "Simpan Perubahan" : "Simpan Sertifikat"}</span>
            </button>
          </>
        }
      >
        <form id="sertifikat-form" onSubmit={simpan} className="space-y-4">
          {galatForm && (
            <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <WarningCircle className="w-4 h-4 shrink-0" />
              <span>{galatForm}</span>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-5">
            <div className="md:col-span-3 space-y-3.5">
              {bidang("nomor", "Nomor sertifikat", "Persis seperti tercetak, termasuk garis miring.", 100)}
              {bidang("nama", "Nama penerima", "Lengkap dengan gelar. Dipakai juga untuk pencarian nama.", 150)}
              {bidang("prestasi", "Prestasi", "Misalnya juara, peserta, atau panitia.", 200)}
              <div>
                <label htmlFor="sertifikat-keterangan" className={KELAS_LABEL}>
                  Keterangan
                </label>
                <textarea
                  id="sertifikat-keterangan"
                  rows={3}
                  maxLength={1000}
                  value={isian.keterangan}
                  onChange={(e) => setIsian((lama) => ({ ...lama, keterangan: e.target.value }))}
                  className={`${KELAS_INPUT} resize-y`}
                />
                <p className={`${KELAS_BANTUAN} flex justify-between gap-2`}>
                  <span>Boleh dikosongkan.</span>
                  <span className="tabular-nums">{isian.keterangan.length}/1000</span>
                </p>
              </div>
              {/* format kotak tanggal mengikuti bahasa browser, jadi hasilnya ditulis ulang dengan nama bulan */}
              {bidang(
                "tanggal",
                "Tanggal dikeluarkan",
                isian.tanggal ? formatTanggalTerbit(isian.tanggal) : "Sesuai tanggal yang tercetak.",
                undefined,
                "date"
              )}
            </div>

            <div className="md:col-span-2 flex flex-col">
              <span className={KELAS_LABEL}>Gambar sertifikat</span>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setSeret(true);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSeret(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setSeret(false);
                  const dijatuhkan = e.dataTransfer.files[0];
                  if (dijatuhkan) pilihGambar(dijatuhkan);
                }}
                className={`flex-1 min-h-56 flex flex-col items-center justify-center gap-3 p-4 text-center border border-dashed transition-colors ${
                  seret
                    ? "border-[#0094E0] bg-sky-50 dark:bg-sky-950/30"
                    : "border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-slate-800/40"
                }`}
              >
                {gambarSekarang ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau berkas lokal atau gambar asli */}
                    <img
                      src={gambarSekarang}
                      alt="Pratinjau gambar sertifikat"
                      className="max-h-52 w-auto max-w-full border border-slate-200 dark:border-white/10 bg-white"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 break-all">
                      {file ? `${file.name} (${Math.ceil(file.size / 1024)} KB)` : "Gambar yang tersimpan sekarang"}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => inputGambar.current?.click()}
                        disabled={menyimpan}
                        className={`${KELAS_TOMBOL_GAMBAR} border border-[#00296E]/30 dark:border-white/20 text-[#00296E] dark:text-blue-300 hover:bg-white dark:hover:bg-white/5`}
                      >
                        <UploadSimple className="w-3.5 h-3.5" />
                        Ganti gambar
                      </button>
                      {file && (
                        <button
                          type="button"
                          onClick={() => {
                            pilihGambar(null);
                            if (inputGambar.current) inputGambar.current.value = "";
                          }}
                          disabled={menyimpan}
                          className={`${KELAS_TOMBOL_GAMBAR} text-slate-600 dark:text-slate-300 hover:text-rose-600`}
                        >
                          <X className="w-3.5 h-3.5" />
                          Batalkan pilihan
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <ImageSquare className="w-10 h-10 text-slate-400" />
                    <p className="text-xs text-slate-600 dark:text-slate-300">Seret gambar ke sini, atau</p>
                    <button
                      type="button"
                      onClick={() => inputGambar.current?.click()}
                      disabled={menyimpan}
                      className={`${KELAS_TOMBOL_GAMBAR} bg-[#00296E] hover:bg-[#002156] text-white`}
                    >
                      <UploadSimple className="w-3.5 h-3.5" />
                      Tambah Gambar
                    </button>
                  </>
                )}
              </div>
              <p className={KELAS_BANTUAN}>JPG, PNG, atau WEBP, maks. 2 MB. Boleh ditambahkan nanti.</p>
              <input
                ref={inputGambar}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Pilih gambar sertifikat"
                tabIndex={-1}
                onChange={(e) => {
                  // tanpa ini nama file yang ditolak tetap tersimpan di input
                  if (!pilihGambar(e.target.files?.[0] ?? null)) e.target.value = "";
                }}
                className="sr-only"
              />
            </div>
          </div>
        </form>
      </DashboardModal>

      <SertifikatImporModal
        open={imporTerbuka}
        onClose={() => setImporTerbuka(false)}
        onSelesai={(hasil) => {
          catat("Mengimpor sertifikat", `${hasil.tersimpan} tersimpan, ${hasil.dilewati} dilewati`);
          muatUlang();
        }}
      />

      <DashboardModal
        open={akanDihapus !== null}
        onClose={() => setAkanDihapus(null)}
        title="Hapus Sertifikat"
        variant="konfirmasi"
        busy={menghapus}
        footer={
          <>
            <button type="button" onClick={() => setAkanDihapus(null)} disabled={menghapus} className={KELAS_TOMBOL_BATAL}>
              Batal
            </button>
            <button
              type="button"
              onClick={hapus}
              disabled={menghapus}
              className="px-5 py-2 max-lg:min-h-10 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              Hapus
            </button>
          </>
        }
      >
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Sertifikat <strong>{akanDihapus?.nomor}</strong> atas nama <strong>{akanDihapus?.nama}</strong> akan dihapus
          beserta gambarnya. Sesudahnya sertifikat ini dinyatakan tidak valid.
        </p>
      </DashboardModal>
    </div>
  );
}
