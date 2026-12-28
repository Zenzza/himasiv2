import type { DivisiOprec } from "@/lib/types/oprec";

export interface DivisiInfo {
  id: DivisiOprec;
  nama: string;
  kerja: string[];
  warna: string;
  foto: { src: string; lebar: number; tinggi: number; alt: string };
  /** Bagian foto yang tampil, dan pergeserannya saat panel tertutup di desktop. */
  posisi: string;
  geser: number;
  /** Lebih dari 100% untuk memotong tepi bawah foto. */
  skala?: string;
}

// Uraian dan pekerjaan sama dengan lib/data/pengurus.ts
export const INFO_DIVISI: DivisiInfo[] = [
  {
    id: "MEDKOMINFO",
    nama: "Media Komunikasi dan Informasi",
    kerja: ["Publikasi visual", "Konten kreatif", "Pengelolaan web", "Aftermovie kegiatan"],
    warna: "#00296E",
    foto: { src: "/tentang-7.jpg", lebar: 610, tinggi: 576, alt: "Pengurus HIMASI membawa laptop, map, dan telepon" },
    posisi: "50% 0",
    geser: 0,
    skala: "105%",
  },
  {
    id: "HUMAS",
    nama: "Hubungan Masyarakat",
    kerja: ["Kemitraan institusi", "Komunikasi eksternal", "Jejaring ormawa", "Hubungan alumni"],
    warna: "#00508F",
    foto: { src: "/tentang-4.jpg", lebar: 1087, tinggi: 585, alt: "Pengurus HIMASI di belakang spanduk kegiatan HIMASI Berbagi" },
    posisi: "50% 50%",
    geser: 0,
  },
  {
    id: "BISNIS KREATIF",
    nama: "Kewirausahaan dan merchandise",
    kerja: ["Kewirausahaan mandiri", "Merchandise resmi HIMASI", "Kemitraan pendanaan kreatif"],
    warna: "#006CA8",
    foto: { src: "/tentang-1.jpg", lebar: 621, tinggi: 571, alt: "Pengurus HIMASI memegang rompi HIMASI" },
    posisi: "50% 0",
    geser: 0.24,
  },
];

export const SYARAT = [
  "Bersedia aktif selama satu periode kepengurusan",
  "Mau bekerja dalam tim dan belajar hal baru",
  "Tidak sedang menjadi pengurus inti di organisasi mahasiswa lain",
];

export const SIAPKAN = ["NIM dan nomor WhatsApp aktif", "Alasanmu ingin bergabung", "Tautan portofolio, kalau ada"];

export const TANYA: [string, string][] = [
  ["Harus punya pengalaman organisasi?", "Tidak. Yang dilihat panitia adalah alasanmu bergabung dan kesediaanmu aktif selama satu periode."],
  [
    "Di mana saya melihat jadwal wawancara?",
    "Masuk ke akunmu, lalu buka Pendaftaran Saya. Hari, jam, dan ruangmu tampil di sana setelah kamu lolos seleksi berkas.",
  ],
  ["Bagaimana kalau tidak bisa hadir saat wawancara?", "Hubungi panitia sebelum hari wawancaramu supaya jadwalnya bisa diatur ulang."],
];
