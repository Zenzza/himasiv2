"use client";

import { Fragment, useState, type ReactNode } from "react";
import { ArrowClockwise, Check } from "@phosphor-icons/react";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import type { Kabinet } from "@/lib/types/kabinet";
import { aturIuran, bayarIuran, batalkanKas, batalkanRiwayat, catatKas, imporRiwayat, imporTransaksi, unggahBukti } from "@/lib/supabase/kas";
import { bacaXlsx, barisKeTsv } from "@/lib/utils/baca-xlsx";
import {
  akhirTagih,
  angkaDariTeks,
  bulanLibur,
  NAMA_BULAN,
  buatCsv,
  daftarBulan,
  formatRupiah,
  geserBulan,
  KATEGORI_KAS,
  labelBulan,
  mulaiAnggota,
  parseImporRiwayat,
  parseImporTransaksi,
  sebelumSaldoAwal,
  labelTanggal,
  tanggalHariIni,
  type AnggotaKas,
  type JenisKas,
  type KasIuran,
  type KasPengaturan,
  type KasTransaksi,
  type MetodeKas,
} from "@/lib/utils/kas";
import { KELAS_BANTUAN, KELAS_INPUT, KELAS_LABEL, KELAS_TOMBOL, KELAS_TOMBOL_UTAMA } from "./gaya";

/** Sesudah tersimpan: audit, pesan, muat ulang. */
export type Selesai = (aksi: string, detail: string) => void;

interface KerangkaProps {
  judul: string;
  keterangan: string;
  labelSimpan: string;
  /** Wajib, karena semua aksi di sini mengubah catatan kas. */
  konfirmasi: { tanya: string; rincian: [string, string][]; catatan?: string };
  bisaSimpan?: boolean;
  onClose: () => void;
  /** Lempar Error bila gagal; isian dipertahankan. */
  onSimpan: () => Promise<void>;
  children: ReactNode;
}

