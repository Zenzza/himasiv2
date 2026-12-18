"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Coins, UploadSimple, Users, X } from "@phosphor-icons/react";
import DashboardPageHeader from "@/components/dashboard/ui/dashboard-page-header";
import DashboardMetricStrip from "@/components/dashboard/ui/dashboard-metric-strip";
import { recordAuditLog } from "@/lib/supabase/audit-log";
import { ambilKas, type DataKas } from "@/lib/supabase/kas";
import type { Kabinet } from "@/lib/types/kabinet";
import {
  akhirTagih,
  formatRupiah,
  labelBulan,
  mulaiAnggota,
  saldoKas,
  tanggalHariIni,
  tunggakan,
  type AnggotaKas,
  type JenisKas,
  type KasIuran,
} from "@/lib/utils/kas";
import TransaksiTab from "./transaksi-tab";
import IuranTab from "./iuran-tab";
import LaporanTab from "./laporan-tab";
import { AturModal, BatalModal, BayarModal, CatatModal, ImporModal, ImporTransaksiModal } from "./kas-modals";
import { KELAS_KOTAK, KELAS_TOMBOL } from "./gaya";

interface Props {
  /** Kabinet yang dipilih; kosong bila akun belum ditetapkan ke kabinet. */
  kabinet: Kabinet | null;
  currentUserName?: string;
  currentUserRole?: string;
}

const TAB = [
  ["transaksi", "Transaksi"],
  ["iuran", "Iuran"],
  ["laporan", "Laporan"],
] as const;

type Modal =
  | { jenis: "catat"; kas: JenisKas }
  | { jenis: "bayar"; anggota: AnggotaKas }
  | { jenis: "batal"; target: { id: string; label: string; riwayat: boolean; catatan?: string } }
  | { jenis: "atur" }
  | { jenis: "impor" }
  | { jenis: "impor-transaksi" }
  | null;

