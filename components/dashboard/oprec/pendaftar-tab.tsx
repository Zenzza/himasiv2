"use client";

import { useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import FilterChipsRow from "@/components/dashboard/ui/filter-chips-row";
import { DataCard, DataCardList } from "@/components/dashboard/ui/data-card";
import { KELAS_INPUT, KELAS_KOTAK, KELAS_TD, KELAS_TH, KELAS_TOMBOL } from "@/components/dashboard/kas/gaya";
import { DIVISI_OPREC, dariWIB, formatTanggal, labelDivisi } from "@/lib/utils/oprec";
import type { PendaftarOprec } from "@/lib/types/oprec";
import { Kosong, KELAS_NOMOR, StatusPendaftar } from "@/components/dashboard/oprec/bersama";

const SARINGAN: { id: string; label: string; cocok: (p: PendaftarOprec) => boolean }[] = [
  { id: "semua", label: "Semua", cocok: () => true },
  { id: "belum", label: "Belum dinilai", cocok: (p) => !p.hasil_berkas },
  { id: "lolos", label: "Lolos berkas", cocok: (p) => p.hasil_berkas === "lolos" },
  { id: "tidak", label: "Tidak lolos", cocok: (p) => p.hasil_berkas === "tidak" },
  { id: "diterima", label: "Diterima", cocok: (p) => p.hasil_akhir === "diterima" },
];

const pilihan = (p: PendaftarOprec) => [p.divisi_utama, p.divisi_cadangan].flatMap((d) => (d ? [labelDivisi(d)] : [])).join(", lalu ");
const dikirim = (p: PendaftarOprec) => formatTanggal(dariWIB(p.dikirim_pada).slice(0, 10));

export default function PendaftarTab({ daftar, onBuka }: { daftar: PendaftarOprec[]; onBuka: (p: PendaftarOprec) => void }) {
  const [cari, setCari] = useState("");
  const [saringan, setSaringan] = useState("semua");
  const [divisi, setDivisi] = useState("");

  const kunci = cari.trim().toLowerCase();
  const { cocok } = SARINGAN.find((s) => s.id === saringan)!;
  const tampil = daftar.filter(
    (p) =>
      cocok(p) &&
      (!divisi || p.divisi_utama === divisi || p.divisi_cadangan === divisi) &&
      [p.nama, p.nim, p.nomor].some((t) => t.toLowerCase().includes(kunci)),
  );

  const tombol = (p: PendaftarOprec) => (
    <button type="button" onClick={() => onBuka(p)} className={KELAS_TOMBOL} aria-label={`Periksa ${p.nama}`}>
      Periksa
    </button>
  );

  return (
    <div className="space-y-4">
      <div className={`${KELAS_KOTAK} p-3.5 flex flex-col lg:flex-row lg:items-center gap-3`}>
        <div className="relative w-full lg:flex-1">
          <MagnifyingGlass className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Cari nama, NIM, atau nomor pendaftaran"
            placeholder="Cari nama, NIM, atau nomor..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={`${KELAS_INPUT} pl-9`}
          />
        </div>
        <select aria-label="Saring divisi" value={divisi} onChange={(e) => setDivisi(e.target.value)} className={`${KELAS_INPUT} lg:w-44`}>
          <option value="">Semua divisi</option>
          {DIVISI_OPREC.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <FilterChipsRow ariaLabel="Saring status pendaftar" activeKey={saringan} className="gap-1">
          {SARINGAN.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={saringan === s.id}
              onClick={() => setSaringan(s.id)}
              className={`px-2.5 py-1.5 rounded-none text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                saringan === s.id
                  ? "bg-[#00296E] dark:bg-[#38BDF8] text-white dark:text-[#001740] font-bold"
                  : "border border-[#00296E]/15 dark:border-white/10 bg-white dark:bg-[#001740] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              {s.label}
            </button>
          ))}
        </FilterChipsRow>
      </div>

      <div className={`${KELAS_KOTAK} overflow-hidden`}>
        {tampil.length === 0 ? (
          <Kosong>{daftar.length ? "Tidak ada pendaftar yang cocok." : "Belum ada pendaftar di periode ini."}</Kosong>
        ) : (
          <>
            <table className="hidden lg:table w-full">
              <thead className="border-b border-[#00296E]/15 dark:border-white/10">
                <tr>
                  {["Pendaftar", "Angkatan", "Pilihan divisi", "Dikirim", "Status"].map((j) => (
                    <th key={j} className={KELAS_TH}>
                      {j}
                    </th>
                  ))}
                  <th className={KELAS_TH}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00296E]/10 dark:divide-white/5">
                {tampil.map((p) => (
                  <tr key={p.id}>
                    <td className={`${KELAS_TD} [overflow-wrap:anywhere]`}>
                      <span className="block font-bold text-[#00296E] dark:text-blue-400">{p.nama}</span>
                      <span className={KELAS_NOMOR}>
                        {p.nomor}, NIM {p.nim}
                      </span>
                    </td>
                    <td className={KELAS_TD}>{p.angkatan}</td>
                    <td className={KELAS_TD}>{pilihan(p)}</td>
                    <td className={`${KELAS_TD} whitespace-nowrap`}>{dikirim(p)}</td>
                    <td className={KELAS_TD}>
                      <StatusPendaftar p={p} />
                    </td>
                    <td className={`${KELAS_TD} text-right`}>{tombol(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <DataCardList>
              {tampil.map((p) => (
                <DataCard
                  key={p.id}
                  title={p.nama}
                  badges={<StatusPendaftar p={p} />}
                  meta={[
                    { label: "Nomor", value: p.nomor },
                    { label: "NIM", value: `${p.nim}, angkatan ${p.angkatan}` },
                    { label: "Divisi", value: pilihan(p) },
                    { label: "Dikirim", value: dikirim(p) },
                  ]}
                  actions={tombol(p)}
                />
              ))}
            </DataCardList>
          </>
        )}
      </div>
    </div>
  );
}
