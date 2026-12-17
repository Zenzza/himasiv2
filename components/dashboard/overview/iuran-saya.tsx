"use client";

import { useEffect, useState } from "react";
import { ambilIuranSaya, type IuranSaya as Data } from "@/lib/supabase/kas";
import { formatRupiah, labelBulan, tanggalHariIni, tunggakan } from "@/lib/utils/kas";

/** Data dari kas_iuran_saya(), bukan tabel kas. */
export default function IuranSaya() {
  const [data, setData] = useState<Data | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    let hidup = true;
    ambilIuranSaya()
      .then((d) => hidup && setData(d))
      .catch((err: Error) => hidup && setGalat(err.message));
    return () => {
      hidup = false;
    };
  }, []);

  if (!galat && (!data || data.status === "belum_diatur" || data.status === "tidak_ditagih")) return null;

  const nunggak = data?.status === "ok" ? tunggakan(data.mulai, data.lunas, tanggalHariIni().slice(0, 7), data.libur, data.akhir) : [];

  return (
    <section aria-labelledby="iuran-saya" className="bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 p-4 sm:p-5 space-y-3">
      <h3 id="iuran-saya" className="text-xs font-semibold uppercase tracking-wider text-[#00296E] dark:text-white">
        Iuran Kas Saya
      </h3>

      {galat && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">Iuran tidak bisa dimuat: {galat}</p>}
      {data?.status === "belum_tertaut" && (
        <p className="text-xs text-slate-500 dark:text-slate-400">Akun belum tertaut ke data pengurus, jadi iuran Anda belum bisa ditampilkan.</p>
      )}

      {data?.status === "belum_mulai" && (
        <p className="text-xs text-slate-500 dark:text-slate-400">Iuran Anda mulai ditagih {labelBulan(data.mulai)}.</p>
      )}

      {data?.status === "ok" && (
        <>
          {nunggak.length ? (
            <div>
              <p className="text-xl font-extrabold font-mono text-rose-600 dark:text-rose-400">{formatRupiah(nunggak.length * data.nominal)}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Belum dibayar {nunggak.length} bulan: {nunggak.map(labelBulan).join(", ")}. Bayar ke bendahara.
              </p>
            </div>
          ) : (
            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Tidak ada tunggakan.</p>
          )}
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Sudah lunas: {data.lunas.length ? data.lunas.map(labelBulan).join(", ") : "belum ada"}. Iuran {formatRupiah(data.nominal)} per bulan.
          </p>
        </>
      )}
    </section>
  );
}
