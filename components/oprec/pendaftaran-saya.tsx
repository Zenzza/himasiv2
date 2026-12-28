"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarPlus, CheckCircle } from "@phosphor-icons/react";
import GalatMuat from "@/components/oprec/galat-muat";
import JadwalSeleksi from "@/components/oprec/jadwal-seleksi";
import KartuPeserta from "@/components/oprec/kartu-peserta";
import KepalaOprec from "@/components/oprec/kepala-oprec";
import TombolKeluar from "@/components/oprec/tombol-keluar";
import { useSayaOprec } from "@/components/oprec/use-saya-oprec";
import {
  capKartu,
  dariWIB,
  formatRentang,
  formatTanggal,
  isiKalender,
  jamWawancara,
  keadaanOprec,
  labelDivisi,
  tautanWa,
} from "@/lib/utils/oprec";
import type { KeadaanOprec, SayaOprec } from "@/lib/types/oprec";
import gaya from "./oprec.module.css";

const TANPA_KARTU: KeadaanOprec[] = ["tanpa-periode", "akun-pengurus", "bukan-mahasiswa"];

interface Panel {
  chip?: string;
  dekat?: boolean;
  judul: string;
  isi: string;
  /** Tombol pertama terang, sisanya bergaris. */
  tombol?: [string, string][];
  /** Baris status di kartu peserta. */
  kartu: string;
}

const DIVISI: [string, string] = ["Lihat divisi", "/oprec#divisi"];
const KALENDER: [string, string] = ["Lihat kalender kegiatan", "/kalender"];
const TERBUKA = "Kegiatan HIMASI tetap terbuka untukmu, dan kamu bisa mendaftar lagi di periode berikutnya.";

function isiPanel(k: KeadaanOprec, saya: SayaOprec, panggilan: string): Panel {
  const { periode, pendaftaran: p, hari_ini } = saya;
  if (!periode)
    return {
      judul: "Belum ada pendaftaran yang dibuka",
      isi: "Jadwal periode berikutnya tampil di halaman Open Recruitment setelah ditetapkan panitia.",
      tombol: [DIVISI],
      kartu: "",
    };

  const tutup = formatTanggal(periode.tutup);
  const sisa = Math.round((Date.parse(periode.tutup) - Date.parse(hari_ini)) / 86_400_000);
  const jam = p?.wawancara_pada ? jamWawancara(p.wawancara_pada, periode.lama_wawancara) : null;
  const paling = hari_ini <= periode.berkas_selesai ? `paling lambat ${formatTanggal(periode.berkas_selesai)}` : "setelah diumumkan panitia";
  const isi: Record<Exclude<KeadaanOprec, "tanpa-periode">, Panel> = {
    "akun-pengurus": {
      judul: "Akun ini milik pengurus",
      isi: "Pendaftaran ini untuk mahasiswa yang belum menjadi pengurus HIMASI.",
      tombol: [["Buka dashboard", "/dashboard"]],
      kartu: "",
    },
    "bukan-mahasiswa": {
      judul: "Akun ini bukan akun mahasiswa",
      isi: "Pendaftaran memakai akun dengan email kampus. Buat akun dengan NIM-mu, lalu masuk dengan akun itu.",
      tombol: [["Buat akun dengan NIM", "/oprec/akun"]],
      kartu: "",
    },
    "belum-buka": {
      chip: "Akun aktif",
      judul: "Akunmu siap",
      isi: `Formulir dibuka ${formatTanggal(periode.buka)}. Sambil menunggu, lihat divisinya dan siapkan alasanmu bergabung.`,
      tombol: [DIVISI],
      kartu: "Belum mendaftar",
    },
    "belum-daftar": {
      chip: sisa > 0 ? `Tutup ${sisa} hari lagi` : "Tutup hari ini",
      dekat: sisa <= 10,
      judul: "Kamu belum mendaftar",
      isi: `Isi formulir paling lambat ${tutup} pukul 23.59 WIB. Siapkan nomor WhatsApp dan alasanmu bergabung.`,
      tombol: [["Isi formulir", "/oprec/formulir"], DIVISI],
      kartu: "Belum mendaftar",
    },
    "sudah-tutup": {
      judul: "Pendaftaran sudah ditutup",
      isi: `Pendaftaran ditutup ${tutup}, dan akun ini belum mengirim formulir. ${TERBUKA.replace(" lagi", "")}`,
      tombol: [KALENDER],
      kartu: "Tidak mendaftar",
    },
    terkirim: {
      chip: "Terkirim",
      judul: "Formulirmu sudah kami terima",
      isi: `Kamu masih bisa mengubah isian sampai ${tutup} pukul 23.59 WIB. Hasil seleksi berkas tampil di halaman ini ${paling}.`,
      tombol: [["Ubah isian", "/oprec/formulir"]],
      kartu: "Terdaftar",
    },
    diperiksa: {
      chip: "Seleksi berkas",
      judul: "Formulirmu sedang diperiksa",
      isi: `Hasilnya tampil di halaman ini ${paling}. Tidak ada yang perlu kamu lakukan sekarang.`,
      kartu: "Berkas sedang diperiksa",
    },
    "tidak-lolos-berkas": {
      chip: "Hasil seleksi berkas",
      judul: "Kamu belum lolos seleksi berkas",
      isi: `Terima kasih sudah mendaftar, ${panggilan}. ${TERBUKA}`,
      tombol: [KALENDER],
      kartu: "Selesai mengikuti seleksi",
    },
    "jadwal-menyusul": {
      chip: "Jadwal menyusul",
      judul: "Kamu lolos seleksi berkas",
      isi: `Hari, jam, dan ruang wawancaramu akan tampil di halaman ini. Wawancara berlangsung ${formatRentang(periode.wawancara_mulai, periode.wawancara_selesai)}.`,
      kartu: "Lolos seleksi berkas",
    },
    wawancara: {
      chip: "Lolos seleksi berkas",
      judul: `${panggilan}, ini jadwal wawancaramu`,
      isi: "Datang 10 menit lebih awal dan bawa kartu mahasiswa.",
      kartu: jam ? `Wawancara ${jam.hari} ${jam.tanggal}, ${jam.jam.slice(0, 5)}` : "",
    },
    "menunggu-hasil": {
      chip: "Menunggu hasil akhir",
      judul: "Wawancaramu sudah selesai",
      isi: `Hasil akhir tampil di halaman ini ${
        hari_ini <= periode.pengumuman_selesai ? `pada ${formatRentang(periode.pengumuman_mulai, periode.pengumuman_selesai)}` : "setelah diumumkan panitia"
      }.`,
      kartu: "Menunggu hasil akhir",
    },
    diterima: {
      chip: "Diterima",
      judul: `Selamat, ${panggilan}. Kamu masuk Divisi ${p?.divisi_diterima ? labelDivisi(p.divisi_diterima) : ""}`,
      isi: p?.info_diterima ?? "Panitia akan memberi kabar tentang pertemuan pertama anggota baru.",
      kartu: `Anggota periode ${periode.nama}`,
    },
    "tidak-diterima": {
      chip: "Hasil akhir",
      judul: "Kamu belum diterima kali ini",
      isi: `Terima kasih sudah mendaftar dan mengikuti seleksi, ${panggilan}. ${TERBUKA}`,
      tombol: [KALENDER],
      kartu: "Selesai mengikuti seleksi",
    },
  };
  return isi[k as Exclude<KeadaanOprec, "tanpa-periode">];
}

