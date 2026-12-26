"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowsClockwise,
  ArrowSquareOut,
  CalendarCheck,
  ClockCountdown,
  FileDashed,
  ImageSquare,
  MagnifyingGlass,
  Megaphone,
  NotePencil,
  Trash,
  UploadSimple,
  WarningCircle,
  Archive,
  X,
} from "@phosphor-icons/react";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import DashboardMetricStrip from "@/components/dashboard/ui/dashboard-metric-strip";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import FilterChipsRow from "@/components/dashboard/ui/filter-chips-row";
import { DataCard, DataCardList } from "@/components/dashboard/ui/data-card";
import { getSemuaInformasi, hapusInformasi, simpanInformasi, urlPoster } from "@/lib/supabase/informasi";
import { recordAuditLog } from "@/lib/supabase/audit-log";
import {
  BATAS_INFORMASI,
  KATEGORI_INFORMASI,
  cocokCari,
  formatTanggalInfo,
  hariIniWIB,
  labelKategori,
  periksaInformasi,
  segeraTutup,
  sisaHari,
  statusInfo,
  teksSisa,
} from "@/lib/utils/informasi";
import { validasiFoto } from "@/lib/utils/profil-saya";
import type { Informasi, IsianInformasi, KategoriInformasi } from "@/lib/types/informasi";

interface InformasiManagerProps {
  currentUserName?: string;
  currentUserRole?: string;
}

type Saringan = "semua" | "terbit" | "draf" | "lewat";
const SARINGAN: { id: Saringan; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "terbit", label: "Terbit" },
  { id: "draf", label: "Draf" },
  { id: "lewat", label: "Sudah lewat" },
];

const ISIAN_KOSONG: IsianInformasi = {
  kategori: "lomba",
  judul: "",
  penyelenggara: "",
  ringkasan: "",
  biaya: "",
  tenggat: "",
  rincian: "",
  syarat: "",
  tautan: "",
  tanpaBatas: false,
};

const CONTOH_RINCIAN: Record<KategoriInformasi, string> = {
  lomba: "Pengumuman: 20 Januari 2027",
  beasiswa: "Bantuan: UKT satu semester",
  gratis: "Masa aktif: 12 bulan sejak klaim",
  workshop: "Pelaksanaan: 20 Januari 2027, 09.00 WIB",
  bootcamp: "Pelaksanaan: 8 minggu, mulai 20 Januari 2027",
  lainnya: "Pelaksanaan: 20 Januari 2027",
};

const KELAS_INPUT =
  "w-full px-3 py-2 max-lg:min-h-10 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#00296E] dark:focus:border-blue-400 dark:[color-scheme:dark]";
const KELAS_LABEL = "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1";
const KELAS_BANTUAN = "mt-1 text-[11px] text-slate-500 dark:text-slate-400";
const KELAS_TOMBOL_GAMBAR =
  "inline-flex items-center justify-center gap-1.5 px-3 py-2 max-lg:min-h-10 text-xs font-semibold cursor-pointer disabled:opacity-50";
const KELAS_TOMBOL_KEDUA =
  "px-4 py-2 max-lg:min-h-10 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer disabled:opacity-50";
const KELAS_TOMBOL_UTAMA =
  "px-5 py-2 max-lg:min-h-10 bg-[#00296E] hover:bg-[#002156] text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-2";
const KELAS_IKON =
  "p-1.5 text-slate-500 hover:text-[#00296E] dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer";

function Lencana({ warna, children }: { warna: "hijau" | "kuning" | "abu"; children: ReactNode }) {
  const kelas = {
    hijau: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40",
    kuning: "bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/40",
    abu: "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10",
  }[warna];
  return <span className={`inline-block px-2 py-0.5 text-[10px] font-semibold border whitespace-nowrap ${kelas}`}>{children}</span>;
}

