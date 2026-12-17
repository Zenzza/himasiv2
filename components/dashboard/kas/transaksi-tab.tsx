"use client";

import { useState } from "react";
import { Paperclip, Prohibit } from "@phosphor-icons/react";
import { DataCard, DataCardList } from "@/components/dashboard/ui/data-card";
import { urlBukti } from "@/lib/supabase/kas";
import { formatRupiah, KATEGORI_KAS, type KasTransaksi } from "@/lib/utils/kas";
import { KELAS_INPUT, KELAS_KOTAK, KELAS_TD, KELAS_TH, KELAS_TOMBOL } from "./gaya";

interface Props {
  transaksi: KasTransaksi[];
  onBatalkan: (t: KasTransaksi) => void;
  onGalat: (pesan: string) => void;
}

const SEMUA_KATEGORI = [...new Set([...KATEGORI_KAS.masuk, "Iuran", ...KATEGORI_KAS.keluar])];

export default function TransaksiTab({ transaksi, onBatalkan, onGalat }: Props) {
  const [bulan, setBulan] = useState("");
  const [jenis, setJenis] = useState("");
  const [kategori, setKategori] = useState("");

  const tampil = transaksi.filter(
    (t) => (!bulan || t.tanggal.startsWith(bulan)) && (!jenis || t.jenis === jenis) && (!kategori || t.kategori === kategori)
  );

  const bukaBukti = async (path: string) => {
    // Dibuka sebelum await agar tidak diblokir (iOS)
    const jendela = window.open("", "_blank");
    try {
      // Tautan 60 detik; berkas privat
      const url = await urlBukti(path);
      if (!jendela) return window.location.assign(url);
      jendela.opener = null;
      jendela.location.href = url;
    } catch (err) {
      jendela?.close();
      onGalat((err as Error).message);
    }
  };

  const jumlah = (t: KasTransaksi) => (
    <span
      className={`font-mono font-bold whitespace-nowrap ${
        t.dibatalkan_pada ? "line-through text-slate-400" : t.jenis === "masuk" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
      }`}
    >
      {t.jenis === "masuk" ? "+" : "-"}
      {formatRupiah(t.jumlah)}
    </span>
  );

  const keterangan = (t: KasTransaksi) => (
    <>
      <span className={t.dibatalkan_pada ? "line-through text-slate-400" : ""}>{t.uraian}</span>
      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
        {t.kategori} · {t.metode}
        {t.pihak ? ` · ${t.pihak}` : ""} · dicatat {t.dibuat_nama}
      </span>
      {t.dibatalkan_pada && (
        <span className="block text-[11px] text-rose-600 dark:text-rose-400">
          Dibatalkan {t.dibatalkan_nama}: {t.alasan_batal}
        </span>
      )}
    </>
  );

  const aksi = (t: KasTransaksi) => (
    <>
      {t.bukti_path && (
        <button type="button" onClick={() => bukaBukti(t.bukti_path as string)} className={KELAS_TOMBOL} aria-label={`Lihat bukti ${t.nomor}`}>
          <Paperclip className="w-3.5 h-3.5" /> Bukti
        </button>
      )}
      {!t.dibatalkan_pada && (
        <button type="button" onClick={() => onBatalkan(t)} className={KELAS_TOMBOL} aria-label={`Batalkan ${t.nomor}`}>
          <Prohibit className="w-3.5 h-3.5" /> Batalkan
        </button>
      )}
    </>
  );

  const kosong = (
    <p className="p-6 text-center text-xs text-slate-500">
      {transaksi.length ? "Tidak ada transaksi pada saringan ini." : "Belum ada transaksi. Mulai dengan mencatat Saldo Awal."}
    </p>
  );

  return (
    <div className="space-y-3">
      <div className={`${KELAS_KOTAK} p-3 grid grid-cols-1 sm:grid-cols-3 gap-3`}>
        <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          Bulan
          <input type="month" aria-label="Saring bulan" value={bulan} onChange={(e) => setBulan(e.target.value)} className={KELAS_INPUT} />
        </label>
        <select aria-label="Saring jenis" value={jenis} onChange={(e) => setJenis(e.target.value)} className={KELAS_INPUT}>
          <option value="">Semua jenis</option>
          <option value="masuk">Kas Masuk</option>
          <option value="keluar">Kas Keluar</option>
        </select>
        <select aria-label="Saring kategori" value={kategori} onChange={(e) => setKategori(e.target.value)} className={KELAS_INPUT}>
          <option value="">Semua kategori</option>
          {SEMUA_KATEGORI.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>

      <div className={KELAS_KOTAK}>
        <DataCardList isEmpty={tampil.length === 0} empty={kosong}>
          {tampil.map((t) => (
            <DataCard
              key={t.id}
              title={keterangan(t)}
              badges={<span className="text-[10px] font-mono text-slate-500">{t.nomor} · {t.tanggal}</span>}
              meta={[{ label: "Jumlah", value: jumlah(t) }]}
              actions={aksi(t)}
            />
          ))}
        </DataCardList>

        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-[#00296E]/15 dark:border-white/10">
              <tr>
                <th className={KELAS_TH}>Nomor</th>
                <th className={KELAS_TH}>Tanggal</th>
                <th className={KELAS_TH}>Uraian</th>
                <th className={`${KELAS_TH} text-right`}>Jumlah</th>
                <th className={`${KELAS_TH} text-right`}>Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/5">
              {tampil.map((t) => (
                <tr key={t.id}>
                  <td className={`${KELAS_TD} font-mono whitespace-nowrap`}>{t.nomor}</td>
                  <td className={`${KELAS_TD} font-mono whitespace-nowrap`}>{t.tanggal}</td>
                  <td className={KELAS_TD}>{keterangan(t)}</td>
                  <td className={`${KELAS_TD} text-right`}>{jumlah(t)}</td>
                  <td className={KELAS_TD}>
                    <div className="flex justify-end gap-2">{aksi(t)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {tampil.length === 0 && kosong}
        </div>
      </div>
    </div>
  );
}
