import { DataCard } from "@/components/dashboard/ui/data-card";
import { KELAS_KOTAK, KELAS_TOMBOL } from "@/components/dashboard/kas/gaya";
import { bentrokJadwal, jamWawancara, labelDivisi, urutWawancara } from "@/lib/utils/oprec";
import type { PendaftarOprec, PeriodeOprec } from "@/lib/types/oprec";
import { Kosong, Lencana } from "@/components/dashboard/oprec/bersama";

export default function WawancaraTab({
  periode,
  daftar,
  onBuka,
}: {
  periode: PeriodeOprec;
  daftar: PendaftarOprec[];
  onBuka: (p: PendaftarOprec) => void;
}) {
  const urut = urutWawancara(daftar);
  const bentrok = bentrokJadwal(urut, periode.lama_wawancara);

  return (
    <div className={`${KELAS_KOTAK} divide-y divide-[#00296E]/10 dark:divide-white/5`}>
      {urut.length === 0 && <Kosong>Belum ada pendaftar yang lolos seleksi berkas.</Kosong>}
      {urut.map((p) => {
        const j = p.wawancara_pada ? jamWawancara(p.wawancara_pada, periode.lama_wawancara) : null;
        return (
          <DataCard
            key={p.id}
            title={p.nama}
            badges={
              <>
                {!j && <Lencana warna="kuning">Belum ada jadwal</Lencana>}
                {bentrok.has(p.id) && <Lencana warna="kuning">Bentrok</Lencana>}
              </>
            }
            meta={[
              ...(j
                ? [
                    { label: "Waktu", value: `${j.hari}, ${j.tanggal} ${j.bulan}, ${j.jam}` },
                    { label: "Tempat", value: p.wawancara_tempat },
                  ]
                : []),
              { label: "Pilihan", value: `${p.nomor}, ${labelDivisi(p.divisi_utama)}` },
            ]}
            actions={
              <button type="button" onClick={() => onBuka(p)} className={KELAS_TOMBOL} aria-label={`${j ? "Ubah" : "Atur"} jadwal ${p.nama}`}>
                {j ? "Ubah jadwal" : "Atur jadwal"}
              </button>
            }
          />
        );
      })}
    </div>
  );
}
