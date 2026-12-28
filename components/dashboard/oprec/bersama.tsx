import type { ReactNode } from "react";
import { labelDivisi } from "@/lib/utils/oprec";
import type { PendaftarOprec } from "@/lib/types/oprec";

export const KELAS_NOMOR = "font-mono text-[11px] text-slate-500 dark:text-slate-400";

const WARNA = {
  hijau: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40",
  kuning: "bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/40",
  biru: "bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/40",
  abu: "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10",
};

export function Lencana({ warna, children }: { warna: keyof typeof WARNA; children: ReactNode }) {
  return <span className={`inline-block px-2 py-0.5 text-[10px] font-semibold border whitespace-nowrap ${WARNA[warna]}`}>{children}</span>;
}

export function StatusPendaftar({ p }: { p: PendaftarOprec }) {
  if (p.hasil_akhir === "diterima") return <Lencana warna="hijau">Diterima di {labelDivisi(p.divisi_diterima!)}</Lencana>;
  if (p.hasil_akhir) return <Lencana warna="abu">Tidak diterima</Lencana>;
  if (p.hasil_berkas === "lolos") return <Lencana warna="biru">Lolos berkas</Lencana>;
  if (p.hasil_berkas) return <Lencana warna="abu">Tidak lolos berkas</Lencana>;
  return <Lencana warna="kuning">Belum dinilai</Lencana>;
}

export function Kosong({ children }: { children: ReactNode }) {
  return <p className="p-12 text-center text-xs text-slate-500 dark:text-slate-400">{children}</p>;
}
