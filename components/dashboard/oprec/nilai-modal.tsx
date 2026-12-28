"use client";

import { useRef, useState } from "react";
import DashboardModal from "@/components/dashboard/ui/dashboard-modal";
import { KELAS_BANTUAN, KELAS_INPUT, KELAS_LABEL, KELAS_TOMBOL, KELAS_TOMBOL_UTAMA } from "@/components/dashboard/kas/gaya";
import { nilaiPendaftar } from "@/lib/supabase/oprec-panitia";
import {
  DIVISI_OPREC,
  bentrokJadwal,
  dariWIB,
  detailPenilaian,
  formatRentang,
  formatTanggal,
  keWIB,
  labelDivisi,
  periksaPenilaian,
  perubahan,
  tautanWa,
} from "@/lib/utils/oprec";
import type { DivisiOprec, PendaftarOprec, PenilaianOprec, PeriodeOprec } from "@/lib/types/oprec";

const KELAS_TAUTAN = "text-[#0077B6] dark:text-sky-300 underline underline-offset-2";

interface Props {
  periode: PeriodeOprec;
  pendaftar: PendaftarOprec;
  daftar: PendaftarOprec[];
  hariIni: string;
  onTutup: () => void;
  onTersimpan: (pesan: string) => void;
  catat: (aksi: string, detail: string) => void;
}

