// Isian formulir surat masuk: apa yang diketik pengguna selalu menang atas hasil pembacaan surat.
import type { KodeJenisSurat } from "../types/persuratan";
import type { DataSurat } from "./data-surat-masuk";

export interface NilaiSurat {
  pengirim: string;
  nomor: string;
  perihal: string;
  tanggal: string;
  kodeJenis: KodeJenisSurat;
}
export type KunciSurat = keyof NilaiSurat;

export interface IsianSurat {
  nilai: NilaiSurat;
  tanda: Partial<Record<KunciSurat, "terbaca" | "tidak-terbaca">>;
  diketik: KunciSurat[];
}

export type UbahanIsian =
  | { jenis: "ketik"; kunci: KunciSurat; nilai: string }
  | { jenis: "berkas-baru" }
  | { jenis: "terbaca"; data: DataSurat }
  | { jenis: "ulang"; hariIni: string };

const KOSONG: NilaiSurat = { pengirim: "", nomor: "", perihal: "", tanggal: "", kodeJenis: "SU" };
const KUNCI = Object.keys(KOSONG) as KunciSurat[];

export const isianAwal = (hariIni: string): IsianSurat => ({ nilai: { ...KOSONG, tanggal: hariIni }, tanda: {}, diketik: [] });

export function ubahIsian(isian: IsianSurat, ubah: UbahanIsian): IsianSurat {
  if (ubah.jenis === "ulang") return isianAwal(ubah.hariIni);

  if (ubah.jenis === "ketik") {
    const { kunci, nilai } = ubah;
    const lain = isian.diketik.filter((k) => k !== kunci);
    return {
      nilai: { ...isian.nilai, [kunci]: nilai },
      tanda: { ...isian.tanda, [kunci]: undefined },
      // yang dikosongkan kembali boleh diisi dari surat
      diketik: nilai ? [...lain, kunci] : lain,
    };
  }

  const nilai: NilaiSurat = { ...isian.nilai };
  const tanda: IsianSurat["tanda"] = {};
  const isi = (kunci: KunciSurat, baru: string) => Object.assign(nilai, { [kunci]: baru });
  for (const kunci of KUNCI) {
    if (isian.diketik.includes(kunci)) continue;
    if (ubah.jenis === "berkas-baru") isi(kunci, KOSONG[kunci]);
    else {
      const terbaca = ubah.data[kunci];
      isi(kunci, terbaca ?? (kunci === "kodeJenis" ? "LAIN" : ""));
      tanda[kunci] = terbaca ? "terbaca" : "tidak-terbaca";
    }
  }
  return { ...isian, nilai, tanda };
}
