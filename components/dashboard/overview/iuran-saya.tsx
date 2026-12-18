"use client";

import { useEffect, useState } from "react";
import { ambilIuranSaya, type IuranKabinet } from "@/lib/supabase/kas";
import { formatRupiah, labelBulan, tanggalHariIni, tunggakan } from "@/lib/utils/kas";

/** Data dari kas_iuran_saya_semua(), bukan tabel kas. Satu kartu per kabinet yang diikuti akun. */
export default function IuranSaya() {
  const [data, setData] = useState<IuranKabinet[] | null>(null);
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

  const tampil = (data ?? []).filter((d) => d.status !== "belum_diatur" && d.status !== "tidak_ditagih");
  if (!galat && tampil.length === 0) return null;
  const banyak = tampil.length > 1;

  return (
    <section aria-labelledby="iuran-saya" className="bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 p-4 sm:p-5 space-y-4">
      <h3 id="iuran-saya" className="text-xs font-semibold uppercase tracking-wider text-[#00296E] dark:text-white">
        Iuran Kas Saya
      </h3>

      {galat && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">Iuran tidak bisa dimuat: {galat}</p>}

      {tampil.map((d) => {
        const nunggak = d.status === "ok" ? tunggakan(d.mulai, d.lunas, tanggalHariIni().slice(0, 7), d.libur, d.akhir) : [];
        return (
          <div key={d.kabinetId ?? d.status} className={banyak ? "space-y-2 border-t border-[#00296E]/10 dark:border-white/10 pt-3 first:border-t-0 first:pt-0" : "space-y-2"}>
            {banyak && d.kabinetNama && <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{d.kabinetNama}</p>}

            {d.status === "belum_tertaut" && (
              <p className="text-xs text-slate-500 dark:text-slate-400">Akun belum tertaut ke data pengurus, jadi iuran Anda belum bisa ditampilkan.</p>
            )}

            {d.status === "belum_mulai" && (
              <p className="text-xs text-slate-500 dark:text-slate-400">Iuran Anda mulai ditagih {labelBulan(d.mulai)}.</p>
            )}

            {d.status === "ok" && (
              <>
                {nunggak.length ? (
                  <div>
                    <p className="text-xl font-extrabold font-mono text-rose-600 dark:text-rose-400">{formatRupiah(nunggak.length * d.nominal)}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Belum dibayar {nunggak.length} bulan: {nunggak.map(labelBulan).join(", ")}. Bayar ke bendahara.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Tidak ada tunggakan.</p>
                )}
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sudah lunas: {d.lunas.length ? d.lunas.map(labelBulan).join(", ") : "belum ada"}. Iuran {formatRupiah(d.nominal)} per bulan.
                </p>
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
