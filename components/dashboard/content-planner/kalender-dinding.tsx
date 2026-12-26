import { useRef, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { CaretLeft, CaretRight, Check } from "@phosphor-icons/react";
import { seni } from "@/lib/gambar/seni-bulan";
import { JENIS_KONTEN_OPTIONS, type ContentPlanItem } from "@/lib/types/content-planner";
import { formatDateToYYYYMMDD, getCalendarWeekDetailsForMonth, parseDateSafe } from "@/lib/utils/calendar-week";
import { NAMA_BULAN, NAMA_HARI, geserBulan } from "@/lib/utils/content-planner-tampilan";
import { IkonPlatform, LingkarHariIni, kelasKertas } from "@/components/dashboard/content-planner/ikon-platform";
import { arahSobek, gerakDikurangi, salinLembar, sobek } from "@/components/dashboard/content-planner/sobek";
import gaya from "./content-planner.module.css";

interface KalenderDindingProps {
  konten: Map<string, ContentPlanItem[]>;
  tanggal: string;
  hariIni: string;
  aktifId: string | null;
  memuat: boolean;
  /** Berpindah bulan, tanpa menggulirkan layar ke panel */
  onPindah: (t: string) => void;
  onPilihTanggal: (t: string) => void;
  onPilihKonten: (item: ContentPlanItem) => void;
  onBukaMinggu: (t: string) => void;
}

export function KalenderDinding({
  konten,
  tanggal,
  hariIni,
  aktifId,
  memuat,
  onPindah,
  onPilihTanggal,
  onPilihKonten,
  onBukaMinggu,
}: KalenderDindingProps) {
  const terpilih = parseDateSafe(tanggal);
  const bulan = terpilih.getMonth();
  const tahun = terpilih.getFullYear();
  const awalBulan = geserBulan(tanggal, 0);
  const lembar = useRef<HTMLDivElement>(null);
  const sobekan = useRef<HTMLDivElement>(null);

  const pindah = (t: string) => {
    const arah = arahSobek(tanggal, t);
    if (!arah || !lembar.current || !sobekan.current || gerakDikurangi()) return onPindah(t);
    const lama = salinLembar(lembar.current);
    flushSync(() => onPindah(t));
    sobek(sobekan.current, lama, lembar.current, arah);
  };

  return (
    <section className={gaya.kalender} aria-label={`Kalender ${NAMA_BULAN[bulan]} ${tahun}`} aria-busy={memuat}>
      <div className={gaya.ring} aria-hidden>
        {Array.from({ length: 20 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div ref={lembar} className={gaya.lembar}>
        <div className={gaya.gambar}>
          {/* SVG tetap dari kode sendiri, tidak pernah memuat teks pengguna */}
          <div className={gaya.lukisan} aria-hidden dangerouslySetInnerHTML={{ __html: seni(bulan) }} />
          <div className={gaya.judulBulan}>
            <p>{tahun}</p>
            <h3 aria-live="polite">{NAMA_BULAN[bulan]}</h3>
            <div className={gaya.navigasi}>
              <button type="button" aria-label="Bulan sebelumnya" onClick={() => pindah(geserBulan(tanggal, -1))}>
                <CaretLeft weight="bold" aria-hidden />
              </button>
              <button type="button" className={gaya.tombolKini} onClick={() => pindah(hariIni)}>
                Hari ini
              </button>
              <button type="button" aria-label="Bulan berikutnya" onClick={() => pindah(geserBulan(tanggal, 1))}>
                <CaretRight weight="bold" aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <div className={gaya.kisi}>
          <span />
          {NAMA_HARI.map((hari, i) => (
            <span key={hari} className={`${gaya.namaHari} ${i === 0 ? gaya.namaMinggu : ""}`}>
              {hari.slice(0, 3)}
            </span>
          ))}
          {getCalendarWeekDetailsForMonth(tahun, bulan).map(({ cw, days }, minggu) => {
            const hari = days.map(formatDateToYYYYMMDD);
            const tujuan = hari.includes(tanggal) ? tanggal : hari[0] < awalBulan ? awalBulan : hari[0];
            return (
              <div key={hari[0]} className={gaya.baris}>
                <button
                  type="button"
                  className={gaya.nomorMinggu}
                  aria-label={`Buka minggu ${cw}`}
                  onClick={() => onBukaMinggu(tujuan)}
                >
                  <span>CW</span> {cw}
                </button>
                {hari.map((t, i) => {
                  const isi = konten.get(t) ?? [];
                  const d = days[i];
                  const kelas = [
                    gaya.kotak,
                    i === 0 && gaya.kotakMinggu,
                    d.getMonth() !== bulan && gaya.kotakLuar,
                    isi.length > 1 && gaya.kotakRapat,
                    t === tanggal && gaya.kotakPilih,
                  ];
                  return (
                    <div key={t} className={kelas.filter(Boolean).join(" ")}>
                      {t === hariIni && <LingkarHariIni />}
                      <button
                        type="button"
                        className={gaya.angka}
                        aria-label={`${NAMA_HARI[i]}, ${d.getDate()} ${NAMA_BULAN[d.getMonth()]}, ${isi.length} konten`}
                        aria-current={t === hariIni ? "date" : undefined}
                        aria-pressed={t === tanggal}
                        onClick={() => onPilihTanggal(t)}
                      >
                        <span>{d.getDate()}</span>
                      </button>
                      <div className={gaya.tumpukan}>
                        {isi.slice(0, 2).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            data-konten={item.id}
                            style={{ "--urut": minggu * 7 + i } as CSSProperties}
                            className={`${gaya.kertas} ${kelasKertas(item.tipe_konten)} ${item.id === aktifId ? gaya.kertasAktif : ""}`}
                            aria-label={`${item.topik}, ${item.platform}, ${item.tipe_konten}, ${item.status}`}
                            onClick={() => onPilihKonten(item)}
                          >
                            <span className={gaya.kepalaKertas}>
                              <IkonPlatform platform={item.platform} />
                              <span>
                                {item.status === "Publish" && <Check weight="bold" aria-hidden />}
                                {item.status}
                              </span>
                            </span>
                            <b>{item.topik}</b>
                          </button>
                        ))}
                      </div>
                      {isi.length > 2 && (
                        <span className={gaya.lagi} aria-hidden>
                          +{isi.length - 2}
                          <span> lagi</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className={gaya.keterangan}>
          {JENIS_KONTEN_OPTIONS.map((jenis) => (
            <span key={jenis} className={kelasKertas(jenis)}>
              <i />
              {jenis}
            </span>
          ))}
        </div>
        <button type="button" className={gaya.lipatan} onClick={() => pindah(geserBulan(tanggal, 1))}>
          Lembar {NAMA_BULAN[(bulan + 1) % 12]}
        </button>
      </div>
      {/* Diisi sobek.ts, bukan React */}
      <div ref={sobekan} aria-hidden inert />
    </section>
  );
}
