"use client";

import { useState } from "react";
import { DownloadSimple, Printer } from "@phosphor-icons/react";
import type { Kabinet } from "@/lib/types/kabinet";
import { buatCsv, formatRupiah, labelBulan, ringkasKas, tanggalHariIni, type AnggotaKas, type KasTransaksi } from "@/lib/utils/kas";
import { KELAS_INPUT, KELAS_KOTAK, KELAS_LABEL, KELAS_TOMBOL, KELAS_TOMBOL_UTAMA } from "./gaya";

interface Props {
  kabinet: Kabinet;
  transaksi: KasTransaksi[];
  anggota: AnggotaKas[];
}

export default function LaporanTab({ kabinet, transaksi, anggota }: Props) {
  const bulanIni = tanggalHariIni().slice(0, 7);
  const [dari, setDari] = useState(`${bulanIni.slice(0, 4)}-01`);
  const [sampai, setSampai] = useState(bulanIni);
  const menurutJabatan = (pola: RegExp) => anggota.find((a) => pola.test(a.jabatan.toUpperCase()))?.nama ?? "";
  const [ketua, setKetua] = useState(() => menurutJabatan(/^KETUA( UMUM| HIMPUNAN| HIMASI)?$/));
  const [bendahara, setBendahara] = useState(() => menurutJabatan(/^BENDAHARA/));

  const r = ringkasKas(transaksi, dari, sampai);
  const periode = dari === sampai ? labelBulan(dari) : `${labelBulan(dari)} s.d. ${labelBulan(sampai)}`;

  const unduh = () => {
    const csv = buatCsv([
      ["Nomor", "Tanggal", "Jenis", "Kategori", "Uraian", "Pihak", "Metode", "Masuk", "Keluar"],
      ["", "", "", "", "Saldo awal periode", "", "", r.saldoAwal, ""],
      ...r.baris.map((t) => [
        t.nomor, t.tanggal, t.jenis, t.kategori, t.uraian, t.pihak ?? "", t.metode,
        t.jenis === "masuk" ? t.jumlah : "", t.jenis === "keluar" ? t.jumlah : "",
      ]),
      ["", "", "", "", "Total", "", "", r.masuk, r.keluar],
      ["", "", "", "", "Saldo akhir", "", "", r.saldoAkhir, ""],
    ]);
    // BOM agar Excel membaca UTF-8
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `kas-himasi-${kabinet.kode}-${dari}-sd-${sampai}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const baris = (label: string, nilai: number, tebal = false) => (
    <tr className={tebal ? "font-bold border-t border-slate-400" : ""}>
      <td className="py-1">{label}</td>
      <td className="py-1 text-right font-mono">{formatRupiah(nilai)}</td>
    </tr>
  );

  return (
    <div className="space-y-3">
      <div className={`${KELAS_KOTAK} p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end print:hidden no-print`}>
        <div>
          <label htmlFor="lap-dari" className={KELAS_LABEL}>Dari bulan</label>
          <input id="lap-dari" type="month" value={dari} max={sampai} onChange={(e) => e.target.value && setDari(e.target.value)} className={KELAS_INPUT} />
        </div>
        <div>
          <label htmlFor="lap-sampai" className={KELAS_LABEL}>Sampai bulan</label>
          <input id="lap-sampai" type="month" value={sampai} min={dari} onChange={(e) => e.target.value && setSampai(e.target.value)} className={KELAS_INPUT} />
        </div>
        <div>
          <label htmlFor="lap-ketua" className={KELAS_LABEL}>Nama Ketua</label>
          <input id="lap-ketua" value={ketua} onChange={(e) => setKetua(e.target.value)} className={KELAS_INPUT} />
        </div>
        <div>
          <label htmlFor="lap-bendahara" className={KELAS_LABEL}>Nama Bendahara</label>
          <input id="lap-bendahara" value={bendahara} onChange={(e) => setBendahara(e.target.value)} className={KELAS_INPUT} />
        </div>
        <button type="button" onClick={unduh} className={KELAS_TOMBOL}>
          <DownloadSimple className="w-3.5 h-3.5" /> Unduh CSV
        </button>
        <button type="button" onClick={() => window.print()} className={KELAS_TOMBOL_UTAMA}>
          <Printer className="w-3.5 h-3.5" /> Cetak / Simpan PDF
        </button>
      </div>

      <div id="laporan-kas" className="bg-white text-slate-900 border border-slate-300 p-6 sm:p-10 max-w-[794px] mx-auto print:border-none print:p-0 print:max-w-none text-xs">
        <header className="text-center border-b-2 border-slate-900 pb-3">
          <h3 className="font-bold text-base uppercase">Laporan Keuangan Kas {kabinet.nama}</h3>
          <p>Himpunan Mahasiswa Sistem Informasi (HIMASI) ISB Atma Luhur</p>
          <p className="font-semibold">Periode {periode}</p>
        </header>

        <table className="w-full mt-4">
          <tbody>
            {baris("Saldo awal periode", r.saldoAwal)}
            {baris("Total kas masuk", r.masuk)}
            {baris("Total kas keluar", r.keluar)}
            {baris("Saldo akhir periode", r.saldoAkhir, true)}
          </tbody>
        </table>

        {r.perKategori.length > 0 && (
          <>
            <h4 className="font-bold mt-4 mb-1">Rincian per kategori</h4>
            <table className="w-full">
              <tbody>
                {r.perKategori.map((k) => (
                  <tr key={`${k.jenis}${k.kategori}`}>
                    <td className="py-0.5">{k.jenis === "masuk" ? "Masuk" : "Keluar"}: {k.kategori}</td>
                    <td className="py-0.5 text-right font-mono">{formatRupiah(k.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <h4 className="font-bold mt-4 mb-1">Daftar transaksi</h4>
        {r.baris.length === 0 ? (
          <p className="text-slate-500">Tidak ada transaksi pada periode ini.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="border-y border-slate-400 text-left">
                  <th className="py-1 pr-2">Nomor</th>
                  <th className="py-1 pr-2">Tanggal</th>
                  <th className="py-1 pr-2">Uraian</th>
                  <th className="py-1 text-right pr-2">Masuk</th>
                  <th className="py-1 text-right">Keluar</th>
                </tr>
              </thead>
              <tbody>
                {r.baris.map((t) => (
                  <tr key={t.id} className="border-b border-slate-200 align-top">
                    <td className="py-1 pr-2 font-mono whitespace-nowrap">{t.nomor}</td>
                    <td className="py-1 pr-2 font-mono whitespace-nowrap">{t.tanggal}</td>
                    <td className="py-1 pr-2">{t.uraian}</td>
                    <td className="py-1 pr-2 text-right font-mono whitespace-nowrap">{t.jenis === "masuk" ? formatRupiah(t.jumlah) : ""}</td>
                    <td className="py-1 text-right font-mono whitespace-nowrap">{t.jenis === "keluar" ? formatRupiah(t.jumlah) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="grid grid-cols-2 gap-8 mt-10 text-center break-inside-avoid">
          {[["Ketua HIMASI", ketua], ["Bendahara", bendahara]].map(([jabatan, nama]) => (
            <div key={jabatan}>
              <p>{jabatan}</p>
              <p className="mt-16 font-bold underline">{nama || "(..............................)"}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
