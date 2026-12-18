"use client";

import { useState } from "react";
import { GearSix, UploadSimple } from "@phosphor-icons/react";
import {
  akhirTagih,
  bulanLibur,
  daftarBulan,
  formatRupiah,
  labelBulan,
  mulaiAnggota,
  tanggalHariIni,
  tunggakan,
  type AnggotaKas,
  type KasIuran,
  type KasPengaturan,
} from "@/lib/utils/kas";
import { KELAS_INPUT, KELAS_KOTAK, KELAS_TD, KELAS_TH, KELAS_TOMBOL, KELAS_TOMBOL_UTAMA } from "./gaya";
import TabelLaporan from "./tabel-laporan";

const LENCANA = "ml-2 px-1.5 py-0.5 text-[10px] font-sans font-semibold border border-slate-300 dark:border-white/20 text-slate-600 dark:text-slate-300";

interface Props {
  anggota: AnggotaKas[];
  iuran: KasIuran[];
  pengaturan: KasPengaturan | null;
  onAtur: () => void;
  onImpor: () => void;
  onBayar: (a: AnggotaKas) => void;
  onBatalIuran: (i: KasIuran) => void;
  /** Kabinet ditutup: atur iuran dan impor riwayat dimatikan; pelunasan tetap bisa. */
  tertutup?: boolean;
  /** Waktu penutupan kabinet: tagihan berhenti di bulan itu. */
  ditutupPada?: string | null;
}