function Tiket({ saya }: { saya: SayaOprec }) {
  const { periode, pendaftaran: p } = saya;
  if (!periode || !p?.wawancara_pada) return null;
  const mulai = p.wawancara_pada;
  const tempat = p.wawancara_tempat ?? "";
  const { hari, tanggal, bulan, jam } = jamWawancara(mulai, periode.lama_wawancara);

  const simpan = () => {
    const isi = isiKalender({ nomor: p.nomor, mulai, lama: periode.lama_wawancara, tempat });
    const url = URL.createObjectURL(new Blob([isi], { type: "text/calendar" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "wawancara-himasi.ics" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={gaya.tiket}>
      <div className={gaya.kapan}>
        <div className={gaya.tgl}>
          {hari}
          <b>{tanggal}</b>
          {bulan}
        </div>
        <div>
          <p className={gaya.jam}>{jam}</p>
          <p>{tempat}</p>
        </div>
      </div>
      <div className={gaya.aksi}>
        <button type="button" className={`${gaya.tombol} ${gaya.utama}`} onClick={simpan}>
          <CalendarPlus aria-hidden="true" />
          Simpan ke kalender
        </button>
        {periode.kontak_panitia && (
          <a
            className={`${gaya.tombol} ${gaya.kedua}`}
            href={tautanWa(
              periode.kontak_panitia,
              `Halo panitia, saya ${p.nama} (${p.nomor}). Saya tidak bisa hadir di jadwal wawancara ${hari}, ${tanggal} ${bulan} pukul ${jam}. Apakah jadwalnya bisa diganti?`,
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            Tidak bisa hadir
          </a>
        )}
      </div>
    </div>
  );
}

/** Bagian yang hanya menampilkan, supaya setiap keadaan bisa diuji tanpa jaringan. */
export function IsiSaya({ saya }: { saya: SayaOprec }) {
  const { periode, pendaftaran: p, akun } = saya;
  const keadaan = keadaanOprec(saya);
  const nama = p?.nama ?? akun.nama;
  const panel = isiPanel(keadaan, saya, nama.trim().split(/\s+/)[0]);
  const berkartu = !!periode && !TANPA_KARTU.includes(keadaan);
  const divisi = p && (p.divisi_diterima ?? p.divisi_utama);

  let aksi: ReactNode = panel.tombol?.map(([teks, ke], n) => (
    <Link key={teks} className={`${gaya.tombol} ${n ? gaya.garis : gaya.terang}`} href={ke}>
      {teks}
    </Link>
  ));
  if (keadaan === "diterima" && p?.tautan_grup)
    aksi = (
      <a className={`${gaya.tombol} ${gaya.terang}`} href={p.tautan_grup} target="_blank" rel="noopener noreferrer">
        Gabung grup WhatsApp
      </a>
    );

  return (
    <div className={gaya.wrap}>
      <section
        className={`${gaya.panel} ${berkartu ? gaya.panggung : ""} ${["tidak-diterima", "tidak-lolos-berkas"].includes(keadaan) ? gaya.abu : ""}`}
        aria-label="Status pendaftaranmu"
      >
        <div className={gaya.panelIsi}>
          {panel.chip && <span className={`${gaya.sisa} ${panel.dekat ? gaya.dekat : ""}`}>{panel.chip}</span>}
          <h2>{panel.judul}</h2>
          <p>{panel.isi}</p>
          {aksi && <div className={gaya.aksi}>{aksi}</div>}
          {keadaan === "wawancara" && <Tiket saya={saya} />}
        </div>
        {berkartu && (
          <KartuPeserta
            nama={nama}
            nim={p?.nim ?? akun.nim ?? ""}
            periode={periode.nama}
            divisi={divisi ? `Divisi ${labelDivisi(divisi)}` : "Divisi pilihanmu"}
            status={panel.kartu}
            cap={capKartu(keadaan)}
            anggota={keadaan === "diterima"}
            tahap={keadaan === "tidak-lolos-berkas" ? 2 : undefined}
          />
        )}
      </section>

      {berkartu && (
        <div className={gaya.saya}>
          <section>
            <h2>Progresmu</h2>
            <JadwalSeleksi periode={periode} hariIni={saya.hari_ini} pribadi={{ keadaan, pendaftaran: p }} />
          </section>
          <aside className={gaya.samping} aria-label="Info pendaftaran">
            {p && (
              <div className={gaya.kotak}>
                <h2>Isian formulirmu</h2>
                <dl className={gaya.daftar}>
                  <dt>Nomor</dt>
                  <dd>{p.nomor}</dd>
                  <dt>Dikirim</dt>
                  <dd>{formatTanggal(dariWIB(p.dikirim_pada).slice(0, 10))}</dd>
                  <dt>Utama</dt>
                  <dd>{labelDivisi(p.divisi_utama)}</dd>
                  <dt>Cadangan</dt>
                  <dd>{p.divisi_cadangan ? labelDivisi(p.divisi_cadangan) : "Tidak ada"}</dd>
                  <dt>WhatsApp</dt>
                  <dd>0{p.wa.slice(2)}</dd>
                </dl>
                <p>{keadaan === "terkirim" ? `Bisa diubah sampai ${formatTanggal(periode.tutup)}.` : "Isian terkunci sejak pendaftaran ditutup."}</p>
              </div>
            )}
            {periode.kontak_panitia && (
              <div className={gaya.kotak}>
                <h2>Butuh bantuan?</h2>
                <p>Hubungi panitia kalau datamu salah atau ada yang ingin kamu tanyakan.</p>
                <a
                  className={gaya.teks}
                  href={tautanWa(periode.kontak_panitia, `Halo panitia, saya ${nama}${p ? ` (${p.nomor})` : ""}. Saya ingin bertanya tentang Open Recruitment.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Hubungi panitia
                </a>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default function PendaftaranSaya() {
  const { status, saya, pesan, muatUlang } = useSayaOprec();
  const [tersimpan] = useState(useSearchParams().get("terkirim") === "1");

  useEffect(() => {
    // Supaya pesan ini tidak muncul lagi saat halaman dimuat ulang
    if (tersimpan) window.history.replaceState(null, "", "/oprec/saya");
  }, [tersimpan]);

  return (
    <div className={gaya.akar}>
      <KepalaOprec judul="Pendaftaran Saya" bagian="Pendaftaran Saya">
        {saya && (
          <div className={gaya.siapa}>
            <span>
              {[saya.pendaftaran?.nama ?? saya.akun.nama, saya.akun.nim && `NIM ${saya.akun.nim}`].filter(Boolean).join(", ")}
            </span>
            <TombolKeluar className={gaya.teks} />
          </div>
        )}
      </KepalaOprec>
      {status === "galat" ? (
        <GalatMuat pesan={pesan} cobaLagi={muatUlang} />
      ) : saya ? (
        <>
          {tersimpan && saya.pendaftaran && (
            <p className={gaya.tersimpan} role="status">
              <CheckCircle aria-hidden="true" />
              Isianmu tersimpan.
            </p>
          )}
          <IsiSaya saya={saya} />
        </>
      ) : (
        <div className={gaya.wrap}>
          <div className={`${gaya.panel} ${gaya.rangka}`} role="status">
            <span className="sr-only">Memuat pendaftaranmu</span>
          </div>
        </div>
      )}
    </div>
  );
}
