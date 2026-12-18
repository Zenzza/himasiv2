"use client";

import { useId } from "react";
import { Users } from "@phosphor-icons/react";
import type { Kabinet } from "@/lib/types/kabinet";

interface Props {
  kabinet: Kabinet[];
  pilihan: Kabinet | null;
  onPilih: (k: Kabinet) => void;
  /** Hanya Super Admin yang bisa memilih; akun lain melihat kabinetnya saja. */
  bisaMemilih: boolean;
  /** Hanya untuk Super Admin: membuka pengelolaan kabinet, ditampilkan di kartu yang sama. */
  onKelola?: () => void;
}

const LENCANA = "inline-flex items-center px-2.5 py-1 lg:h-10 lg:px-3 border text-[10px] lg:text-[11px] font-mono font-bold uppercase tracking-wider";
const LABEL = "font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400";

export default function KabinetSelector({ kabinet, pilihan, onPilih, bisaMemilih, onKelola }: Props) {
  const id = useId();
  const bisaPilih = bisaMemilih && kabinet.length > 0;

  return (
    <section
      aria-label="Kabinet yang dikelola"
      className="bg-white dark:bg-[#001438] border border-[#00296E]/15 dark:border-white/10 flex flex-col lg:flex-row lg:items-center lg:gap-4 lg:p-3.5 text-xs"
    >
      <div className="flex min-w-0 flex-col gap-2 p-3 lg:flex-1 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-3 lg:gap-y-2 lg:p-0">
        {/* ponsel: label dan lencana sebaris; desktop: ketiganya sebaris lewat lg:contents dan lg:order */}
        <div className="flex items-center gap-2 max-lg:justify-between lg:contents">
          {bisaPilih ? (
            <label htmlFor={id} className={`${LABEL} lg:order-1`}>
              Kabinet
            </label>
          ) : (
            <span className={`${LABEL} lg:order-1`}>Kabinet</span>
          )}

          {(pilihan?.tampil_publik || pilihan?.ditutup_pada) && (
            <div className="flex flex-wrap items-center justify-end gap-1.5 lg:order-3">
              {pilihan.tampil_publik && (
                <span className={`${LENCANA} border-emerald-500/40 text-emerald-700 dark:text-emerald-400`}>Tampil di publik</span>
              )}
              {pilihan.ditutup_pada && (
                <span className={`${LENCANA} border-amber-500/40 text-amber-700 dark:text-amber-400`}>Ditutup</span>
              )}
            </div>
          )}
        </div>

        {bisaPilih ? (
          <select
            id={id}
            aria-label="Pilih kabinet"
            value={pilihan?.id ?? ""}
            onChange={(e) => {
              const k = kabinet.find((x) => x.id === e.target.value);
              if (k) onPilih(k);
            }}
            className="max-lg:w-full lg:min-w-64 lg:h-10 lg:order-2 px-3 py-2 max-lg:min-h-11 text-sm font-semibold rounded-none border border-[#00296E]/20 dark:border-white/15 bg-slate-50 dark:bg-[#001740] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#00296E] dark:focus:ring-[#38BDF8] cursor-pointer"
          >
            {kabinet.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
                {k.label_periode ? ` ${k.label_periode}` : ""}
              </option>
            ))}
          </select>
        ) : (
          <strong aria-label="Kabinet Anda" className="text-sm text-[#00296E] dark:text-white lg:order-2">
            {pilihan?.nama ?? "Belum ditetapkan"}
            {pilihan?.label_periode ? ` ${pilihan.label_periode}` : ""}
          </strong>
        )}
      </div>

      {onKelola && (
        <button
          type="button"
          onClick={onKelola}
          className="inline-flex items-center justify-center gap-2 max-lg:w-full max-lg:min-h-11 max-lg:border-0 max-lg:border-t max-lg:border-[#00296E]/10 max-lg:dark:border-white/10 lg:shrink-0 lg:h-10 lg:border px-3.5 py-2 rounded-none border-[#00296E]/30 dark:border-white/25 bg-white dark:bg-[#001740] text-[#00296E] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-semibold uppercase tracking-wider cursor-pointer active:bg-slate-100 transition-colors"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Kelola kabinet</span>
        </button>
      )}
    </section>
  );
}
