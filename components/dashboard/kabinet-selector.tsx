"use client";

import type { Kabinet } from "@/lib/types/kabinet";

interface Props {
  kabinet: Kabinet[];
  pilihan: Kabinet | null;
  onPilih: (k: Kabinet) => void;
  /** Hanya Super Admin yang bisa memilih; akun lain melihat kabinetnya saja. */
  bisaMemilih: boolean;
  /** Modul yang belum per kabinet: tidak ada pilihan, hanya catatan. */
  terkunci?: boolean;
  /** Akun tidak punya hak atas kabinet yang dipakai modul terkunci. */
  tanpaAkses?: boolean;
}

const LENCANA = "inline-flex items-center px-2 py-0.5 border text-[10px] font-mono font-bold uppercase tracking-wider";

export default function KabinetSelector({ kabinet, pilihan, onPilih, bisaMemilih, terkunci, tanpaAkses }: Props) {
  return (
    <div className="bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 px-3.5 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
      <span className="font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Kabinet</span>

      {tanpaAkses ? (
        <span className="text-slate-600 dark:text-slate-300">Modul ini belum tersedia untuk kabinet Anda.</span>
      ) : terkunci ? (
        <>
          <strong className="text-[#00296E] dark:text-white">{pilihan?.nama ?? "Reksabudaya"}</strong>
          <span className="text-slate-500 dark:text-slate-400">Modul ini masih memakai Kabinet Reksabudaya.</span>
        </>
      ) : bisaMemilih && kabinet.length > 0 ? (
        <select
          aria-label="Pilih kabinet"
          value={pilihan?.id ?? ""}
          onChange={(e) => {
            const k = kabinet.find((x) => x.id === e.target.value);
            if (k) onPilih(k);
          }}
          className="px-3 py-1.5 max-lg:min-h-10 text-xs font-semibold rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] cursor-pointer"
        >
          {kabinet.map((k) => (
            <option key={k.id} value={k.id}>
              {k.nama}
              {k.label_periode ? ` ${k.label_periode}` : ""}
            </option>
          ))}
        </select>
      ) : (
        <strong aria-label="Kabinet Anda" className="text-[#00296E] dark:text-white">
          {pilihan?.nama ?? "Belum ditetapkan"}
        </strong>
      )}

      {!terkunci && !tanpaAkses && pilihan?.tampil_publik && (
        <span className={`${LENCANA} border-emerald-500/40 text-emerald-700 dark:text-emerald-400`}>Tampil di publik</span>
      )}
      {!terkunci && !tanpaAkses && pilihan?.ditutup_pada && (
        <span className={`${LENCANA} border-amber-500/40 text-amber-700 dark:text-amber-400`}>Ditutup</span>
      )}
    </div>
  );
}