/** Pasang dengan key={pendaftar.id}: isian diambil sekali saat dibuka. */
export default function NilaiModal({ periode, pendaftar: p, daftar, hariIni, onTutup, onTersimpan, catat }: Props) {
  const lama: PenilaianOprec = {
    hasil_berkas: p.hasil_berkas,
    wawancara_pada: p.wawancara_pada,
    wawancara_tempat: p.wawancara_tempat,
    hasil_akhir: p.hasil_akhir,
    divisi_diterima: p.divisi_diterima,
    catatan_panitia: p.catatan_panitia,
  };
  const [berkas, setBerkas] = useState(p.hasil_berkas ?? "");
  const [waktu, setWaktu] = useState(p.wawancara_pada ? dariWIB(p.wawancara_pada) : "");
  const [tempat, setTempat] = useState(p.wawancara_tempat ?? "");
  const [akhir, setAkhir] = useState(p.hasil_akhir ?? "");
  const [divisi, setDivisi] = useState<string>(p.divisi_diterima ?? p.divisi_utama);
  const [catatan, setCatatan] = useState(p.catatan_panitia ?? "");
  const [galat, setGalat] = useState<string | null>(null);
  const [yakin, setYakin] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const terkunci = useRef(false);

  const lolos = berkas === "lolos";
  const terbuka = hariIni > periode.tutup;
  const baru: PenilaianOprec = {
    hasil_berkas: (berkas || null) as PenilaianOprec["hasil_berkas"],
    wawancara_pada: waktu ? keWIB(waktu) : null,
    wawancara_tempat: tempat.trim() || null,
    // yang tidak lolos berkas tidak punya hasil akhir
    hasil_akhir: (lolos && akhir ? akhir : null) as PenilaianOprec["hasil_akhir"],
    divisi_diterima: lolos && akhir === "diterima" ? (divisi as DivisiOprec) : null,
    catatan_panitia: catatan.trim() || null,
  };
  const beda = perubahan(lama, baru);
  const terlihat =
    (!!periode.berkas_diumumkan_pada && "hasil_berkas" in beda) ||
    (!!periode.akhir_diumumkan_pada && ("hasil_akhir" in beda || "divisi_diterima" in beda));

  const calon = { ...p, ...baru };
  const bentrok = bentrokJadwal([...daftar.filter((x) => x.id !== p.id && x.hasil_berkas === "lolos"), calon], periode.lama_wawancara).has(p.id);
  const hari = waktu.slice(0, 10);
  const diLuar = !!hari && (hari < periode.wawancara_mulai || hari > periode.wawancara_selesai);

  const simpan = async () => {
    if (terkunci.current) return;
    if (!Object.keys(beda).length) return onTutup();
    const salah = periksaPenilaian(baru);
    setGalat(salah);
    if (salah) return setYakin(false);
    if (terlihat && !yakin) return setYakin(true);
    terkunci.current = true;
    setMenyimpan(true);
    try {
      await nilaiPendaftar(p.id, beda);
      catat(`Menilai pendaftar ${p.nomor}`, detailPenilaian(beda));
      onTersimpan(
        `Penilaian ${p.nama} tersimpan.${
          periode.akhir_diumumkan_pada && beda.hasil_akhir === "diterima" ? " Tekan Umumkan lagi supaya akunnya siap diberi role." : ""
        }`,
      );
    } catch (err) {
      setGalat((err as Error).message);
      setYakin(false);
    } finally {
      terkunci.current = false;
      setMenyimpan(false);
    }
  };

  const data: [string, React.ReactNode][] = [
    ["NIM", p.nim],
    ["Angkatan", p.angkatan],
    [
      "WhatsApp",
      <a key="wa" className={KELAS_TAUTAN} href={tautanWa(p.wa, `Halo ${p.nama}, kami panitia Open Recruitment HIMASI.`)} target="_blank" rel="noopener noreferrer">
        0{p.wa.slice(2)}
      </a>,
    ],
    ["Pilihan utama", labelDivisi(p.divisi_utama)],
    ["Cadangan", p.divisi_cadangan ? labelDivisi(p.divisi_cadangan) : "Tidak ada"],
    [
      "Portofolio",
      p.portofolio ? (
        <a key="porto" className={KELAS_TAUTAN} href={p.portofolio} target="_blank" rel="noopener noreferrer">
          {p.portofolio}
        </a>
      ) : (
        "-"
      ),
    ],
    ["Dikirim", formatTanggal(dariWIB(p.dikirim_pada).slice(0, 10))],
  ];

  return (
    <>
      <DashboardModal
        open
        onClose={onTutup}
        title={p.nama}
        subtitle={p.nomor}
        size="4xl"
        busy={menyimpan}
        footer={
          <>
            {galat && (
              <p role="alert" className="w-full text-xs font-semibold text-rose-700 dark:text-rose-300">
                {galat}
              </p>
            )}
            <button type="button" onClick={onTutup} disabled={menyimpan} className={KELAS_TOMBOL}>
              Batal
            </button>
            <button type="submit" form="oprec-nilai" disabled={menyimpan} className={KELAS_TOMBOL_UTAMA}>
              {menyimpan ? "Menyimpan..." : "Simpan"}
            </button>
          </>
        }
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300 [overflow-wrap:anywhere]">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              {data.map(([a, b]) => [
                <dt key={a} className="text-slate-500 dark:text-slate-400">
                  {a}
                </dt>,
                <dd key={`${a}-isi`}>{b}</dd>,
              ])}
            </dl>
            <div>
              <h4 className={KELAS_LABEL}>Alasan bergabung</h4>
              <p className="whitespace-pre-wrap leading-relaxed">{p.alasan}</p>
            </div>
          </div>

          <form
            id="oprec-nilai"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              simpan();
            }}
          >
            <div>
              <label htmlFor="oprec-berkas" className={KELAS_LABEL}>
                Hasil seleksi berkas
              </label>
              <select
                id="oprec-berkas"
                value={berkas}
                disabled={!terbuka}
                onChange={(e) => setBerkas(e.target.value)}
                aria-describedby="oprec-berkas-bantuan"
                className={`${KELAS_INPUT} disabled:opacity-60`}
              >
                <option value="" disabled={!!periode.berkas_diumumkan_pada}>
                  Belum dinilai
                </option>
                <option value="lolos">Lolos</option>
                <option value="tidak">Tidak lolos</option>
              </select>
              <p id="oprec-berkas-bantuan" className={KELAS_BANTUAN}>
                {!terbuka
                  ? `Bisa diisi setelah pendaftaran ditutup (${formatTanggal(periode.tutup)}), karena isian masih bisa berubah.`
                  : periode.berkas_diumumkan_pada
                    ? "Sudah diumumkan. Pendaftar langsung melihat perubahan."
                    : "Belum terlihat pendaftar sampai diumumkan."}
              </p>
            </div>

            {lolos && (
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className={KELAS_LABEL}>Jadwal wawancara</legend>
                <div>
                  <label htmlFor="oprec-waktu" className={KELAS_BANTUAN}>
                    Waktu mulai (WIB)
                  </label>
                  <input
                    id="oprec-waktu"
                    type="datetime-local"
                    value={waktu}
                    onChange={(e) => setWaktu(e.target.value)}
                    aria-describedby="oprec-jadwal-bantuan"
                    className={`${KELAS_INPUT} dark:[color-scheme:dark]`}
                  />
                </div>
                <div>
                  <label htmlFor="oprec-tempat" className={KELAS_BANTUAN}>
                    Tempat
                  </label>
                  <input id="oprec-tempat" value={tempat} maxLength={150} onChange={(e) => setTempat(e.target.value)} className={KELAS_INPUT} />
                </div>
                <p id="oprec-jadwal-bantuan" role="status" className={`${KELAS_BANTUAN} sm:col-span-2 ${bentrok || diLuar ? "font-semibold text-amber-800! dark:text-amber-300!" : ""}`}>
                  {bentrok
                    ? "Bentrok dengan jadwal lain di tempat yang sama. Tetap bisa disimpan."
                    : diLuar
                      ? `Di luar masa wawancara periode ini (${formatRentang(periode.wawancara_mulai, periode.wawancara_selesai)}).`
                      : "Pendaftar melihat jadwal ini setelah hasil berkas diumumkan."}
                </p>
              </fieldset>
            )}

            {lolos && (
              <div>
                <label htmlFor="oprec-akhir" className={KELAS_LABEL}>
                  Hasil akhir
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    id="oprec-akhir"
                    value={akhir}
                    disabled={!periode.berkas_diumumkan_pada}
                    onChange={(e) => setAkhir(e.target.value)}
                    aria-describedby="oprec-akhir-bantuan"
                    className={`${KELAS_INPUT} disabled:opacity-60`}
                  >
                    <option value="" disabled={!!periode.akhir_diumumkan_pada && !!p.hasil_akhir}>
                      Belum dinilai
                    </option>
                    <option value="diterima">Diterima</option>
                    <option value="tidak">Tidak diterima</option>
                  </select>
                  {akhir === "diterima" && (
                    <select aria-label="Divisi yang menerima" value={divisi} onChange={(e) => setDivisi(e.target.value)} className={KELAS_INPUT}>
                      {DIVISI_OPREC.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <p id="oprec-akhir-bantuan" className={KELAS_BANTUAN}>
                  {!periode.berkas_diumumkan_pada
                    ? "Bisa diisi setelah hasil berkas diumumkan."
                    : periode.akhir_diumumkan_pada
                      ? "Sudah diumumkan. Pendaftar langsung melihat perubahan."
                      : "Belum terlihat pendaftar sampai diumumkan."}
                </p>
              </div>
            )}

            <div>
              <label htmlFor="oprec-catatan" className={KELAS_LABEL}>
                Catatan panitia
              </label>
              <textarea
                id="oprec-catatan"
                rows={4}
                maxLength={1000}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                aria-describedby="oprec-catatan-bantuan"
                className={`${KELAS_INPUT} resize-y`}
              />
              <p id="oprec-catatan-bantuan" className={KELAS_BANTUAN}>
                Hanya terlihat panitia.
              </p>
            </div>
          </form>
        </div>
      </DashboardModal>

      <DashboardModal
        open={yakin}
        onClose={() => setYakin(false)}
        title="Ubah hasil"
        variant="konfirmasi"
        busy={menyimpan}
        footer={
          <>
            <button type="button" onClick={() => setYakin(false)} disabled={menyimpan} className={KELAS_TOMBOL}>
              Batal
            </button>
            <button type="button" onClick={simpan} disabled={menyimpan} className={KELAS_TOMBOL_UTAMA}>
              Simpan perubahan
            </button>
          </>
        }
      >
        <p className="text-xs text-slate-700 dark:text-slate-300">
          Hasil {p.nama} sudah diumumkan. Pendaftar langsung melihat perubahan ini.
        </p>
      </DashboardModal>
    </>
  );
}