export default function KasManager({ kabinet, currentUserName = "Pengurus", currentUserRole = "bph" }: Props) {
  const [data, setData] = useState<DataKas | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [tab, setTab] = useState<(typeof TAB)[number][0]>("transaksi");
  const [modal, setModal] = useState<Modal>(null);
  const [versi, setVersi] = useState(0);
  const muatUlang = useCallback(() => {
    setMemuat(true);
    setVersi((v) => v + 1);
  }, []);

  useEffect(() => {
    // dipasang ulang per kabinet lewat key di halaman, jadi data kabinet sebelumnya tidak tersisa
    if (!kabinet) return;
    let hidup = true;
    ambilKas(kabinet)
      .then((d) => {
        if (!hidup) return;
        setData(d);
        setGalat(null);
      })
      // Tanpa data cadangan: angka kas yang salah lebih berbahaya dari galat
      .catch((err: Error) => hidup && setGalat(err.message))
      .finally(() => hidup && setMemuat(false));
    return () => {
      hidup = false;
    };
  }, [versi, kabinet]);

  const selesai = (aksi: string, detail: string) => {
    setPesan(`${aksi}. ${detail}`);
    recordAuditLog({
      modul: "kas",
      aksi,
      detail,
      pengurus_nama: currentUserName,
      pengurus_role: currentUserRole,
      status: "berhasil",
    }).catch((err) => console.warn("[kas] Gagal mencatat audit log:", err));
    muatUlang();
  };

  const tertutup = !!kabinet?.ditutup_pada;
  const bulanIni = tanggalHariIni().slice(0, 7);
  const transaksi = data?.transaksi ?? [];
  const sah = transaksi.filter((t) => !t.dibatalkan_pada);
  const bulanan = (jenis: JenisKas) =>
    sah.filter((t) => t.jenis === jenis && t.kategori !== "Saldo Awal" && t.tanggal.startsWith(bulanIni)).reduce((n, t) => n + t.jumlah, 0);
  const saldo = saldoKas(transaksi);
  const totalTunggakan = data?.pengaturan
    ? data.anggota.reduce((n, a) => {
        const lunas = data.iuran.filter((i) => i.pengurus_id === a.id && !i.batal).map((i) => i.periode);
        return n + tunggakan(mulaiAnggota(data.pengaturan!, a), lunas, bulanIni, data.pengaturan!.bulan_libur, akhirTagih(a, kabinet?.ditutup_pada)).length * data.pengaturan!.nominal_iuran;
      }, 0)
    : 0;
  const adaSaldoAwal = sah.some((t) => t.kategori === "Saldo Awal");
  const tutup = () => setModal(null);
  // Pembayaran buku kas hanya bisa dibatalkan utuh lewat transaksinya
  const batalIuran = (i: KasIuran) => {
    if (!i.transaksi_id) {
      return setModal({ jenis: "batal", target: { id: i.id, label: `riwayat iuran ${i.nama} ${labelBulan(i.periode)}`, riwayat: true } });
    }
    const t = transaksi.find((x) => x.id === i.transaksi_id);
    const bulan = (data?.iuran ?? []).filter((x) => x.transaksi_id === i.transaksi_id && !x.batal).map((x) => x.periode).sort();
    setModal({
      jenis: "batal",
      target: {
        id: i.transaksi_id,
        label: `${t?.nomor ?? "pembayaran iuran"} ${i.nama} (${formatRupiah(t?.jumlah ?? i.jumlah)})`,
        riwayat: false,
        catatan: `Seluruh pembayaran ini dibatalkan, mencakup ${bulan.length} bulan: ${bulan.map(labelBulan).join(", ")}. Sesudahnya, tekan Bayar dan centang hanya bulan yang benar.`,
      },
    });
  };

  return (
    <div className="space-y-4 xl:space-y-6 antialiased">
      <div className="print:hidden no-print space-y-4 xl:space-y-6">
        <DashboardPageHeader
          title="Kas Organisasi"
          subtitle={`Kas masuk, kas keluar, dan iuran pengurus${kabinet ? ` ${kabinet.nama}` : ""}. Hanya Super Admin dan BPH.`}
          onRefresh={muatUlang}
          refreshLoading={memuat}
          extraAction={data ? { label: "Impor Transaksi", icon: <UploadSimple className="w-3.5 h-3.5" />, disabled: tertutup, onClick: () => setModal({ jenis: "impor-transaksi" }) } : undefined}
          primaryAction={data ? { label: "+ Kas Masuk", disabled: tertutup, onClick: () => setModal({ jenis: "catat", kas: "masuk" }) } : undefined}
          secondaryAction={data ? { label: "- Kas Keluar", disabled: tertutup, onClick: () => setModal({ jenis: "catat", kas: "keluar" }) } : undefined}
        />

        {!kabinet && (
          <p role="status" className="p-6 text-center text-xs border border-dashed border-[#00296E]/20 dark:border-white/20 text-slate-600 dark:text-slate-300">
            Akun Anda belum ditetapkan ke kabinet. Hubungi Super Admin.
          </p>
        )}
        {kabinet && tertutup && (
          <p role="status" className="p-3 text-xs border bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-300">
            Kabinet ini sudah ditutup. Hanya pelunasan tunggakan dan pembatalan yang bisa dilakukan.
          </p>
        )}
        {galat && (
          <p role="alert" className="p-3 text-xs border bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300">
            {galat}
          </p>
        )}
        {pesan && (
          <div role="status" className="p-3 text-xs border flex items-start gap-2 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300">
            <span className="flex-1">{pesan}</span>
            <button type="button" onClick={() => setPesan(null)} aria-label="Tutup pesan" className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {data && (
          <>
            <DashboardMetricStrip
              columns={4}
              metrics={[
                { bungkus: true, order: "01.", label: "Saldo Kas", value: formatRupiah(saldo), variant: saldo < 0 ? "danger" : "default", icon: <Coins className="w-4 h-4" /> },
                { bungkus: true, order: "02.", label: "Masuk Bulan Ini", value: formatRupiah(bulanan("masuk")), variant: "success", icon: <ArrowDown className="w-4 h-4" /> },
                { bungkus: true, order: "03.", label: "Keluar Bulan Ini", value: formatRupiah(bulanan("keluar")), variant: "warning", icon: <ArrowUp className="w-4 h-4" /> },
                { bungkus: true, order: "04.", label: "Total Tunggakan", value: formatRupiah(totalTunggakan), variant: totalTunggakan ? "danger" : "default", icon: <Users className="w-4 h-4" /> },
              ]}
            />
            {!adaSaldoAwal && !tertutup && (
              <div className={`${KELAS_KOTAK} p-3 flex flex-col sm:flex-row sm:items-center gap-3`}>
                <p className="flex-1 text-xs text-slate-600 dark:text-slate-400">
                  Saldo awal belum dicatat. Masukkan uang kas yang ada sekarang (termasuk iuran lama) sebagai Kas Masuk berkategori &quot;Saldo Awal&quot;.
                </p>
                <button type="button" onClick={() => setModal({ jenis: "catat", kas: "masuk" })} className={KELAS_TOMBOL}>
                  Isi Saldo Awal
                </button>
              </div>
            )}
            <div role="group" aria-label="Bagian kas" className="flex gap-2">
              {TAB.map(([kunci, label]) => (
                <button
                  key={kunci}
                  type="button"
                  aria-pressed={tab === kunci}
                  onClick={() => setTab(kunci)}
                  className={`${KELAS_TOMBOL} ${tab === kunci ? "!bg-[#00296E] !text-white" : ""}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {data && tab === "transaksi" && (
        <TransaksiTab
          transaksi={data.transaksi}
          onGalat={setGalat}
          onBatalkan={(t) => setModal({ jenis: "batal", target: { id: t.id, label: `${t.nomor} (${formatRupiah(t.jumlah)})`, riwayat: false } })}
        />
      )}
      {data && tab === "iuran" && (
        <IuranTab
          anggota={data.anggota}
          iuran={data.iuran}
          pengaturan={data.pengaturan}
          onAtur={() => setModal({ jenis: "atur" })}
          onImpor={() => setModal({ jenis: "impor" })}
          onBayar={(anggota) => setModal({ jenis: "bayar", anggota })}
          onBatalIuran={batalIuran}
          tertutup={tertutup}
          ditutupPada={kabinet?.ditutup_pada ?? null}
        />
      )}
      {data && kabinet && tab === "laporan" && <LaporanTab kabinet={kabinet} transaksi={data.transaksi} anggota={data.anggota} />}

      {data && kabinet && modal?.jenis === "catat" && <CatatModal kabinet={kabinet} jenis={modal.kas} adaSaldoAwal={adaSaldoAwal} onClose={tutup} onSelesai={selesai} />}
      {kabinet && data?.pengaturan && modal?.jenis === "bayar" && (
        <BayarModal kabinet={kabinet} anggota={modal.anggota} pengaturan={data.pengaturan} iuran={data.iuran} onClose={tutup} onSelesai={selesai} />
      )}
      {data && kabinet && modal?.jenis === "atur" && <AturModal kabinet={kabinet} pengaturan={data.pengaturan} onClose={tutup} onSelesai={selesai} />}
      {kabinet && data?.pengaturan && modal?.jenis === "impor" && (
        <ImporModal kabinet={kabinet} anggota={data.anggota} nominal={data.pengaturan.nominal_iuran} onClose={tutup} onSelesai={selesai} />
      )}
      {data && kabinet && modal?.jenis === "impor-transaksi" && (
        <ImporTransaksiModal kabinet={kabinet} transaksi={data.transaksi} saldo={saldo} onClose={tutup} onSelesai={selesai} />
      )}
      {modal?.jenis === "batal" && <BatalModal target={modal.target} onClose={tutup} onSelesai={selesai} />}
    </div>
  );
}