function Kerangka({ judul, keterangan, labelSimpan, konfirmasi, bisaSimpan = true, onClose, onSimpan, children }: KerangkaProps) {
  const [menyimpan, setMenyimpan] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [bertanya, setBertanya] = useState(false);

  // Submit hanya membuka konfirmasi
  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    setGalat(null);
    setBertanya(true);
  };

  const simpan = async () => {
    setMenyimpan(true);
    setGalat(null);
    try {
      await onSimpan();
      onClose();
    } catch (err) {
      setGalat((err as Error).message);
      setBertanya(false);
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <>
    <DashboardModal
      open
      onClose={onClose}
      title={judul}
      subtitle={keterangan}
      size="xl"
      busy={menyimpan}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={menyimpan} className={KELAS_TOMBOL}>
            Tutup
          </button>
          <button type="submit" form="kas-form" disabled={menyimpan || !bisaSimpan} className={KELAS_TOMBOL_UTAMA}>
            {menyimpan ? <ArrowClockwise className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            {labelSimpan}
          </button>
        </>
      }
    >
      <form id="kas-form" onSubmit={kirim} className="space-y-4">
        {galat && (
          <p role="alert" className="p-3 text-xs border bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300">
            {galat}
          </p>
        )}
        {children}
      </form>
    </DashboardModal>
    <DashboardModal
      open={bertanya}
      onClose={() => setBertanya(false)}
      title={konfirmasi.tanya}
      variant="konfirmasi"
      size="md"
      busy={menyimpan}
      footer={
        <>
          <button type="button" onClick={() => setBertanya(false)} disabled={menyimpan} className={KELAS_TOMBOL}>
            Periksa lagi
          </button>
          <button type="button" onClick={simpan} disabled={menyimpan} className={KELAS_TOMBOL_UTAMA}>
            {menyimpan ? <ArrowClockwise className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Ya, {labelSimpan}
          </button>
        </>
      }
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
        {konfirmasi.rincian.map(([label, nilai]) => (
          <Fragment key={label}>
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="font-semibold text-slate-800 dark:text-slate-100 break-words">{nilai}</dd>
          </Fragment>
        ))}
      </dl>
      {konfirmasi.catatan && <p className="mt-3 text-xs text-amber-800 dark:text-amber-300">{konfirmasi.catatan}</p>}
    </DashboardModal>
    </>
  );
}

function IsianMetodeBukti({
  metode,
  onMetode,
  onFile,
}: {
  metode: MetodeKas;
  onMetode: (m: MetodeKas) => void;
  onFile: (f: File | null) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label htmlFor="kas-metode" className={KELAS_LABEL}>Metode</label>
        <select id="kas-metode" value={metode} onChange={(e) => onMetode(e.target.value as MetodeKas)} className={KELAS_INPUT}>
          <option value="tunai">Tunai</option>
          <option value="transfer">Transfer</option>
        </select>
      </div>
      <div>
        <label htmlFor="kas-bukti" className={KELAS_LABEL}>Foto nota atau bukti (opsional)</label>
        <input
          id="kas-bukti"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
          className={KELAS_INPUT}
        />
        <p className={KELAS_BANTUAN}>JPG, PNG, WEBP, atau PDF, maksimal 5 MB.</p>
      </div>
    </div>
  );
}

export function CatatModal({
  kabinet,
  jenis,
  adaSaldoAwal,
  onClose,
  onSelesai,
}: {
  kabinet: Kabinet;
  jenis: JenisKas;
  adaSaldoAwal: boolean;
  onClose: () => void;
  onSelesai: Selesai;
}) {
  const kategori = KATEGORI_KAS[jenis].filter((k) => k !== "Saldo Awal" || !adaSaldoAwal);
  const [x, setX] = useState({ tanggal: tanggalHariIni(), kategori: kategori[0], uraian: "", jumlah: "", pihak: "" });
  const [metode, setMetode] = useState<MetodeKas>("tunai");
  const [file, setFile] = useState<File | null>(null);
  const jumlah = angkaDariTeks(x.jumlah);
  const ubah = (k: keyof typeof x) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setX((lama) => ({ ...lama, [k]: e.target.value }));

  return (
    <Kerangka
      judul={jenis === "masuk" ? "Catat Kas Masuk" : "Catat Kas Keluar"}
      keterangan="Catatan tidak bisa diubah. Bila keliru, batalkan lalu catat ulang."
      labelSimpan="Simpan"
      konfirmasi={{
        tanya: jenis === "masuk" ? "Simpan kas masuk?" : "Simpan kas keluar?",
        rincian: [
          ["Jumlah", formatRupiah(jumlah)],
          ["Kategori", x.kategori],
          ["Uraian", x.uraian],
          ["Tanggal", x.tanggal ? labelTanggal(x.tanggal) : "-"],
          ["Metode", metode === "tunai" ? "Tunai" : "Transfer"],
          [jenis === "masuk" ? "Diterima dari" : "Dibayar kepada", x.pihak || "-"],
          ["Bukti", file?.name ?? "Tanpa bukti"],
        ],
        catatan: "Sesudah disimpan, catatan tidak bisa diubah. Hanya bisa dibatalkan.",
      }}
      onClose={onClose}
      onSimpan={async () => {
        const buktiPath = file ? await unggahBukti(kabinet.kode, file) : null;
        const t = await catatKas(kabinet.id, { ...x, jenis, jumlah, metode, buktiPath });
        onSelesai(`Mencatat ${t.nomor}`, `${t.kategori}: ${formatRupiah(t.jumlah)}, ${t.uraian}`);
      }}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="kas-tanggal" className={KELAS_LABEL}>Tanggal</label>
          <input id="kas-tanggal" type="date" required max={tanggalHariIni()} value={x.tanggal} onChange={ubah("tanggal")} className={KELAS_INPUT} />
        </div>
        <div>
          <label htmlFor="kas-kategori" className={KELAS_LABEL}>Kategori</label>
          <select id="kas-kategori" value={x.kategori} onChange={ubah("kategori")} className={KELAS_INPUT}>
            {kategori.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="kas-jumlah" className={KELAS_LABEL}>Jumlah (rupiah)</label>
        <input id="kas-jumlah" inputMode="numeric" required value={x.jumlah} onChange={ubah("jumlah")} placeholder="25000" className={KELAS_INPUT} />
        <p className={KELAS_BANTUAN}>{jumlah ? formatRupiah(jumlah) : "Ketik angka saja."}</p>
      </div>
      <div>
        <label htmlFor="kas-uraian" className={KELAS_LABEL}>Uraian</label>
        <input id="kas-uraian" required minLength={3} maxLength={300} value={x.uraian} onChange={ubah("uraian")} className={KELAS_INPUT} />
      </div>
      <div>
        <label htmlFor="kas-pihak" className={KELAS_LABEL}>{jenis === "masuk" ? "Diterima dari (opsional)" : "Dibayar kepada (opsional)"}</label>
        <input id="kas-pihak" maxLength={120} value={x.pihak} onChange={ubah("pihak")} className={KELAS_INPUT} />
      </div>
      <IsianMetodeBukti metode={metode} onMetode={setMetode} onFile={setFile} />
    </Kerangka>
  );
}

export function BayarModal({
  kabinet,
  anggota,
  pengaturan,
  iuran,
  onClose,
  onSelesai,
}: {
  kabinet: Kabinet;
  anggota: AnggotaKas;
  pengaturan: KasPengaturan;
  iuran: KasIuran[];
  onClose: () => void;
  onSelesai: Selesai;
}) {
  const bulanIni = tanggalHariIni().slice(0, 7);
  const lunas = new Set(iuran.filter((i) => i.pengurus_id === anggota.id && !i.batal).map((i) => i.periode));
  const akhir = akhirTagih(anggota, kabinet.ditutup_pada);
  const batas = akhir && akhir < geserBulan(bulanIni, 12) ? akhir : geserBulan(bulanIni, 12);
  const belum = daftarBulan(mulaiAnggota(pengaturan, anggota), batas).filter(
    (b) => !lunas.has(b) && !bulanLibur(b, pengaturan.bulan_libur)
  );
  // Sengaja tanpa centang awal: hanya bulan yang dipilih yang lunas
  const [pilih, setPilih] = useState<string[]>([]);
  const [tanggal, setTanggal] = useState(tanggalHariIni());
  const [metode, setMetode] = useState<MetodeKas>("tunai");
  const [file, setFile] = useState<File | null>(null);
  const total = pilih.length * pengaturan.nominal_iuran;

  return (
    <Kerangka
      judul={`Bayar Iuran: ${anggota.nama}`}
      keterangan={`${anggota.nim} · ${formatRupiah(pengaturan.nominal_iuran)} per bulan`}
      labelSimpan={`Terima ${formatRupiah(total)}`}
      konfirmasi={{
        tanya: "Terima iuran ini?",
        rincian: [
          ["Anggota", anggota.nama],
          ["Bulan", pilih.map(labelBulan).join(", ")],
          ["Total", formatRupiah(total)],
          ["Tanggal", tanggal ? labelTanggal(tanggal) : "-"],
          ["Metode", metode === "tunai" ? "Tunai" : "Transfer"],
          ["Bukti", file?.name ?? "Tanpa bukti"],
        ],
        catatan: "Bulan di atas akan ditandai lunas dan saldo bertambah.",
      }}
      bisaSimpan={pilih.length > 0 && pilih.length <= 36}
      onClose={onClose}
      onSimpan={async () => {
        const buktiPath = file ? await unggahBukti(kabinet.kode, file) : null;
        const t = await bayarIuran(kabinet.id, anggota.id, pilih, tanggal, metode, buktiPath);
        onSelesai(`Menerima iuran ${anggota.nama} (${t.nomor})`, `${pilih.length} bulan, ${formatRupiah(t.jumlah)}`);
      }}
    >
      <fieldset>
        <legend className={KELAS_LABEL}>Bulan yang dibayar</legend>
        {belum.length === 0 ? (
          <p className={KELAS_BANTUAN}>{akhir ? "Semua tagihan sampai bulan terakhir sudah lunas." : "Semua bulan sampai 12 bulan ke depan sudah lunas."}</p>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {[...new Set(belum.map((b) => b.slice(0, 4)))].map((tahun) => {
              const judul = tahun > bulanIni.slice(0, 4) ? `${tahun} (bayar di muka)` : tahun;
              return (
                <div key={tahun} role="group" aria-label={judul}>
                  <p className="mb-1 text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{judul}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {belum.filter((b) => b.startsWith(tahun)).map((b) => (
                      <label key={b} className="flex items-center gap-2 px-2 py-1.5 max-lg:min-h-10 border border-slate-200 dark:border-white/10 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pilih.includes(b)}
                          onChange={(e) => setPilih((lama) => (e.target.checked ? [...lama, b].sort() : lama.filter((x) => x !== b)))}
                        />
                        <span className={b < bulanIni ? "text-rose-600 dark:text-rose-400 font-semibold" : ""}>{labelBulan(b)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </fieldset>
      <div>
        <label htmlFor="kas-tanggal-bayar" className={KELAS_LABEL}>Tanggal diterima</label>
        <input id="kas-tanggal-bayar" type="date" required max={tanggalHariIni()} value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={KELAS_INPUT} />
      </div>
      <IsianMetodeBukti metode={metode} onMetode={setMetode} onFile={setFile} />
    </Kerangka>
  );
}

export function AturModal({
  kabinet,
  pengaturan,
  onClose,
  onSelesai,
}: {
  kabinet: Kabinet;
  pengaturan: KasPengaturan | null;
  onClose: () => void;
  onSelesai: Selesai;
}) {
  const [nominal, setNominal] = useState(pengaturan ? String(pengaturan.nominal_iuran) : "");
  const [mulai, setMulai] = useState(pengaturan?.mulai_periode ?? tanggalHariIni().slice(0, 7));
  // Bawaan: libur semester Juli sampai September
  const [libur, setLibur] = useState<number[]>(pengaturan?.bulan_libur ?? [7, 8, 9]);
  const angka = angkaDariTeks(nominal);

  return (
    <Kerangka
      judul="Atur Iuran"
      keterangan="Berlaku untuk tagihan berikutnya. Pembayaran yang sudah tercatat tidak berubah."
      labelSimpan="Simpan"
      konfirmasi={{
        tanya: "Ubah pengaturan iuran?",
        rincian: [
          ["Iuran per bulan", formatRupiah(angka)],
          ["Mulai ditagih", mulai ? labelBulan(mulai) : "-"],
          ["Bulan libur", libur.map((n) => NAMA_BULAN[n - 1]).join(", ") || "Tidak ada"],
        ],
        catatan: "Tunggakan semua anggota dihitung ulang dengan pengaturan ini.",
      }}
      onClose={onClose}
      onSimpan={async () => {
        await aturIuran(kabinet.id, angka, mulai, libur, pengaturan?.bulan_libur ?? []);
        const teksLibur = libur.length ? `, libur ${libur.map((n) => NAMA_BULAN[n - 1]).join(", ")}` : "";
        onSelesai("Mengubah pengaturan iuran", `${formatRupiah(angka)} per bulan, mulai ${labelBulan(mulai)}${teksLibur}`);
      }}
    >
      <div>
        <label htmlFor="kas-nominal" className={KELAS_LABEL}>Iuran per bulan (rupiah)</label>
        <input id="kas-nominal" inputMode="numeric" required value={nominal} onChange={(e) => setNominal(e.target.value)} className={KELAS_INPUT} />
        <p className={KELAS_BANTUAN}>{angka ? formatRupiah(angka) : "Ketik angka saja."}</p>
      </div>
      <div>
        <label htmlFor="kas-mulai" className={KELAS_LABEL}>Bulan mulai ditagih</label>
        <input id="kas-mulai" type="month" required min="2020-01" value={mulai} onChange={(e) => setMulai(e.target.value)} className={KELAS_INPUT} />
        <p className={KELAS_BANTUAN}>
          {pengaturan
            ? "Anggota yang ditambahkan setelah iuran pertama diatur ditagih mulai bulan bergabung."
            : "Semua anggota yang sudah terdaftar ditagih sejak bulan ini. Yang ditambahkan sesudahnya ditagih mulai bulan bergabung."}
        </p>
      </div>
      <fieldset>
        <legend className={KELAS_LABEL}>Bulan libur (tidak ditagih setiap tahun)</legend>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {NAMA_BULAN.map((nama, i) => (
            <label key={nama} className="flex items-center gap-2 px-2 py-1.5 max-lg:min-h-10 border border-slate-200 dark:border-white/10 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={libur.includes(i + 1)}
                onChange={(e) => setLibur((lama) => (e.target.checked ? [...lama, i + 1].sort((a, b) => a - b) : lama.filter((x) => x !== i + 1)))}
              />
              {nama}
            </label>
          ))}
        </div>
      </fieldset>
    </Kerangka>
  );
}

export function BatalModal({
  target,
  onClose,
  onSelesai,
}: {
  target: { id: string; label: string; riwayat: boolean; catatan?: string };
  onClose: () => void;
  onSelesai: Selesai;
}) {
  const [alasan, setAlasan] = useState("");
  return (
    <Kerangka
      judul="Batalkan Catatan"
      keterangan={target.label}
      labelSimpan="Batalkan Catatan"
      konfirmasi={{
        tanya: "Batalkan catatan ini?",
        rincian: [
          ["Catatan", target.label],
          ["Alasan", alasan.trim()],
        ],
        catatan: `${target.catatan ? `${target.catatan} ` : ""}Pembatalan tidak bisa diurungkan.`,
      }}
      bisaSimpan={alasan.trim().length >= 5}
      onClose={onClose}
      onSimpan={async () => {
        await (target.riwayat ? batalkanRiwayat : batalkanKas)(target.id, alasan);
        onSelesai(`Membatalkan ${target.label}`, `Alasan: ${alasan.trim()}`);
      }}
    >
      {target.catatan && (
        <p className="p-3 text-xs border bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-300">
          {target.catatan}
        </p>
      )}
      <div>
        <label htmlFor="kas-alasan" className={KELAS_LABEL}>Alasan pembatalan</label>
        <textarea id="kas-alasan" rows={3} required minLength={5} maxLength={300} value={alasan} onChange={(e) => setAlasan(e.target.value)} className={KELAS_INPUT} />
        <p className={KELAS_BANTUAN}>Catatan tetap tersimpan dan ditandai batal. Tidak bisa diaktifkan lagi.</p>
      </div>
    </Kerangka>
  );
}

function PilihBerkas({ id, onTeks }: { id: string; onTeks: (teks: string) => void }) {
  const [galat, setGalat] = useState<string | null>(null);
  return (
    <div>
      <label htmlFor={id} className={KELAS_LABEL}>Berkas Excel (.xlsx) atau CSV</label>
      <input
        id={id}
        type="file"
        accept=".xlsx,.csv,.txt,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={async (e) => {
          const berkas = e.target.files?.[0];
          // Dikosongkan agar berkas yang sama bisa dipilih lagi
          e.target.value = "";
          if (!berkas) return;
          setGalat(null);
          try {
            if (berkas.size > 5 * 1024 * 1024) throw new Error("Berkas maksimal 5 MB.");
            onTeks(
              /\.xlsx?$/i.test(berkas.name)
                ? barisKeTsv(await bacaXlsx(new Uint8Array(await berkas.arrayBuffer())))
                : await berkas.text()
            );
          } catch (err) {
            setGalat((err as Error).message);
          }
        }}
        className={KELAS_INPUT}
      />
      <p className={KELAS_BANTUAN}>Untuk Excel, yang dibaca hanya lembar pertama.</p>
      {galat && <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">{galat}</p>}
    </div>
  );
}

function DaftarSalah({ salah }: { salah: { baris: number; alasan: string }[] }) {
  if (!salah.length) return null;
  return (
    <>
      <ul className="max-h-28 overflow-y-auto text-rose-700 dark:text-rose-400 space-y-0.5">
        {salah.map((s, i) => (
          <li key={i}>Baris {s.baris}: {s.alasan}</li>
        ))}
      </ul>
      <p className={KELAS_BANTUAN}>Perbaiki semua baris bermasalah dulu. Tidak ada yang disimpan sebagian.</p>
    </>
  );
}

export function ImporTransaksiModal({
  kabinet,
  transaksi,
  saldo,
  onClose,
  onSelesai,
}: {
  kabinet: Kabinet;
  transaksi: KasTransaksi[];
  saldo: number;
  onClose: () => void;
  onSelesai: Selesai;
}) {
  const [teks, setTeks] = useState("");
  const [pakaiSaldoAwal, setPakaiSaldoAwal] = useState(true);
  const berkas = parseImporTransaksi(teks, tanggalHariIni());
  const { salah, peringatan } = berkas;
  // Belum ada Saldo Awal: hitung dari kolom TOTAL berkas
  const bisaSaldoAwal =
    berkas.saldoAwal !== null &&
    berkas.saldoAwal > 0 &&
    berkas.valid.length > 0 &&
    !berkas.valid.some((v) => v.kategori === "Saldo Awal") &&
    !transaksi.some((t) => !t.dibatalkan_pada && t.kategori === "Saldo Awal");
  const valid =
    bisaSaldoAwal && pakaiSaldoAwal
      ? [
          {
            tanggal: berkas.valid.map((v) => v.tanggal).sort()[0],
            jenis: "masuk" as const,
            kategori: "Saldo Awal",
            uraian: "Saldo awal dari berkas",
            jumlah: berkas.saldoAwal as number,
            metode: "tunai" as const,
            pihak: "",
          },
          ...berkas.valid,
        ]
      : berkas.valid;
  const kunci = (t: { tanggal: string; jenis: string; jumlah: number; uraian: string }) => `${t.tanggal}|${t.jenis}|${t.jumlah}|${t.uraian}`;
  // Sama dengan database: yang persis sama dilewati
  const sudahAda = new Set(transaksi.filter((t) => !t.dibatalkan_pada).map(kunci));
  const baru = valid.filter((v) => !sudahAda.has(kunci(v)));
  const sesudah = saldo + baru.reduce((n, v) => n + (v.jenis === "masuk" ? v.jumlah : -v.jumlah), 0);
  const saldoAwalGanda =
    baru.filter((v) => v.kategori === "Saldo Awal").length + transaksi.filter((t) => !t.dibatalkan_pada && t.kategori === "Saldo Awal").length > 1;
  const terlaluLama = sebelumSaldoAwal(baru, transaksi);
  const halangan = saldoAwalGanda
    ? "Saldo awal hanya boleh satu. Hapus baris Saldo Awal dari berkas, atau batalkan yang lama."
    : terlaluLama
      ? `Ada transaksi sebelum Saldo Awal (${terlaluLama}), padahal Saldo Awal sudah memuat uang itu. Batalkan Saldo Awal, lalu catat ulang sebesar kas sebelum transaksi pertama, bertanggal paling lambat hari transaksi itu.`
      : sesudah < 0
      ? "Saldo akan menjadi minus. Periksa apakah saldo awal atau kas masuk belum ikut."
      : null;

  const unduhContoh = () => {
    const csv = buatCsv([
      ["Tanggal", "Uraian", "Kategori", "Masuk", "Keluar", "Metode", "Pihak"],
      [tanggalHariIni(), "Sponsor seminar", "Sponsor", 500000, "", "transfer", "PT Contoh"],
      [tanggalHariIni(), "Konsumsi rapat", "Konsumsi", "", 75000, "tunai", ""],
    ]);
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "contoh-impor-kas.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Kerangka
      judul="Impor Transaksi Kas"
      keterangan="Impor ini mengubah saldo. Semua baris tersimpan sekaligus atau tidak sama sekali."
      labelSimpan={`Simpan ${baru.length} transaksi`}
      konfirmasi={{
        tanya: "Impor transaksi ini?",
        rincian: [
          ["Transaksi baru", String(baru.length)],
          ["Saldo sekarang", formatRupiah(saldo)],
          ["Saldo menjadi", formatRupiah(sesudah)],
          ["Perlu diperiksa", peringatan.length ? `${peringatan.length} peringatan` : "Tidak ada"],
        ],
        catatan: "Transaksi yang sudah masuk hanya bisa dibatalkan satu per satu.",
      }}
      bisaSimpan={baru.length > 0 && salah.length === 0 && !halangan}
      onClose={onClose}
      onSimpan={async () => {
        const h = await imporTransaksi(kabinet.id, valid);
        onSelesai("Mengimpor transaksi kas", `${h.tersimpan} transaksi disimpan, ${h.dilewati} sudah ada sebelumnya`);
      }}
    >
      <p className="p-3 text-xs border bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200">
        Jangan hitung uang yang sama dua kali. Bila Saldo Awal sudah memuat uang dari transaksi lama, batalkan Saldo Awal itu lalu
        catat jumlah kas sebelum transaksi pertama di berkas Anda.
      </p>
      <PilihBerkas id="kas-berkas-transaksi" onTeks={setTeks} />
      <div>
        <label htmlFor="kas-teks-transaksi" className={KELAS_LABEL}>Atau tempel dari Excel</label>
        <textarea
          id="kas-teks-transaksi"
          rows={5}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder={"Tanggal\tUraian\tMasuk\tKeluar\n05/09/2026\tSponsor seminar\t500000\t"}
          className={`${KELAS_INPUT} font-mono`}
        />
        <p className={KELAS_BANTUAN}>
          Kolom wajib: tanggal, uraian, lalu masuk dan keluar (atau jenis dan jumlah). Opsional: kategori, metode, pihak. Baris berkategori Iuran hanya menambah saldo; untuk menandai bulan lunas pakai Impor
          Riwayat di tab Iuran.{" "}
          <button type="button" onClick={unduhContoh} className="underline text-[#00296E] dark:text-[#38BDF8] cursor-pointer">
            Unduh contoh CSV
          </button>
        </p>
      </div>
      {teks.trim() && (
        <div role="status" className="text-xs space-y-2">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            {baru.length} baru, {valid.length - baru.length} sudah ada (dilewati), {salah.length} baris bermasalah.
          </p>
          {bisaSaldoAwal && (
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={pakaiSaldoAwal} onChange={(e) => setPakaiSaldoAwal(e.target.checked)} className="mt-0.5" />
              <span>
                Tambahkan Saldo Awal <strong>{formatRupiah(berkas.saldoAwal as number)}</strong>, dihitung dari kolom TOTAL baris pertama.
              </span>
            </label>
          )}
          <p className="text-slate-600 dark:text-slate-400">
            Saldo {formatRupiah(saldo)} menjadi <strong>{formatRupiah(sesudah)}</strong>.
            {berkas.saldoBerkas !== null && ` Saldo terakhir menurut berkas: ${formatRupiah(berkas.saldoBerkas)}.`}
          </p>
          {peringatan.length > 0 && (
            <div className="p-2 border bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200">
              <p className="font-semibold">Periksa sebelum menyimpan ({peringatan.length}):</p>
              <ul className="max-h-32 overflow-y-auto space-y-0.5">
                {peringatan.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          {halangan && <p role="alert" className="text-rose-700 dark:text-rose-400">{halangan}</p>}
          <DaftarSalah salah={salah} />
          {baru.length > 0 && (
            <ul className="max-h-32 overflow-y-auto font-mono text-slate-600 dark:text-slate-400">
              {baru.map((v, i) => (
                <li key={i}>
                  {labelTanggal(v.tanggal)} · {v.jenis === "masuk" ? "+" : "-"}{formatRupiah(v.jumlah)} · {v.kategori} · {v.uraian}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Kerangka>
  );
}

export function ImporModal({
  kabinet,
  anggota,
  nominal,
  onClose,
  onSelesai,
}: {
  kabinet: Kabinet;
  anggota: AnggotaKas[];
  nominal: number;
  onClose: () => void;
  onSelesai: Selesai;
}) {
  const [teks, setTeks] = useState("");
  const [tahunPilih, setTahunPilih] = useState<number | undefined>(undefined);
  const [petaNama, setPetaNama] = useState<Record<string, string>>({});
  const { valid, salah, takCocok, mirip, kurang, tahun } = parseImporRiwayat(teks, anggota, nominal, { tahun: tahunPilih, petaNama });
  const namaPilihan = Object.keys(petaNama);

  return (
    <Kerangka
      judul="Impor Riwayat Iuran"
      keterangan="Hanya menandai bulan lunas. Saldo tidak bertambah, karena uangnya sudah termasuk saldo awal."
      labelSimpan={`Simpan ${valid.length} data`}
      konfirmasi={{
        tanya: "Impor riwayat iuran?",
        rincian: [
          ["Bulan ditandai lunas", String(valid.length)],
          ["Anggota", String(new Set(valid.map((v) => v.pengurus_id)).size)],
          ["Saldo", "Tidak berubah"],
          ["Dibayar sebagian", kurang.length ? `${kurang.length} (tidak diimpor)` : "Tidak ada"],
        ],
        catatan: "Tanda lunas yang keliru hanya bisa dibatalkan satu per satu.",
      }}
      bisaSimpan={valid.length > 0 && salah.length === 0 && takCocok.length === 0}
      onClose={onClose}
      onSimpan={async () => {
        const h = await imporRiwayat(kabinet.id, valid);
        onSelesai("Mengimpor riwayat iuran", `${h.tersimpan} bulan ditandai lunas, ${h.dilewati} sudah lunas sebelumnya`);
      }}
    >
      <PilihBerkas id="kas-berkas-impor" onTeks={setTeks} />
      <div>
        <label htmlFor="kas-teks-impor" className={KELAS_LABEL}>Atau tempel dari Excel</label>
        <textarea
          id="kas-teks-impor"
          rows={6}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder={"Nama\tJAN\tFEB\tMAR\nBudi Santoso\tRp10,000\tRp10,000\t"}
          className={`${KELAS_INPUT} font-mono`}
        />
        <p className={KELAS_BANTUAN}>
          Tabel dengan kolom Nama atau NIM dan bulan ke samping (sel berisi jumlah, &quot;lunas&quot;, atau ✓). Judul di atas tabel
          dan baris TOTAL dilewati. Bisa juga satu baris per bulan: NIM, bulan, jumlah.
        </p>
      </div>
      {teks.trim() && (
        <div role="status" className="text-xs space-y-2">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            {valid.length} siap disimpan, {salah.length} baris bermasalah, {takCocok.length} nama belum dicocokkan.
          </p>
          {tahun !== null && (
            <label className="flex items-center gap-2">
              Bulan di berkas tidak bertahun. Tahun:
              <input
                type="number"
                min={2020}
                max={2100}
                value={tahunPilih ?? tahun}
                onChange={(e) => setTahunPilih(Number(e.target.value) || undefined)}
                className={`${KELAS_INPUT} !w-24`}
              />
            </label>
          )}
          {(takCocok.length > 0 || namaPilihan.length > 0) && (
            <fieldset className="space-y-1.5">
              <legend className="font-semibold text-slate-700 dark:text-slate-300">Nama yang tidak ditemukan: pilih anggotanya</legend>
              {[...namaPilihan, ...takCocok.map((t) => t.nama).filter((n) => !petaNama[n])].map((nama) => (
                <label key={nama} className="grid grid-cols-1 sm:grid-cols-2 items-center gap-1">
                  <span className="break-words">{nama}</span>
                  <select
                    value={petaNama[nama] ?? ""}
                    onChange={(e) => setPetaNama((lama) => ({ ...lama, [nama]: e.target.value }))}
                    className={KELAS_INPUT}
                  >
                    <option value="">Pilih...</option>
                    <option value="lewati">Lewati (tidak diimpor)</option>
                    {anggota.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nama} ({a.nim})
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </fieldset>
          )}
          {mirip.length > 0 && (
            <div className="text-slate-600 dark:text-slate-400">
              <p className="font-semibold">Dicocokkan walau penulisannya berbeda, periksa:</p>
              <ul>
                {mirip.map((m) => (
                  <li key={m.dari}>{m.dari} → {m.ke}</li>
                ))}
              </ul>
            </div>
          )}
          {kurang.length > 0 && (
            <div className="p-2 border bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200">
              <p className="font-semibold">Baru dibayar sebagian, tidak ditandai lunas:</p>
              <ul>
                {kurang.map((x) => (
                  <li key={`${x.nama}${x.periode}`}>{x.nama} · {labelBulan(x.periode)} · {formatRupiah(x.jumlah)}</li>
                ))}
              </ul>
            </div>
          )}
          <DaftarSalah salah={salah} />
          {valid.length > 0 && (
            <ul className="max-h-32 overflow-y-auto font-mono text-slate-600 dark:text-slate-400">
              {valid.map((v) => (
                <li key={`${v.pengurus_id}${v.periode}`}>
                  {v.nama} · {labelBulan(v.periode)} · {formatRupiah(v.jumlah)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Kerangka>
  );
}
