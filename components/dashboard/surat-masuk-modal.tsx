"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { Tray } from "@phosphor-icons/react";
import PratinjauBerkasSurat from "@/components/dashboard/pratinjau-berkas-surat";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import { recordAuditLog } from "@/lib/supabase/audit-log";
import { createSurat, uploadBerkasSurat } from "@/lib/supabase/persuratan";
import type { UserRole } from "@/lib/types/auth";
import type { Kabinet } from "@/lib/types/kabinet";
import { KLASIFIKASI_SURAT_LIST, KODE_JENIS_SURAT_MAP, type StatusSuratMasuk } from "@/lib/types/persuratan";
import { isianAwal, ubahIsian, type KunciSurat } from "@/lib/utils/isian-surat-masuk";

export const BERKAS_SURAT_MASUK = ".pdf,.docx,.jpg,.jpeg,.png";

const LABEL = "block font-bold uppercase tracking-wider font-mono text-slate-700 dark:text-slate-300 mb-1";
const INPUT =
  "w-full px-3 py-2 max-lg:min-h-11 rounded-none border border-[#00296E]/20 dark:border-white/10 bg-slate-50 dark:bg-[#001740] text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:border-[#00296E]";

const hariIni = () => new Date().toLocaleDateString("sv-SE");

interface Props {
  open: boolean;
  onClose: () => void;
  kabinet: Kabinet | null;
  periksaBoleh: () => boolean;
  showToast: (pesan: string) => void;
  namaPelaku: string;
  peran: UserRole;
  onTersimpan: () => Promise<void>;
}

