// Parser impor banyak anggota Kartu QR dari CSV atau salinan spreadsheet. Tanpa database, agar bisa diuji.

export type KeanggotaanImpor = "lama" | "baru";

export interface BarisPengurusImpor {
  nim: string;
  nama: string;
  divisi: string;
  jabatan: string;
  email: string;
  keanggotaan: KeanggotaanImpor;
}

export interface BarisImporBermasalah {
  /** Nomor baris di berkas (baris pertama = 1). */
  baris: number;
  nim: string;
  nama: string;
  pesan: string;
}

export interface HasilImporPengurus {
  valid: BarisPengurusImpor[];
  salah: BarisImporBermasalah[];
  /** NIM yang sudah menjadi anggota kabinet ini; tidak diubah. */
  dilewati: BarisImporBermasalah[];
}

export interface OpsiImporPengurus {
  divisi: string[];
  /** NIM yang sudah anggota kabinet terpilih. NIM orang di kabinet lain tetap valid: database menambahkannya. */
  anggotaKabinetNim: Iterable<string>;
  divisiBawaan?: string;
  keanggotaanBawaan?: KeanggotaanImpor | "";
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIM = /^[A-Za-z0-9._-]{3,30}$/;
const NOTASI_ILMIAH = /^\d+([.,]\d+)?e\+?\d+$/i;

function pilihPemisah(teks: string): string {
  const baris = teks.split(/\r?\n/).find((b) => b.trim()) ?? "";
  const hitung = (c: string) => baris.split(c).length - 1;
  return [`\t`, ";", ","].reduce((terbaik, c) => (hitung(c) > hitung(terbaik) ? c : terbaik), ",");
}

/** Memisah satu baris; tanda kutip ganda menjaga pemisah di dalam nilai (mis. "Budi, S.Kom"). */
function pisahBaris(baris: string, pemisah: string): string[] {
  const hasil: string[] = [];
  let kini = "";
  let dalamKutip = false;
  for (let i = 0; i < baris.length; i++) {
    const c = baris[i];
    if (c === '"') {
      if (dalamKutip && baris[i + 1] === '"') {
        kini += '"';
        i++;
      } else dalamKutip = !dalamKutip;
    } else if (c === pemisah && !dalamKutip) {
      hasil.push(kini.trim());
      kini = "";
    } else kini += c;
  }
  hasil.push(kini.trim());
  return hasil;
}

const NAMA_KOLOM: Record<string, string> = {
  nim: "nim",
  nama: "nama",
  nama_lengkap: "nama",
  divisi: "divisi",
  jabatan: "jabatan",
  email: "email",
  keanggotaan: "keanggotaan",
  status: "keanggotaan",
};

const URUTAN_TANPA_KEPALA = ["nim", "nama", "divisi", "jabatan", "keanggotaan"];

export function parseImporPengurus(teks: string, opsi: OpsiImporPengurus): HasilImporPengurus {
  const hasil: HasilImporPengurus = { valid: [], salah: [], dilewati: [] };
  const baris = teks.replace(/^\uFEFF/, "").split(/\r?\n/);
  const pemisah = pilihPemisah(teks);
  const nimAda = new Set([...opsi.anggotaKabinetNim].map((n) => n.trim().toLowerCase()));
  const nimBerkas = new Set<string>();

  let kolom = URUTAN_TANPA_KEPALA;
  let mulai = 0;
  const pertama = baris.findIndex((b) => b.trim());
  if (pertama < 0) return hasil;
  const kepala = pisahBaris(baris[pertama], pemisah).map((k) => NAMA_KOLOM[k.toLowerCase().replace(/\s+/g, "_")] ?? "");
  if (kepala.includes("nim")) {
    kolom = kepala;
    mulai = pertama + 1;
  } else mulai = pertama;

  for (let i = mulai; i < baris.length; i++) {
    if (!baris[i].trim()) continue;
    const sel = pisahBaris(baris[i], pemisah);
    const ambil = (nama: string) => sel[kolom.indexOf(nama)]?.trim() ?? "";
    const divisi = (ambil("divisi") || opsi.divisiBawaan || "").toUpperCase();
    let nim = ambil("nim");
    const nama = ambil("nama").toUpperCase();
    const nomor = i + 1;
    const masalah = (pesan: string) => hasil.salah.push({ baris: nomor, nim, nama, pesan });

    if (!nama) {
      masalah("Nama kosong.");
      continue;
    }
    if (!divisi) {
      masalah("Divisi kosong. Isi kolom divisi atau pilih divisi bawaan.");
      continue;
    }
    if (!opsi.divisi.includes(divisi)) {
      masalah(`Divisi "${divisi}" tidak dikenal.`);
      continue;
    }
    if (!nim && divisi === "PEMBINA") nim = `PEMBINA-${Math.floor(100000 + Math.random() * 900000)}`;
    if (!nim) {
      masalah("NIM kosong.");
      continue;
    }
    if (NOTASI_ILMIAH.test(nim)) {
      masalah("NIM rusak oleh Excel (notasi ilmiah). Ubah kolom NIM menjadi format Teks, lalu salin ulang.");
      continue;
    }
    if (!NIM.test(nim)) {
      masalah("NIM hanya boleh huruf, angka, titik, strip, atau garis bawah (3-30 karakter).");
      continue;
    }

    const kunciNim = nim.toLowerCase();
    if (nimBerkas.has(kunciNim)) {
      masalah("NIM ganda di dalam berkas.");
      continue;
    }
    nimBerkas.add(kunciNim);
    if (nimAda.has(kunciNim)) {
      hasil.dilewati.push({ baris: nomor, nim, nama, pesan: "Sudah menjadi anggota kabinet ini." });
      continue;
    }

    let keanggotaan: KeanggotaanImpor;
    if (divisi === "PEMBINA") keanggotaan = "lama";
    else {
      const teksStatus = (ambil("keanggotaan") || opsi.keanggotaanBawaan || "").toLowerCase();
      if (!teksStatus) {
        masalah("Keanggotaan kosong. Isi kolom keanggotaan (lama/baru) atau pilih bawaan.");
        continue;
      }
      if (teksStatus.includes("baru")) keanggotaan = "baru";
      else if (teksStatus.includes("lama")) keanggotaan = "lama";
      else {
        masalah(`Keanggotaan "${teksStatus}" tidak dikenal. Pakai "lama" atau "baru".`);
        continue;
      }
    }

    const email = ambil("email").toLowerCase();
    if (email && !EMAIL.test(email)) {
      masalah("Format email tidak valid.");
      continue;
    }

    hasil.valid.push({
      nim,
      nama,
      divisi,
      jabatan: ambil("jabatan") || `Pengurus ${divisi}`,
      email: email || `${nim}@mahasiswa.atmaluhur.ac.id`,
      keanggotaan,
    });
  }
  return hasil;
}
