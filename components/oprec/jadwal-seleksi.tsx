import type { CSSProperties } from "react";
import { CheckCircle } from "@phosphor-icons/react";
import { dariWIB, formatRentang, formatTanggal, jamWawancara, rentangJadwal } from "@/lib/utils/oprec";
import type { KeadaanOprec, PendaftaranSaya, PeriodeInfo } from "@/lib/types/oprec";
import gaya from "./oprec.module.css";

type Pribadi = { keadaan: KeadaanOprec; pendaftaran: PendaftaranSaya | null };
type Status = { kelas?: "selesai" | "berjalan"; ket?: string };

const TAHAP = [
  { nama: "Pendaftaran", mulai: "buka", selesai: "tutup", isi: "Buat akun, lalu isi formulir dan pilih divisi." },
  { nama: "Seleksi berkas", mulai: "berkas_mulai", selesai: "berkas_selesai", isi: "Panitia memeriksa formulirmu. Hasilnya tampil di akunmu." },
  { nama: "Wawancara", mulai: "wawancara_mulai", selesai: "wawancara_selesai", isi: "Hari, jam, dan ruangmu tampil di akunmu." },
  {
    nama: "Pengumuman dan pertemuan pertama",
    mulai: "pengumuman_mulai",
    selesai: "pengumuman_selesai",
    isi: "Hasil akhir tampil di akunmu, lalu anggota baru berkumpul.",
  },
] as const;

const tanggalWIB = (iso: string) => dariWIB(iso).slice(0, 10);
/** "2027-02-06" menjadi "6 Feb". */
const singkat = (tanggal: string) => {
  const [hari, bulan] = formatTanggal(tanggal).split(" ");
  return `${hari} ${bulan.slice(0, 3)}`;
};

function statusPribadi(n: number, { keadaan, pendaftaran: p }: Pribadi, lama: number): Status {
  if (!p) {
    if (n === 0 && keadaan === "belum-daftar") return { kelas: "berjalan", ket: "Belum kamu isi" };
    if (n === 0 && keadaan === "sudah-tutup") return { kelas: "selesai", ket: "Ditutup" };
    return {};
  }
  if (n === 0) return { kelas: keadaan === "terkirim" ? "berjalan" : "selesai", ket: `Terkirim ${singkat(tanggalWIB(p.dikirim_pada))}` };
  if (n === 1) {
    if (p.hasil_berkas) return { kelas: "selesai", ket: p.hasil_berkas === "lolos" ? "Lolos" : "Belum lolos" };
    return keadaan === "diperiksa" ? { kelas: "berjalan", ket: "Sedang diperiksa" } : {};
  }
  if (n === 2) {
    if (keadaan === "jadwal-menyusul") return { ket: "Jadwal menyusul" };
    if (keadaan === "wawancara" && p.wawancara_pada) {
      const w = jamWawancara(p.wawancara_pada, lama);
      return { ket: `${w.hari} ${w.tanggal}, ${w.jam.slice(0, 5)}` };
    }
    if (keadaan === "menunggu-hasil" || p.hasil_akhir)
      return { kelas: "selesai", ket: p.wawancara_pada ? `Selesai ${singkat(tanggalWIB(p.wawancara_pada))}` : "Selesai" };
    return {};
  }
  if (p.hasil_akhir) return { kelas: "selesai", ket: p.hasil_akhir === "diterima" ? "Kamu diterima" : "Hasil sudah keluar" };
  return {};
}

export default function JadwalSeleksi({ periode, hariIni, pribadi }: { periode: PeriodeInfo; hariIni: string; pribadi?: Pribadi }) {
  const { hari, label } = rentangJadwal(periode);
  const jarak = Math.max(1, label.indexOf(true, 1));
  const kolom = (tanggal: string) => hari.indexOf(tanggal) + 1;
  const kini = kolom(hariIni);
  const letak = kini / hari.length;
  // Yang tidak lolos berkas tidak perlu melihat tahap yang tidak ia ikuti
  const tahap = pribadi?.keadaan === "tidak-lolos-berkas" ? TAHAP.slice(0, 2) : TAHAP;
  const wawancara = pribadi?.keadaan === "wawancara" && pribadi.pendaftaran?.wawancara_pada;

  return (
    <>
      <div
        className={`${gaya.jadwal} ${kini ? gaya.adaKini : ""}`}
        style={{ "--jumlah": hari.length, "--kini": kini, "--geser": (new Date(periode.buka).getUTCDay() + 6) % 7 } as CSSProperties}
      >
        <div className={gaya.hari} aria-hidden="true">
          {hari.map((h, i) => (
            <span key={h} className={`${label[i] ? gaya.label : ""} ${i % (jarak * 7) ? "" : gaya.pekan}`}>
              {Number(h.slice(8))}
            </span>
          ))}
          {kini > 0 && <em className={letak < 0.18 ? gaya.awal : letak > 0.85 ? gaya.akhir : ""}>Hari ini, {singkat(hariIni)}</em>}
        </div>
        <ol>
          {tahap.map((t, n) => {
            const a = periode[t.mulai];
            const b = periode[t.selesai];
            const { kelas, ket }: Status = pribadi
              ? statusPribadi(n, pribadi, periode.lama_wawancara)
              : hariIni > b
                ? { kelas: "selesai", ket: "Selesai" }
                : hariIni >= a
                  ? { kelas: "berjalan", ket: "Berlangsung" }
                  : {};
            return (
              <li key={t.nama} className={`${gaya.tahap} ${kelas ? gaya[kelas] : ""}`}>
                <div>
                  <div className={gaya.baris1}>
                    {kelas === "selesai" && <CheckCircle aria-hidden="true" />}
                    <h3>{t.nama}</h3>
                    {ket && <span className={gaya.sisa}>{ket}</span>}
                  </div>
                  <time dateTime={a}>{formatRentang(a, b)}</time>
                  {!pribadi && <p>{t.isi}</p>}
                </div>
                <div className={gaya.jalur} aria-hidden="true">
                  <span className={gaya.batang} style={{ "--a": kolom(a), "--b": kolom(b), "--n": n } as CSSProperties} />
                  {n === 2 && wawancara && kolom(tanggalWIB(wawancara)) > 0 && (
                    <span className={gaya.titik} style={{ "--t": kolom(tanggalWIB(wawancara)) } as CSSProperties} />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <p className={gaya.keterangan}>
        <span>
          <i className={gaya.k1} />
          Selesai
        </span>
        <span>
          <i className={gaya.k2} />
          Berlangsung
        </span>
        <span>
          <i />
          Berikutnya
        </span>
        <span>
          <i className={gaya.k4} />
          Sabtu dan Minggu
        </span>
      </p>
    </>
  );
}
