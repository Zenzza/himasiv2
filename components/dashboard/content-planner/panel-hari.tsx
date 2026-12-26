import { CaretDown, CaretLeft, CaretRight, PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { STATUS_OPTIONS, type ContentPlanItem, type StatusKonten } from "@/lib/types/content-planner";
import { parseDateSafe } from "@/lib/utils/calendar-week";
import { NAMA_BULAN, NAMA_HARI, geserTanggal, type RingkasBulan } from "@/lib/utils/content-planner-tampilan";
import { IkonPlatform, Referensi, kelasKertas } from "@/components/dashboard/content-planner/ikon-platform";
import gaya from "./content-planner.module.css";

interface PanelHariProps {
  konten: Map<string, ContentPlanItem[]>;
  tanggal: string;
  hariIni: string;
  aktifId: string | null;
  ringkas: RingkasBulan;
  disaring: boolean;
  memuat: boolean;
  canManage: boolean;
  menyimpan: ReadonlySet<string>;
  onPilihTanggal: (t: string) => void;
  onPilihKonten: (item: ContentPlanItem) => void;
  onStatus: (item: ContentPlanItem, status: StatusKonten) => void;
  onUbah: (item: ContentPlanItem) => void;
  onHapus: (item: ContentPlanItem) => void;
  onTambah: (t: string) => void;
}

export function PanelHari({
  konten,
  tanggal,
  hariIni,
  aktifId,
  ringkas,
  disaring,
  memuat,
  canManage,
  menyimpan,
  onPilihTanggal,
  onPilihKonten,
  onStatus,
  onUbah,
  onHapus,
  onTambah,
}: PanelHariProps) {
  const d = parseDateSafe(tanggal);
  const namaHari = NAMA_HARI[d.getDay()];
  const namaBulan = NAMA_BULAN[d.getMonth()];
  const isi = konten.get(tanggal) ?? [];

  return (
    <aside className={gaya.samping}>
      <section id="panel-hari" className={gaya.kartu} aria-label="Konten tanggal terpilih" aria-busy={memuat}>
        <div className={gaya.judulHari}>
          <b>{d.getDate()}</b>
          <div>
            <h3>{tanggal === hariIni ? "Hari ini" : namaHari}</h3>
            <p>
              {tanggal === hariIni && `${namaHari}, `}
              {namaBulan} {d.getFullYear()}
            </p>
          </div>
          <div className={gaya.navigasi}>
            <button type="button" aria-label="Hari sebelumnya" onClick={() => onPilihTanggal(geserTanggal(tanggal, -1))}>
              <CaretLeft weight="bold" aria-hidden />
            </button>
            <button type="button" aria-label="Hari berikutnya" onClick={() => onPilihTanggal(geserTanggal(tanggal, 1))}>
              <CaretRight weight="bold" aria-hidden />
            </button>
          </div>
        </div>

        {isi.map((item) => {
          const terbuka = item.id === aktifId;
          const kunci = !canManage || menyimpan.has(item.id);
          const tahap = STATUS_OPTIONS.indexOf(item.status);
          return (
            <article key={item.id} className={`${gaya.konten} ${kelasKertas(item.tipe_konten)}`}>
              <button
                type="button"
                className={gaya.kepalaKonten}
                aria-expanded={terbuka}
                aria-disabled={terbuka}
                onClick={() => onPilihKonten(item)}
              >
                <span className={gaya.keping}>
                  <IkonPlatform platform={item.platform} />
                </span>
                <span>
                  <b>{item.topik}</b>
                  <small>
                    {item.konsep} {item.platform}, {item.tipe_konten}
                  </small>
                </span>
                <CaretDown weight="bold" aria-hidden />
              </button>
              {terbuka && (
                <>
                  <div className={`${gaya.tahap} ${item.status === "Publish" ? gaya.tahapJadi : ""}`} role="group" aria-label="Status">
                    {STATUS_OPTIONS.map((status, i) => (
                      <button
                        key={status}
                        type="button"
                        data-ubah
                        disabled={kunci}
                        className={i <= tahap ? gaya.tahapIsi : undefined}
                        aria-pressed={i === tahap}
                        // Tahap aktif dilewati supaya progress yang diisi manual tidak tertimpa
                        onClick={() => i !== tahap && onStatus(item, status)}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                  {item.catatan && <p className={gaya.catatan}>{item.catatan}</p>}
                  <Referensi url={item.referensi_url} />
                  <div className={gaya.aksi}>
                    <button type="button" data-ubah disabled={kunci} className={gaya.tombol} onClick={() => onUbah(item)}>
                      <PencilSimple aria-hidden />
                      Ubah
                    </button>
                    <button
                      type="button"
                      data-ubah
                      disabled={kunci}
                      className={`${gaya.tombol} ${gaya.tombolHapus}`}
                      onClick={() => onHapus(item)}
                    >
                      <Trash aria-hidden />
                      Hapus
                    </button>
                  </div>
                </>
              )}
            </article>
          );
        })}

        {isi.length === 0 &&
          (memuat ? (
            <div className={gaya.rangka} aria-hidden />
          ) : (
            <div className={gaya.kosong}>
              <p>{disaring ? "Tidak ada yang cocok" : "Belum ada konten"}</p>
              <small>{disaring ? "Ubah saringan atau pencarian." : "Tambahkan ide untuk tanggal ini."}</small>
            </div>
          ))}

        <button type="button" className={`${gaya.tombol} ${gaya.tombolUtama}`} onClick={() => onTambah(tanggal)}>
          <Plus weight="bold" aria-hidden />
          Tambah konten
        </button>
      </section>

      <section className={`${gaya.kartu} ${gaya.kartuBulan}`} aria-label={`Ringkasan ${namaBulan}`}>
        <h3>{namaBulan}</h3>
        {ringkas.total > 0 ? (
          <>
            <Kemajuan tayang={ringkas.tayang} total={ringkas.total} />
            {ringkas.berikutnya.map((item) => (
              <button key={item.id} type="button" onClick={() => onPilihKonten(item)}>
                <b>{parseDateSafe(item.tanggal).getDate()}</b>
                <span>
                  {item.topik}
                  <small>{item.status}</small>
                </span>
              </button>
            ))}
          </>
        ) : memuat ? (
          <div className={gaya.rangka} aria-hidden />
        ) : (
          <p>
            {disaring
              ? "Tidak ada konten yang cocok di bulan ini."
              : "Belum ada konten di bulan ini. Pilih tanggal di kalender untuk mulai mengisi."}
          </p>
        )}
      </section>
    </aside>
  );
}

export function Kemajuan({ tayang, total }: { tayang: number; total: number }) {
  return (
    <>
      <div className={gaya.kemajuan} aria-hidden>
        <i style={{ width: `${(tayang / total) * 100}%` }} />
      </div>
      <p>
        {tayang} dari {total} konten sudah tayang
      </p>
    </>
  );
}
