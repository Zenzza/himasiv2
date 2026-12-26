import type { ReactNode } from "react";
import { CaretDown, CaretLeft, CaretRight, Check, PencilSimple, Plus } from "@phosphor-icons/react";
import {
  FORMAT_KONTEN_OPTIONS,
  JENIS_KONTEN_OPTIONS,
  PLATFORM_OPTIONS,
  STATUS_OPTIONS,
  type ContentPlanInput,
  type ContentPlanItem,
} from "@/lib/types/content-planner";
import { getCalendarWeekNumber, parseDateSafe } from "@/lib/utils/calendar-week";
import { NAMA_BULAN, NAMA_HARI, geserTanggal, judulMinggu, mingguDari, sudahTayang } from "@/lib/utils/content-planner-tampilan";
import { IkonPlatform, LingkarHariIni, Referensi, kelasKertas } from "@/components/dashboard/content-planner/ikon-platform";
import { Kemajuan } from "@/components/dashboard/content-planner/panel-hari";
import gaya from "./content-planner.module.css";

interface BukuMingguProps {
  konten: Map<string, ContentPlanItem[]>;
  tanggal: string;
  hariIni: string;
  memuat: boolean;
  canManage: boolean;
  menyimpan: ReadonlySet<string>;
  onPilihTanggal: (t: string) => void;
  onBukaTanggal: (t: string) => void;
  onBukaKonten: (item: ContentPlanItem) => void;
  onUbahCepat: (id: string, updates: Partial<ContentPlanInput>) => void;
  onCentang: (id: string, selesai: boolean) => void;
  onUbah: (item: ContentPlanItem) => void;
  onTambah: (t: string) => void;
}

function Pilihan<T extends string>({
  label,
  nilai,
  opsi,
  mati,
  ikon,
  tebal,
  onGanti,
}: {
  label: string;
  nilai: T;
  opsi: readonly T[];
  mati: boolean;
  ikon?: ReactNode;
  tebal?: boolean;
  onGanti: (nilai: T) => void;
}) {
  return (
    <label className={tebal ? gaya.pilihanTebal : undefined}>
      {ikon}
      <select data-ubah disabled={mati} aria-label={label} value={nilai} onChange={(e) => onGanti(e.target.value as T)}>
        {(opsi.includes(nilai) ? opsi : [nilai, ...opsi]).map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <CaretDown weight="bold" aria-hidden />
    </label>
  );
}

export function BukuMinggu({
  konten,
  tanggal,
  hariIni,
  memuat,
  canManage,
  menyimpan,
  onPilihTanggal,
  onBukaTanggal,
  onBukaKonten,
  onUbahCepat,
  onCentang,
  onUbah,
  onTambah,
}: BukuMingguProps) {
  const minggu = mingguDari(tanggal);
  const cw = getCalendarWeekNumber(tanggal);
  const semua = minggu.flatMap((t) => konten.get(t) ?? []);

  const hari = (t: string) => {
    const d = parseDateSafe(t);
    const isi = konten.get(t) ?? [];
    return (
      <div key={t} data-hari={t} className={`${gaya.hari} ${d.getDay() === 0 ? gaya.hariMinggu : ""}`}>
        <button
          type="button"
          aria-label={`Buka ${NAMA_HARI[d.getDay()]}, ${d.getDate()} ${NAMA_BULAN[d.getMonth()]} di kalender`}
          aria-current={t === hariIni ? "date" : undefined}
          onClick={() => onBukaTanggal(t)}
        >
          {NAMA_HARI[d.getDay()]}
          {t === hariIni && <LingkarHariIni />}
          <b>{d.getDate()}</b>
        </button>
        <ul>
          {isi.map((item) => {
            const mati = !canManage || menyimpan.has(item.id);
            const tayang = sudahTayang(item);
            return (
              <li key={item.id} data-konten={item.id} className={`${gaya.barisKonten} ${kelasKertas(item.tipe_konten)}`}>
                <button
                  type="button"
                  data-ubah
                  disabled={mati}
                  className={gaya.centang}
                  aria-pressed={tayang}
                  aria-label={`Tandai tayang: ${item.topik}`}
                  onClick={() => onCentang(item.id, !tayang)}
                >
                  <i>
                    <Check weight="bold" aria-hidden />
                  </i>
                </button>
                <div>
                  <button type="button" className={gaya.topik} onClick={() => onBukaKonten(item)}>
                    <span>{item.topik}</span>
                  </button>
                  <div className={gaya.pilihan}>
                    <Pilihan
                      label="Status"
                      tebal
                      nilai={item.status}
                      opsi={STATUS_OPTIONS}
                      mati={mati}
                      onGanti={(status) => onUbahCepat(item.id, { status })}
                    />
                    <Pilihan
                      label="Platform"
                      ikon={<IkonPlatform platform={item.platform} />}
                      nilai={item.platform}
                      opsi={PLATFORM_OPTIONS}
                      mati={mati}
                      onGanti={(platform) => onUbahCepat(item.id, { platform })}
                    />
                    <Pilihan
                      label="Tipe konten"
                      nilai={item.konsep}
                      opsi={FORMAT_KONTEN_OPTIONS}
                      mati={mati}
                      onGanti={(konsep) => onUbahCepat(item.id, { konsep })}
                    />
                    <Pilihan
                      label="Jenis konten"
                      nilai={item.tipe_konten}
                      opsi={JENIS_KONTEN_OPTIONS}
                      mati={mati}
                      onGanti={(tipe_konten) => onUbahCepat(item.id, { tipe_konten })}
                    />
                    <Referensi url={item.referensi_url} />
                  </div>
                </div>
                <button
                  type="button"
                  data-ubah
                  disabled={mati}
                  className={gaya.ubah}
                  aria-label={`Ubah: ${item.topik}`}
                  onClick={() => onUbah(item)}
                >
                  <PencilSimple aria-hidden />
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" className={gaya.tambahBaris} onClick={() => onTambah(t)}>
              <Plus weight="bold" aria-hidden />
              {isi.length ? "Tambah lagi" : "Tambah konten"}
            </button>
          </li>
        </ul>
      </div>
    );
  };

  return (
    <section aria-label="Minggu" aria-busy={memuat}>
      <div className={gaya.judulMinggu}>
        <div>
          <h3 aria-live="polite">{judulMinggu(tanggal)}</h3>
          <p>
            Minggu ke-{cw} (CW {cw})
          </p>
        </div>
        <div className={gaya.navigasi}>
          <button type="button" aria-label="Minggu sebelumnya" onClick={() => onPilihTanggal(geserTanggal(tanggal, -7))}>
            <CaretLeft weight="bold" aria-hidden />
          </button>
          <button type="button" className={gaya.tombolKini} onClick={() => onPilihTanggal(hariIni)}>
            Minggu ini
          </button>
          <button type="button" aria-label="Minggu berikutnya" onClick={() => onPilihTanggal(geserTanggal(tanggal, 7))}>
            <CaretRight weight="bold" aria-hidden />
          </button>
        </div>
      </div>
      <div className={gaya.buku}>
        <div className={gaya.halaman}>{minggu.slice(0, 4).map(hari)}</div>
        <div className={gaya.kawat} aria-hidden>
          {Array.from({ length: 15 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <div className={gaya.halaman}>
          {minggu.slice(4).map(hari)}
          <div className={gaya.rekap}>
            <h3>Ringkasan minggu</h3>
            {semua.length > 0 ? (
              <Kemajuan tayang={semua.filter(sudahTayang).length} total={semua.length} />
            ) : memuat ? (
              <div className={gaya.rangka} aria-hidden />
            ) : (
              <p>Belum ada konten</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
