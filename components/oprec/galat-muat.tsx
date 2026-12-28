"use client";

import TombolKeluar from "@/components/oprec/tombol-keluar";
import gaya from "./oprec.module.css";

/** Gagal memuat data akun. Tidak boleh terbaca sebagai "belum mendaftar". */
export default function GalatMuat({ pesan, cobaLagi }: { pesan: string; cobaLagi: () => void }) {
  return (
    <div className={gaya.wrap}>
      <section className={`${gaya.panel} ${gaya.abu}`} role="alert">
        <div className={gaya.panelIsi}>
          <h2>Data pendaftaranmu belum bisa dimuat</h2>
          <p>{pesan}</p>
          <div className={gaya.aksi}>
            <button type="button" className={`${gaya.tombol} ${gaya.terang}`} onClick={cobaLagi}>
              Coba lagi
            </button>
            <TombolKeluar className={`${gaya.tombol} ${gaya.garis}`} />
          </div>
        </div>
      </section>
    </div>
  );
}