export default function InformasiManager({
  currentUserName = "Pengurus HIMASI",
  currentUserRole = "pengurus",
}: InformasiManagerProps) {
  const [daftar, setDaftar] = useState<Informasi[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galatMuat, setGalatMuat] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const [cari, setCari] = useState("");
  const [saringan, setSaringan] = useState<Saringan>("semua");
  const [pesan, setPesan] = useState<{ jenis: "berhasil" | "galat"; teks: string } | null>(null);

  const [formTerbuka, setFormTerbuka] = useState(false);
  const [diubah, setDiubah] = useState<Informasi | null>(null);
  const [isian, setIsian] = useState<IsianInformasi>(ISIAN_KOSONG);
  const [idBaru, setIdBaru] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [galatForm, setGalatForm] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [seret, setSeret] = useState(false);
  const [akanDitarik, setAkanDitarik] = useState(false);
  const inputPoster = useRef<HTMLInputElement>(null);
  const kotakGalat = useRef<HTMLDivElement>(null);
  const sedangMenyimpan = useRef(false);

  const [akanDihapus, setAkanDihapus] = useState<Informasi | null>(null);
  const [menghapus, setMenghapus] = useState(false);

  const hariIni = hariIniWIB();

  useEffect(() => {
    let aktif = true;
    getSemuaInformasi()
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
  }, [versi]);

  useEffect(() => {
    if (!pratinjau) return;
    return () => URL.revokeObjectURL(pratinjau);
  }, [pratinjau]);

  // Formulir panjang: galat di puncaknya harus terlihat walau tombolnya di bawah
  useEffect(() => {
    if (galatForm) kotakGalat.current?.scrollIntoView({ block: "center" });
  }, [galatForm]);

  const muatUlang = useCallback(() => {
    setMemuat(true);
    setVersi((v) => v + 1);
  }, []);

  const catat = (aksi: string, detail: string) => {
    recordAuditLog({
      modul: "informasi",
      aksi,
      detail,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
    }).catch((err) => console.warn("[informasi] Gagal mencatat audit log:", err));
  };

  const bukaForm = (item: Informasi | null) => {
    setDiubah(item);
    setIdBaru(crypto.randomUUID());
    setIsian(
      item
        ? {
            kategori: item.kategori,
            judul: item.judul,
            penyelenggara: item.penyelenggara,
            ringkasan: item.ringkasan,
            biaya: item.biaya,
            tenggat: item.tenggat ?? "",
            rincian: item.rincian ?? "",
            syarat: item.syarat ?? "",
            tautan: item.tautan,
            tanpaBatas: item.tenggat === null,
          }
        : ISIAN_KOSONG
    );
    setFile(null);
    setPratinjau(null);
    setGalatForm(null);
    setSeret(false);
    setFormTerbuka(true);
  };

  const pilihPoster = (pilihan: File | null) => {
    const alasan = pilihan ? validasiFoto(pilihan) : null;
    setGalatForm(alasan);
    // berkas ditolak: poster yang sudah dipilih sebelumnya tetap dipakai
    if (alasan) return false;
    setFile(pilihan);
    setPratinjau(pilihan ? URL.createObjectURL(pilihan) : null);
    return true;
  };

  const simpan = async (terbit: boolean) => {
    if (sedangMenyimpan.current) return;
    const hasil = periksaInformasi(isian);
    if (!hasil.ok) {
      setGalatForm(hasil.alasan);
      return;
    }
    sedangMenyimpan.current = true;
    setMenyimpan(true);
    setGalatForm(null);
    try {
      const { data, peringatan } = await simpanInformasi(hasil.data, { terbit, lama: diubah ?? undefined, poster: file, idBaru });
      const aksi = diubah?.terbit && !terbit ? "Menarik ke draf" : terbit && !diubah?.terbit ? "Menerbitkan" : diubah ? "Mengubah" : "Menambah";
      catat(`${aksi} info: "${data.judul}"`, `Kategori: ${labelKategori(data.kategori)}, Status: ${terbit ? "terbit" : "draf"}`);
      const teks = `"${data.judul}" ${terbit ? "sudah tampil di halaman Pusat Informasi" : "tersimpan sebagai draf"}.`;
      setPesan(peringatan ? { jenis: "galat", teks: `${teks} ${peringatan}` } : { jenis: "berhasil", teks });
      setFormTerbuka(false);
      setPratinjau(null);
      muatUlang();
    } catch (err) {
      setGalatForm((err as Error).message);
    } finally {
      sedangMenyimpan.current = false;
      setMenyimpan(false);
    }
  };

  const hapus = async () => {
    if (!akanDihapus) return;
    setMenghapus(true);
    try {
      const peringatan = await hapusInformasi(akanDihapus);
      catat(`Menghapus info: "${akanDihapus.judul}"`, `Kategori: ${labelKategori(akanDihapus.kategori)}`);
      const teks = `"${akanDihapus.judul}" dihapus.`;
      setPesan(peringatan ? { jenis: "galat", teks: `${teks} ${peringatan}` } : { jenis: "berhasil", teks });
    } catch (err) {
      setPesan({ jenis: "galat", teks: (err as Error).message });
    } finally {
      setMenghapus(false);
      setAkanDihapus(null);
      muatUlang();
    }
  };

  const terbit = daftar.filter((i) => i.terbit);
  const lewat = terbit.filter((i) => statusInfo(i, hariIni) === "lewat");
  const tampil = { semua: daftar, terbit, draf: daftar.filter((i) => !i.terbit), lewat }[saringan].filter((i) => cocokCari(i, cari));

  const status = (item: Informasi) =>
    !item.terbit ? (
      <Lencana warna="kuning">Draf</Lencana>
    ) : statusInfo(item, hariIni) === "lewat" ? (
      <Lencana warna="abu">Sudah lewat</Lencana>
    ) : (
      <Lencana warna="hijau">Terbit</Lencana>
    );
  const tenggat = (item: Informasi) =>
    item.tenggat ? `${formatTanggalInfo(item.tenggat)} (${teksSisa(sisaHari(item.tenggat, hariIni)).toLowerCase()})` : teksSisa(null);

  const tombolAksi = (item: Informasi) => (
    <>
      {item.terbit && (
        <a
          href={`/informasi/${item.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className={KELAS_IKON}
          aria-label={`Lihat ${item.judul} di web`}
          title="Lihat di web"
        >
          <ArrowSquareOut className="w-4 h-4" />
        </a>
      )}
      <button type="button" onClick={() => bukaForm(item)} className={KELAS_IKON} aria-label={`Ubah ${item.judul}`} title="Ubah">
        <NotePencil className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setAkanDihapus(item)}
        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
        aria-label={`Hapus ${item.judul}`}
        title="Hapus"
      >
        <Trash className="w-4 h-4" />
      </button>
    </>
  );

  const label = (kunci: keyof IsianInformasi, teks: string, wajib = true) => (
    <label htmlFor={`informasi-${kunci}`} className={KELAS_LABEL}>
      {teks} {wajib && <span className="text-rose-500">*</span>}
    </label>
  );

  const bidang = (kunci: "judul" | "penyelenggara" | "biaya" | "tautan", teks: string, bantuan: string, tipe = "text") => (
    <div>
      {label(kunci, teks)}
      <input
        id={`informasi-${kunci}`}
        type={tipe}
        required
        maxLength={BATAS_INFORMASI[kunci]}
        value={isian[kunci]}
        onChange={(e) => setIsian((lama) => ({ ...lama, [kunci]: e.target.value }))}
        aria-describedby={`informasi-${kunci}-bantuan`}
        className={KELAS_INPUT}
      />
      <p id={`informasi-${kunci}-bantuan`} className={KELAS_BANTUAN}>
        {bantuan}
      </p>
    </div>
  );

  const paragraf = (kunci: "ringkasan" | "rincian" | "syarat", teks: string, bantuan: string, contoh?: string) => (
    <div>
      {label(kunci, teks, kunci === "ringkasan")}
      <textarea
        id={`informasi-${kunci}`}
        rows={kunci === "ringkasan" ? 4 : 3}
        required={kunci === "ringkasan"}
        maxLength={BATAS_INFORMASI[kunci]}
        placeholder={contoh}
        value={isian[kunci]}
        onChange={(e) => setIsian((lama) => ({ ...lama, [kunci]: e.target.value }))}
        aria-describedby={`informasi-${kunci}-bantuan`}
        className={`${KELAS_INPUT} resize-y`}
      />
      <p id={`informasi-${kunci}-bantuan`} className={`${KELAS_BANTUAN} flex justify-between gap-2`}>
        <span>{bantuan}</span>
        <span className="tabular-nums">
          {isian[kunci].length}/{BATAS_INFORMASI[kunci]}
        </span>
      </p>
    </div>
  );

  const posterSekarang = pratinjau ?? (diubah?.poster_path ? urlPoster(diubah.poster_path) : null);
  const tenggatLampau = !isian.tanpaBatas && isian.tenggat !== "" && isian.tenggat < hariIni;
  const putaran = menyimpan && <ArrowsClockwise className="w-3.5 h-3.5 animate-spin" />;

  return (
    <div className="space-y-6 antialiased">
      <DashboardPageHeader
        title="Pusat Informasi"
        subtitle="Lomba, beasiswa, langganan gratis, workshop, dan bootcamp untuk mahasiswa."
        onRefresh={muatUlang}
        refreshLoading={memuat}
        publicUrl="/informasi"
        primaryAction={{ label: "+ Tambah Info", onClick: () => bukaForm(null) }}
      />

      <DashboardMetricStrip
        metrics={[
          { order: "01", label: "Masih buka", value: terbit.length - lewat.length, variant: "success", icon: <CalendarCheck className="w-5 h-5" />, loading: memuat },
          { order: "02", label: "Tutup 7 hari ini", value: segeraTutup(terbit, hariIni).length, variant: "warning", icon: <ClockCountdown className="w-5 h-5" />, loading: memuat },
          { order: "03", label: "Draf", value: daftar.length - terbit.length, variant: "info", icon: <FileDashed className="w-5 h-5" />, loading: memuat },
          { order: "04", label: "Sudah lewat", value: lewat.length, icon: <Archive className="w-5 h-5" />, loading: memuat },
        ]}
      />

      {pesan && (
        <div
          role="status"
          className={`p-3 border text-xs flex items-start gap-2 ${
            pesan.jenis === "galat"
              ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300"
              : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          <span className="flex-1 min-w-0 break-words">{pesan.teks}</span>
          <button type="button" onClick={() => setPesan(null)} aria-label="Tutup pesan" className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative w-full lg:flex-1">
          <MagnifyingGlass className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Cari judul, penyelenggara, atau kategori"
            placeholder="Cari judul, penyelenggara, atau kategori..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={`${KELAS_INPUT} pl-9`}
          />
        </div>
        <FilterChipsRow ariaLabel="Saring status info" activeKey={saringan} className="gap-1">
          {SARINGAN.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={saringan === s.id}
              onClick={() => setSaringan(s.id)}
              className={`px-2.5 py-1.5 rounded-none text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                saringan === s.id
                  ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                  : "border border-[#00296E]/15 dark:border-white/10 bg-white dark:bg-[#001740] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              {s.label}
            </button>
          ))}
        </FilterChipsRow>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 overflow-hidden">
        {memuat ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400">
            <ArrowsClockwise className="w-6 h-6 animate-spin mx-auto mb-2 text-[#00296E] dark:text-blue-400" />
            <p className="text-xs">Memuat info...</p>
          </div>
        ) : galatMuat ? (
          <div className="p-12 text-center text-rose-700 dark:text-rose-300 space-y-1">
            <WarningCircle className="w-8 h-8 mx-auto" />
            <p className="text-xs font-semibold">{galatMuat}</p>
            <p className="text-[11px]">Pastikan migration 20270103 sudah diterapkan, lalu muat ulang.</p>
          </div>
        ) : tampil.length === 0 ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400">
            <Megaphone className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-xs">{daftar.length === 0 ? "Belum ada info. Mulai dengan tombol Tambah Info." : "Tidak ada info yang cocok."}</p>
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-mono uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Info</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Tenggat</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-slate-700 dark:text-slate-300">
                  {tampil.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4 [overflow-wrap:anywhere]">
                        <span className="block font-bold text-[#00296E] dark:text-blue-400">{item.judul}</span>
                        <span className="text-slate-500 dark:text-slate-400">{item.penyelenggara}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{labelKategori(item.kategori)}</td>
                      <td className="py-3 px-4">{tenggat(item)}</td>
                      <td className="py-3 px-4">{status(item)}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">{tombolAksi(item)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DataCardList>
              {tampil.map((item) => (
                <DataCard
                  key={item.id}
                  title={item.judul}
                  badges={status(item)}
                  meta={[
                    { label: "Penyelenggara", value: item.penyelenggara },
                    { label: "Kategori", value: labelKategori(item.kategori) },
                    { label: "Tenggat", value: tenggat(item) },
                  ]}
                  actions={tombolAksi(item)}
                />
              ))}
            </DataCardList>
          </>
        )}
      </div>

      <DashboardModal
        open={formTerbuka}
        onClose={() => setFormTerbuka(false)}
        title={diubah ? "Ubah Info" : "Tambah Info"}
        subtitle={diubah && !diubah.terbit ? "Masih draf, belum tampil di web." : "Info yang terbit tampil di halaman Pusat Informasi."}
        icon={<Megaphone className="w-5 h-5 shrink-0 text-[#00296E] dark:text-blue-400" />}
        size="4xl"
        busy={menyimpan}
        footer={
          diubah?.terbit ? (
            <>
              <button type="button" onClick={() => setAkanDitarik(true)} disabled={menyimpan} className={KELAS_TOMBOL_KEDUA}>
                Tarik ke draf
              </button>
              <button type="submit" form="informasi-form" disabled={menyimpan} className={KELAS_TOMBOL_UTAMA}>
                {putaran}
                <span>Simpan perubahan</span>
              </button>
            </>
          ) : (
            <>
              {/* tombol submit pertama dipakai tombol Enter, jadi Enter tidak pernah menerbitkan */}
              <button type="submit" form="informasi-form" value="draf" disabled={menyimpan} className={KELAS_TOMBOL_KEDUA}>
                Simpan draf
              </button>
              <button type="submit" form="informasi-form" value="terbit" disabled={menyimpan} className={KELAS_TOMBOL_UTAMA}>
                {putaran}
                <span>Terbitkan</span>
              </button>
            </>
          )
        }
      >
        <form
          id="informasi-form"
          onSubmit={(e) => {
            e.preventDefault();
            const tombol = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
            simpan(diubah?.terbit || tombol?.value === "terbit");
          }}
          className="space-y-4"
        >
          {galatForm && (
            <div
              ref={kotakGalat}
              role="alert"
              className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2"
            >
              <WarningCircle className="w-4 h-4 shrink-0" />
              <span>{galatForm}</span>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-5">
            <div className="md:col-span-3 space-y-3.5">
              <div>
                {label("kategori", "Kategori")}
                <select
                  id="informasi-kategori"
                  value={isian.kategori}
                  onChange={(e) => setIsian((lama) => ({ ...lama, kategori: e.target.value }))}
                  className={KELAS_INPUT}
                >
                  {KATEGORI_INFORMASI.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>
              {bidang("judul", "Judul", "Nama resmi lomba, beasiswa, atau programnya.")}
              {bidang("penyelenggara", "Penyelenggara", "Kampus, lembaga, atau perusahaan yang mengadakan.")}
              {paragraf("ringkasan", "Ringkasan", "Apa yang didapat dan dikerjakan peserta.")}
              <div>
                {label("tenggat", "Tenggat pendaftaran", !isian.tanpaBatas)}
                <input
                  id="informasi-tenggat"
                  type="date"
                  required={!isian.tanpaBatas}
                  disabled={isian.tanpaBatas}
                  value={isian.tanpaBatas ? "" : isian.tenggat}
                  onChange={(e) => setIsian((lama) => ({ ...lama, tenggat: e.target.value }))}
                  aria-describedby="informasi-tenggat-bantuan"
                  className={`${KELAS_INPUT} disabled:opacity-50`}
                />
                <label className="mt-1.5 flex items-center gap-2 max-lg:min-h-10 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isian.tanpaBatas}
                    onChange={(e) => setIsian((lama) => ({ ...lama, tanpaBatas: e.target.checked }))}
                  />
                  Tanpa batas waktu
                </label>
                <p
                  id="informasi-tenggat-bantuan"
                  className={tenggatLampau ? "mt-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300" : KELAS_BANTUAN}
                >
                  {tenggatLampau
                    ? "Tenggat ini sudah lewat. Info akan masuk bagian Sudah lewat."
                    : isian.tanpaBatas
                      ? "Info tampil paling akhir dan tidak pernah dianggap lewat."
                      : "Info masih buka sampai tanggal tenggat berakhir (WIB). Jam tutup ditulis di Rincian."}
                </p>
              </div>
              {bidang("biaya", "Biaya", "Misalnya: Gratis, atau Rp50.000 per tim.")}
              {bidang("tautan", "Tautan resmi", "Halaman pendaftaran atau klaim, diawali https://.", "url")}
            </div>

            <div className="md:col-span-2 space-y-3.5">
              <div>
                <span className={KELAS_LABEL}>Poster</span>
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
                    if (dijatuhkan) pilihPoster(dijatuhkan);
                  }}
                  className={`min-h-56 flex flex-col items-center justify-center gap-3 p-4 text-center border border-dashed transition-colors ${
                    seret
                      ? "border-[#0094E0] bg-sky-50 dark:bg-sky-950/30"
                      : "border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-slate-800/40"
                  }`}
                >
                  {posterSekarang ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau berkas lokal atau poster asli */}
                      <img
                        src={posterSekarang}
                        alt="Pratinjau poster"
                        className="max-h-64 w-auto max-w-full border border-slate-200 dark:border-white/10 bg-white"
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 break-all">
                        {file ? `${file.name} (${Math.ceil(file.size / 1024)} KB)` : "Poster yang tersimpan sekarang"}
                      </p>
                    </>
                  ) : (
                    <>
                      <ImageSquare className="w-10 h-10 text-slate-400" />
                      <p className="text-xs text-slate-600 dark:text-slate-300">Seret poster ke sini, atau</p>
                    </>
                  )}
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => inputPoster.current?.click()}
                      disabled={menyimpan}
                      className={`${KELAS_TOMBOL_GAMBAR} ${
                        posterSekarang
                          ? "border border-[#00296E]/30 dark:border-white/20 text-[#00296E] dark:text-blue-300 hover:bg-white dark:hover:bg-white/5"
                          : "bg-[#00296E] hover:bg-[#002156] text-white"
                      }`}
                    >
                      <UploadSimple className="w-3.5 h-3.5" />
                      {posterSekarang ? "Ganti poster" : "Pilih poster"}
                    </button>
                    {file && (
                      <button
                        type="button"
                        onClick={() => {
                          pilihPoster(null);
                          if (inputPoster.current) inputPoster.current.value = "";
                        }}
                        disabled={menyimpan}
                        className={`${KELAS_TOMBOL_GAMBAR} text-slate-600 dark:text-slate-300 hover:text-rose-600`}
                      >
                        <X className="w-3.5 h-3.5" />
                        Batalkan pilihan
                      </button>
                    )}
                  </div>
                </div>
                <p className={KELAS_BANTUAN}>
                  JPG, PNG, atau WEBP, maks. 5 MB. Kartu memakai rasio 4:5. Tanpa poster, kartu hanya berisi ikon kategori.
                </p>
                <input
                  ref={inputPoster}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Pilih poster"
                  tabIndex={-1}
                  onChange={(e) => {
                    // tanpa ini nama file yang ditolak tetap tersimpan di input
                    if (!pilihPoster(e.target.files?.[0] ?? null)) e.target.value = "";
                  }}
                  className="sr-only"
                />
              </div>
              {paragraf(
                "rincian",
                "Rincian",
                "Satu baris satu keterangan.",
                `${CONTOH_RINCIAN[isian.kategori as KategoriInformasi]}\nTempat: Daring\nPeserta: Mahasiswa aktif`
              )}
              {paragraf("syarat", "Syarat", "Satu baris satu syarat.", "Mahasiswa aktif\nMembawa laptop")}
            </div>
          </div>
        </form>
      </DashboardModal>

      <DashboardModal
        open={akanDitarik}
        onClose={() => setAkanDitarik(false)}
        title="Tarik ke Draf"
        variant="konfirmasi"
        footer={
          <>
            <button type="button" onClick={() => setAkanDitarik(false)} className={KELAS_TOMBOL_KEDUA}>
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                setAkanDitarik(false);
                simpan(false);
              }}
              className={KELAS_TOMBOL_UTAMA}
            >
              Ya, tarik ke draf
            </button>
          </>
        }
      >
        <p className="text-xs text-slate-600 dark:text-slate-300 [overflow-wrap:anywhere]">
          <strong>{diubah?.judul}</strong> akan hilang dari web, dan tautan yang sudah dibagikan berhenti berfungsi sampai info ini
          diterbitkan lagi. Isian di formulir ikut tersimpan.
        </p>
      </DashboardModal>

      <DashboardModal
        open={akanDihapus !== null}
        onClose={() => setAkanDihapus(null)}
        title="Hapus Info"
        variant="konfirmasi"
        busy={menghapus}
        footer={
          <>
            <button type="button" onClick={() => setAkanDihapus(null)} disabled={menghapus} className={KELAS_TOMBOL_KEDUA}>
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
        <p className="text-xs text-slate-600 dark:text-slate-300 [overflow-wrap:anywhere]">
          <strong>{akanDihapus?.judul}</strong> akan dihapus permanen beserta posternya. Tautan yang sudah dibagikan berhenti berfungsi.
        </p>
      </DashboardModal>
    </div>
  );
}