export default function IuranTab({ anggota, iuran, pengaturan, onAtur, onImpor, onBayar, onBatalIuran, tertutup = false, ditutupPada = null }: Props) {
  const bulanIni = tanggalHariIni().slice(0, 7);
  const [tahun, setTahun] = useState(bulanIni.slice(0, 4));
  const [cari, setCari] = useState("");
  const [tampilan, setTampilan] = useState<"status" | "tabel">("status");

  if (!pengaturan) {
    return (
      <div className={`${KELAS_KOTAK} p-6 text-center space-y-3`}>
        <p className="text-xs text-slate-600 dark:text-slate-400">Isi nominal dan bulan mulai iuran sebelum menerima pembayaran.</p>
        <button type="button" onClick={onAtur} disabled={tertutup} className={KELAS_TOMBOL_UTAMA}>
          <GearSix className="w-3.5 h-3.5" /> Atur Iuran
        </button>
      </div>
    );
  }

  const bulanTahun = daftarBulan(`${tahun}-01`, `${tahun}-12`);
  const daftarTahun = daftarBulan(pengaturan.mulai_periode, `${Number(bulanIni.slice(0, 4)) + 1}-01`)
    .map((b) => b.slice(0, 4))
    .filter((t, i, semua) => semua.indexOf(t) === i);

  const baris = anggota
    .filter((a) => `${a.nama} ${a.nim}`.toLowerCase().includes(cari.trim().toLowerCase()))
    .map((a) => {
      const milik = iuran.filter((i) => i.pengurus_id === a.id && !i.batal);
      const mulai = mulaiAnggota(pengaturan, a);
      const akhir = akhirTagih(a, ditutupPada);
      return {
        a,
        mulai,
        akhir,
        lunas: new Map(milik.map((i) => [i.periode, i])),
        nunggak: tunggakan(mulai, milik.map((i) => i.periode), bulanIni, pengaturan.bulan_libur, akhir),
      };
    });

  const sel = (b: (typeof baris)[number], bulan: string) => {
    const bayar = b.lunas.get(bulan);
    if (bayar) {
      return (
        <button type="button" onClick={() => onBatalIuran(bayar)} className="w-full font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer" title={`Lunas ${formatRupiah(bayar.jumlah)}. Klik untuk membatalkan bila keliru.`} aria-label={`Batalkan lunas ${b.a.nama} ${labelBulan(bulan)}`}>✓</button>
      );
    }
    if (bulanLibur(bulan, pengaturan.bulan_libur)) return <span className="text-[10px] font-mono text-slate-400" title="Libur iuran">L</span>;
    if (bulan >= b.mulai && bulan <= bulanIni && (!b.akhir || bulan <= b.akhir)) return <span className="font-bold text-rose-500" title="Belum dibayar">✗</span>;
    return <span className="text-slate-300 dark:text-slate-600">·</span>;
  };

  const lencana = (b: (typeof baris)[number]) => (
    <>
      {b.a.keanggotaan === "baru" && <span className={LENCANA}>Baru, mulai {labelBulan(b.mulai)}</span>}
      {!b.a.is_active && <span className={LENCANA}>Demisioner</span>}
    </>
  );

  const ringkas = (b: (typeof baris)[number]) =>
    b.nunggak.length ? (
      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
        {formatRupiah(b.nunggak.length * pengaturan.nominal_iuran)} ({b.nunggak.length} bln)
      </span>
    ) : (
      <span className="text-emerald-600 dark:text-emerald-400">Tidak ada</span>
    );

  return (
    <div className="space-y-3">
      <div className={`${KELAS_KOTAK} p-3 flex flex-col md:flex-row md:items-center gap-3`}>
        <input type="search" aria-label="Cari anggota" placeholder="Cari nama atau NIM..." value={cari} onChange={(e) => setCari(e.target.value)} className={`${KELAS_INPUT} md:flex-1`} />
        <select aria-label="Tahun iuran" value={tahun} onChange={(e) => setTahun(e.target.value)} className={`${KELAS_INPUT} md:w-28`}>
          {daftarTahun.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <div role="group" aria-label="Tampilan iuran" className="flex">
          {(["status", "tabel"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={tampilan === t} onClick={() => setTampilan(t)} className={`${KELAS_TOMBOL} flex-1 ${tampilan === t ? "!bg-[#00296E] !text-white" : ""}`}>
              {t === "status" ? "Status" : "Tabel"}
            </button>
          ))}
        </div>
        <button type="button" onClick={onImpor} disabled={tertutup} className={KELAS_TOMBOL}>
          <UploadSimple className="w-3.5 h-3.5" /> Impor Riwayat (Excel/CSV)
        </button>
        <button type="button" onClick={onAtur} disabled={tertutup} className={KELAS_TOMBOL}>
          <GearSix className="w-3.5 h-3.5" /> {formatRupiah(pengaturan.nominal_iuran)}/bln
        </button>
      </div>

      {anggota.length === 0 && <p className={`${KELAS_KOTAK} p-6 text-center text-xs text-slate-500`}>Belum ada data pengurus. Tambahkan lewat menu Kartu QR.</p>}

      {tampilan === "tabel" ? (
        <TabelLaporan tahun={tahun} bulan={bulanTahun} libur={pengaturan.bulan_libur} baris={baris} />
      ) : (
        <>
      <div className={`${KELAS_KOTAK} lg:hidden divide-y divide-[#00296E]/10 dark:divide-white/5`}>
        {baris.map((b) => (
          <div key={b.a.id} className="p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-xs text-slate-800 dark:text-slate-200 break-words">{b.a.nama}</p>
                <p className="text-[11px] font-mono text-slate-500">{b.a.nim}{lencana(b)}</p>
                <p className="text-[11px] mt-1">Tunggakan: {ringkas(b)}</p>
              </div>
              <button type="button" onClick={() => onBayar(b.a)} className={KELAS_TOMBOL}>Bayar</button>
            </div>
            <dl className="grid grid-cols-6 gap-1 text-center text-[10px] font-mono">
              {bulanTahun.map((bulan) => (
                <div key={bulan} className="border border-slate-200 dark:border-white/10 py-1">
                  <dt className="text-slate-400">{labelBulan(bulan).slice(0, 3)}</dt>
                  <dd>{sel(b, bulan)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      <div className={`${KELAS_KOTAK} hidden lg:block overflow-x-auto`}>
        <table className="w-full">
          <thead className="border-b border-[#00296E]/15 dark:border-white/10">
            <tr>
              <th className={KELAS_TH}>Anggota</th>
              {bulanTahun.map((b) => (
                <th key={b} className={`${KELAS_TH} text-center px-1`}>{labelBulan(b).slice(0, 3)}</th>
              ))}
              <th className={`${KELAS_TH} text-right`}>Tunggakan</th>
              <th className={KELAS_TH}><span className="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/5">
            {baris.map((b) => (
              <tr key={b.a.id}>
                <td className={KELAS_TD}>
                  <span className="font-semibold">{b.a.nama}</span>
                  <span className="block text-[11px] font-mono text-slate-500">{b.a.nim}{lencana(b)}</span>
                </td>
                {bulanTahun.map((bulan) => (
                  <td key={bulan} className={`${KELAS_TD} text-center px-1`}>{sel(b, bulan)}</td>
                ))}
                <td className={`${KELAS_TD} text-right whitespace-nowrap`}>{ringkas(b)}</td>
                <td className={`${KELAS_TD} text-right`}>
                  <button type="button" onClick={() => onBayar(b.a)} className={KELAS_TOMBOL}>Bayar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">✓ lunas · ✗ belum dibayar · L libur · titik = belum waktunya. Salah input? Klik ✓ untuk membatalkan.</p>
        </>
      )}
    </div>
  );
}