/** Catat surat masuk: unggah suratnya, isian terbaca otomatis, lalu diperiksa pengurus sebelum disimpan. */
export default function SuratMasukModal({ open, onClose, kabinet, periksaBoleh, showToast, namaPelaku, peran, onTersimpan }: Props) {
  const [isian, ubah] = useReducer(ubahIsian, undefined, () => isianAwal(hariIni()));
  const [diterima, setDiterima] = useState(hariIni);
  const [status, setStatus] = useState<StatusSuratMasuk>("belum_disposisi");
  const [catatan, setCatatan] = useState("");
  const [berkas, setBerkas] = useState<File | null>(null);
  const [alamat, setAlamat] = useState("");
  /** Persentase selama surat dibaca; null bila tidak sedang membaca. */
  const [kemajuan, setKemajuan] = useState<number | null>(null);
  const [gagalBaca, setGagalBaca] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const pembaca = useRef<AbortController | null>(null);
  const inputBerkas = useRef<HTMLInputElement>(null);

  useEffect(() => () => pembaca.current?.abort(), []);
  useEffect(() => () => URL.revokeObjectURL(alamat), [alamat]);

  const pilihBerkas = async (file: File | undefined) => {
    if (!file) return;
    pembaca.current?.abort();
    const kendali = new AbortController();
    pembaca.current = kendali;
    setBerkas(file);
    setAlamat(URL.createObjectURL(file));
    setGagalBaca(false);
    setKemajuan(0);
    ubah({ jenis: "berkas-baru" });
    try {
      const { bacaSuratMasuk } = await import("@/lib/utils/baca-berkas-surat");
      const data = await bacaSuratMasuk(file, {
        batal: kendali.signal,
        kemajuan: (persen) => !kendali.signal.aborted && setKemajuan(persen),
      });
      if (kendali.signal.aborted) return;
      ubah({ jenis: "terbaca", data });
      setGagalBaca(!Object.values(data).some(Boolean));
    } catch (err) {
      if (kendali.signal.aborted) return;
      console.warn("[surat-masuk] Surat tidak bisa dibaca:", err);
      setGagalBaca(true);
    }
    setKemajuan(null);
  };

  const hapusBerkas = () => {
    pembaca.current?.abort();
    setBerkas(null);
    setAlamat("");
    setKemajuan(null);
    setGagalBaca(false);
    ubah({ jenis: "berkas-baru" });
    // tanpa ini berkas yang sama tidak bisa dipilih lagi
    if (inputBerkas.current) inputBerkas.current.value = "";
  };

  const tutup = () => {
    pembaca.current?.abort();
    // bacaan yang terputus tidak dilanjutkan: surat diunggah lagi saat formulir dibuka kembali
    if (kemajuan !== null) {
      setBerkas(null);
      setAlamat("");
    }
    setKemajuan(null);
    onClose();
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!periksaBoleh()) return;
    if (!kabinet) return;
    const { pengirim, nomor, perihal, tanggal, kodeJenis } = isian.nilai;
    if (!pengirim.trim() || !perihal.trim()) {
      showToast("Pengirim dan perihal surat wajib diisi.");
      return;
    }
    pembaca.current?.abort();
    setKemajuan(null);
    setMenyimpan(true);
    try {
      const unggahan = berkas && (await uploadBerkasSurat(berkas, kabinet.kode));
      await createSurat(kabinet.id, {
        jenis_surat: "masuk",
        kode_jenis: kodeJenis,
        kategori_label: KODE_JENIS_SURAT_MAP[kodeJenis]?.label || "Lainnya",
        nomor_surat: nomor.trim() || "—",
        perihal: perihal.trim(),
        tujuan_pengirim: pengirim.trim(),
        tanggal_surat: tanggal,
        tanggal_diterima: diterima,
        status,
        catatan_disposisi: catatan.trim() || null,
        file_url: unggahan?.url || null,
        file_name: unggahan?.fileName || null,
        file_size: unggahan?.fileSize || null,
      });
      recordAuditLog({
        pengurus_nama: namaPelaku,
        pengurus_role: peran,
        modul: "persuratan",
        aksi: `Membuat surat masuk / mencatat agenda dari ${pengirim.trim()}`,
        status: "berhasil",
        detail: `No. Surat: ${nomor.trim() || "—"}, Perihal: ${perihal.trim()}`,
      }).catch((err) => console.warn("[surat-masuk] Gagal mencatat audit log surat masuk:", err));

      showToast("Surat masuk berhasil dicatat ke dalam buku agenda.");
      ubah({ jenis: "ulang", hariIni: hariIni() });
      setDiterima(hariIni());
      setStatus("belum_disposisi");
      setCatatan("");
      setBerkas(null);
      setAlamat("");
      setGagalBaca(false);
      onClose();
      await onTersimpan();
    } catch (err) {
      console.error("Gagal mencatat surat masuk:", err);
      showToast(`Gagal mencatat surat masuk: ${err instanceof Error ? err.message : "kesalahan tidak dikenal"}`);
    } finally {
      setMenyimpan(false);
    }
  };

  /** Satu isian beserta tanda hasil pembacaannya. */
  const kolom = (kunci: KunciSurat, label: string, isi: (atribut: { id: string; "aria-describedby": string }) => React.ReactNode) => {
    const id = `surat-masuk-${kunci}`;
    const tanda = isian.tanda[kunci];
    return (
      <div>
        <label htmlFor={id} className={LABEL}>
          {label}
        </label>
        {isi({ id, "aria-describedby": `${id}-tanda` })}
        <p id={`${id}-tanda`} className={`text-[11px] ${tanda ? "mt-1" : ""} ${tanda === "terbaca" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>
          {tanda === "terbaca" ? "Terbaca dari surat, periksa lagi" : tanda ? "Tidak terbaca, isi manual" : ""}
        </p>
      </div>
    );
  };
  const teks = (kunci: "pengirim" | "nomor" | "perihal" | "tanggal", label: string, contoh?: string) =>
    kolom(kunci, label, (atribut) => (
      <input
        {...atribut}
        type={kunci === "tanggal" ? "date" : "text"}
        required
        value={isian.nilai[kunci]}
        onChange={(e) => ubah({ jenis: "ketik", kunci, nilai: e.target.value })}
        placeholder={contoh}
        className={INPUT}
      />
    ));

  return (
    <DashboardModal
      open={open}
      onClose={tutup}
      busy={menyimpan}
      size={berkas ? "4xl" : "xl"}
      subtitle="Buku Agenda Masuk"
      title="Catat Surat Masuk Baru"
      footer={
        <>
          <button
            type="button"
            disabled={menyimpan}
            onClick={tutup}
            className="px-4 py-2 rounded-none border border-slate-300 dark:border-white/20 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-xs"
          >
            Batal
          </button>
          <button
            type="submit"
            form="persuratan-masuk-form"
            disabled={menyimpan}
            className="px-5 py-2 rounded-none bg-[#00296E] hover:bg-[#001f52] text-white font-bold uppercase tracking-wider text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <Tray className="w-3.5 h-3.5 text-[#0094E0]" />
            <span>{menyimpan ? "Menyimpan..." : "Simpan Surat Masuk"}</span>
          </button>
        </>
      }
    >
      <form id="persuratan-masuk-form" onSubmit={simpan} className="space-y-4 text-xs">
        <div>
          <label htmlFor="surat-masuk-berkas" className={LABEL}>
            Unggah surat: PDF, Word, atau foto
          </label>
          <input
            ref={inputBerkas}
            id="surat-masuk-berkas"
            type="file"
            accept={BERKAS_SURAT_MASUK}
            disabled={menyimpan}
            aria-describedby="surat-masuk-berkas-status"
            onChange={(e) => void pilihBerkas(e.target.files?.[0])}
            className="w-full px-3 py-2 max-lg:min-h-11 rounded-none border border-dashed border-[#00296E]/30 dark:border-white/20 bg-slate-50 dark:bg-[#001740] text-slate-600 dark:text-slate-300 font-mono text-xs file:mr-3 file:py-1 file:px-2 file:border-0 file:text-xs file:font-bold file:bg-[#00296E] file:text-white"
          />
          <div id="surat-masuk-berkas-status" role="status" className="mt-1 text-[11px]">
            {berkas ? (
              <p className="font-mono text-slate-600 dark:text-slate-300 break-all">
                {berkas.name} ({(berkas.size / 1024).toFixed(0)} KB)
                <button
                  type="button"
                  disabled={menyimpan}
                  onClick={hapusBerkas}
                  className="ml-2 max-lg:min-h-11 font-sans font-bold text-red-600 dark:text-red-400 underline"
                >
                  Hapus berkas
                </button>
              </p>
            ) : (
              <p className="text-slate-500 dark:text-slate-400">Data surat akan terisi otomatis. Tanpa berkas, isi datanya secara manual.</p>
            )}
            {kemajuan !== null && (
              <p className="text-[#00296E] dark:text-[#38BDF8]">
                Membaca surat... <span aria-hidden="true">{kemajuan > 0 ? `${kemajuan}%` : ""}</span>
              </p>
            )}
            {gagalBaca && <p className="text-red-600 dark:text-red-400">Surat tidak bisa dibaca. Isi datanya secara manual.</p>}
          </div>
        </div>

        <div className={berkas ? "grid gap-5 lg:grid-cols-2" : ""}>
          {berkas && (
            <div className="min-w-0 lg:order-2 max-lg:[&_:is(iframe,div:has(>img))]:h-[40vh]!">
              <PratinjauBerkasSurat
                key={alamat}
                surat={{ jenis_surat: "masuk", nomor_urut: null, nomor_surat: "", file_url: alamat, file_name: berkas.name }}
              />
            </div>
          )}

          <div className="min-w-0 space-y-4">
            {teks("pengirim", "Instansi / Pihak Pengirim *", "Contoh: Badan Eksekutif Mahasiswa (BEM) ISB Atma Luhur")}
            {teks("nomor", "Nomor Surat Asal Dokumen *", "Contoh: 045/BEM-ISBAL/E/X/2026")}
            {teks("perihal", "Perihal Pokok Surat Masuk *", "Contoh: Undangan Pembukaan Pekan Olahraga & Seni Mahasiswa")}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {teks("tanggal", "Tanggal Surat Asal *")}
              <div>
                <label htmlFor="surat-masuk-diterima" className={LABEL}>
                  Tanggal Diterima Fisik/Email
                </label>
                <input id="surat-masuk-diterima" type="date" value={diterima} onChange={(e) => setDiterima(e.target.value)} className={INPUT} />
              </div>
              {kolom("kodeJenis", "Kategori Surat", (atribut) => (
                <select
                  {...atribut}
                  value={isian.nilai.kodeJenis}
                  onChange={(e) => ubah({ jenis: "ketik", kunci: "kodeJenis", nilai: e.target.value })}
                  className={INPUT}
                >
                  {KLASIFIKASI_SURAT_LIST.map((k) => (
                    <option key={k.kode} value={k.kode}>
                      {k.label}
                    </option>
                  ))}
                </select>
              ))}
              <div>
                <label htmlFor="surat-masuk-status" className={LABEL}>
                  Status Disposisi Awal
                </label>
                <select id="surat-masuk-status" value={status} onChange={(e) => setStatus(e.target.value as StatusSuratMasuk)} className={INPUT}>
                  <option value="belum_disposisi">Belum Disposisi</option>
                  <option value="didisposisi">Didisposisi</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="surat-masuk-catatan" className={LABEL}>
                Instruksi / Catatan Disposisi (Opsional)
              </label>
              <textarea
                id="surat-masuk-catatan"
                rows={2}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Diteruskan ke Departemen Humas untuk koordinasi delegasi..."
                className={INPUT}
              />
            </div>
          </div>
        </div>
      </form>
    </DashboardModal>
  );
}
